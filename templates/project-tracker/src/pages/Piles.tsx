import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from 'react';
import { useOutletContext } from 'react-router';
import { Button, Icon, Kbd, Title } from '@allxsmith/bestax-bulma';
import type { Stage, Thing } from '../board';
import { Plank } from '../composites/art';
import { BookPopover, Flat, useBookColors } from '../composites/Book';
import { Views, Wall } from '../composites/Page';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import {
  currentShelf,
  daysIn,
  layShelf,
  STAGE_NAMES,
  STAGES,
} from '../reading';
import { useWork } from '../work';
import { many, ordinal } from '../write';
import type { FrameContext } from './Next';

const UNIT = 25;

/** Where a book in the hand would land: a pile, and how many lie under it. */
interface Spot {
  stage: Stage;
  under: number;
}

/** A key and what it does, for the bar under the piles. */
const Hint = ({ keys, children }: { keys: ReactNode; children: string }) => (
  <span className="hand-hint">
    <Kbd>{keys}</Kbd>
    {children}
  </span>
);

export function Piles() {
  const { board, say, send } = useWork();
  const { hasKeys } = useOutletContext<FrameContext>();
  const isDesktop = useIsDesktop();
  const colors = useBookColors();
  const [params, pick] = usePicked();
  useTitle('Piles');
  const books = layShelf(board, currentShelf(board)).books;

  const [held, setHeld] = useState<{ n: number; spot: Spot; byKey: boolean }>();
  const [dragged, setDragged] = useState<number>();
  const [drop, setDrop] = useState<Spot>();
  const shown =
    held?.spot.stage ??
    STAGES.find(stage => stage === params.get('pile')) ??
    'doing';

  /** A pile from the bottom up, without the book in the hand. */
  const restOf = (stage: Stage, without?: number) =>
    books.filter(thing => thing.stage === stage && thing.n !== without);
  const inHand = held && books.find(({ n }) => n === held.n);
  const isHolding = inHand !== undefined;
  /** A pile as it would be with the book in the hand put down. */
  const pileOf = (stage: Stage) => {
    const pile = restOf(stage, held?.n);
    if (inHand && held.spot.stage === stage)
      pile.splice(held.spot.under, 0, inHand);
    return pile;
  };
  const spotOf = (thing: Thing): Spot => ({
    stage: thing.stage,
    under: restOf(thing.stage).indexOf(thing),
  });
  const place = ({ stage, under }: Spot, n: number) => {
    const others = restOf(stage, n).length;
    return `“${STAGE_NAMES[stage]}”, ${ordinal(Math.min(under, others) + 1)} of ${others + 1} from the bottom`;
  };

  const pickUp = (thing: Thing, byKey: boolean) => {
    const spot = spotOf(thing);
    setHeld({ n: thing.n, spot, byKey });
    say(
      `Picked up ${thing.title}. ${place(spot, thing.n)}. Left and right arrows take it to another pile, up and down move it in this one, Enter puts it down, and Escape leaves it where it was.`
    );
  };

  /** Gives back whether it's there now. */
  const putAt = async (n: number, spot: Spot) => {
    const thing = books.find(each => each.n === n);
    if (!thing) return true;
    const was = spotOf(thing);
    if (was.stage === spot.stage && was.under === spot.under) {
      say(`${thing.title} is where it was.`);
      return true;
    }
    const pile = restOf(spot.stage, n);
    return send(
      to =>
        to.move([n], {
          stage: spot.stage,
          before: pile[spot.under]?.n ?? null,
        }),
      `${thing.title} is in ${place(spot, n)}.`
    );
  };

  const shift = (by: { pile?: number; up?: number }) => {
    if (!held) return;
    const { stage, under } = held.spot;
    const next = STAGES[STAGES.indexOf(stage) + (by.pile ?? 0)];
    if (!next) return;
    const most = restOf(next, held.n).length;
    const spot = {
      stage: next,
      under: by.pile ? most : Math.min(most, Math.max(0, under + (by.up ?? 0))),
    };
    setHeld({ ...held, spot });
    say(`${place(spot, held.n)}.`);
  };
  const putDown = async () => {
    if (!held) return;
    const { n, spot } = held;
    if (!isDesktop) pick({ pile: spot.stage });
    // It stays in the hand when it didn't go, to put down again.
    if (await putAt(n, spot)) setHeld(undefined);
  };
  const leave = () => {
    if (inHand) {
      if (!isDesktop) pick({ pile: inHand.stage });
      say(`${inHand.title} is where it was.`);
    }
    setHeld(undefined);
  };

  // The book keeps the focus as it goes from pile to pile, and once it's down.
  const lastRef = useRef<number>(undefined);
  useEffect(() => {
    if (held) lastRef.current = held.n;
    if (lastRef.current === undefined) return;
    const book = document.querySelector<HTMLElement>(
      `.piles [data-thing="${lastRef.current}"]`
    );
    book?.focus({ preventScroll: true });
    // What it can do next has to be in view too: under the piles, or on a
    // phone over the bottom of the screen, which the book's own margin clears.
    (isDesktop ? document.querySelector('.hand') : book)?.scrollIntoView({
      block: 'nearest',
    });
    if (!held) lastRef.current = undefined;
  }, [held, isDesktop]);

  // Picked up on another page, with M.
  const asked = Number(params.get('pick'));
  const actRef = useRef({ pickUp, shift, putDown, leave });
  useEffect(() => {
    actRef.current = { pickUp, shift, putDown, leave };
  });
  const findBook = useCallback(
    (n: number) =>
      layShelf(board, currentShelf(board)).books.find(thing => thing.n === n),
    [board]
  );
  useEffect(() => {
    if (!asked) return;
    const thing = findBook(asked);
    if (thing) actRef.current.pickUp(thing, true);
    pick({ pick: null });
  }, [asked, findBook, pick]);

  const wentRef = useRef(-Infinity);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // A dialog over the page keeps its own keys.
      if ((event.target as Element | null)?.closest('[role="dialog"]')) return;
      const act = actRef.current;
      if (!isHolding) {
        const on = (event.target as Element | null)?.closest<HTMLElement>(
          '.piles [data-thing]'
        );
        const thing = on && findBook(Number(on.dataset.thing));
        const key = event.key.toLowerCase();
        if (key === 'g') wentRef.current = event.timeStamp;
        // An M just after a G goes to my work, as Keys has it.
        if (
          !hasKeys ||
          key !== 'm' ||
          !thing ||
          event.timeStamp - wentRef.current < 1500
        )
          return;
        act.pickUp(thing, true);
      } else if (event.key === 'ArrowLeft') act.shift({ pile: -1 });
      else if (event.key === 'ArrowRight') act.shift({ pile: 1 });
      else if (event.key === 'ArrowUp') act.shift({ up: 1 });
      else if (event.key === 'ArrowDown') act.shift({ up: -1 });
      else if (event.key === 'Escape') act.leave();
      else if (
        event.key === 'Enter' &&
        // The bar's own buttons still take it.
        !(event.target as Element | null)?.closest('.hand')
      )
        void act.putDown();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener('keydown', press, true);
    return () => document.removeEventListener('keydown', press, true);
  }, [hasKeys, isHolding, findBook]);

  /** The place in a pile under the pointer, counted from the bottom. */
  const spotUnder = (event: DragEvent<HTMLElement>, stage: Stage): Spot => ({
    stage,
    under: [
      ...event.currentTarget.querySelectorAll<HTMLElement>('[data-thing]'),
    ].filter(each => {
      const { top, height } = each.getBoundingClientRect();
      return (
        each.dataset.thing !== String(dragged) &&
        top + height / 2 > event.clientY
      );
    }).length,
  });

  const pileList = (stage: Stage) => {
    const pile = pileOf(stage);
    const others = restOf(stage, dragged);
    const isOver = drop?.stage === stage;
    return (
      <ol
        className={`pile${isOver ? ' is-over' : ''}`}
        aria-label={STAGE_NAMES[stage]}
        onDragOver={event => {
          if (dragged === undefined) return;
          event.preventDefault();
          const spot = spotUnder(event, stage);
          if (!isOver || drop.under !== spot.under) setDrop(spot);
        }}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDrop(undefined);
        }}
        onDrop={event => {
          event.preventDefault();
          if (dragged !== undefined)
            void putAt(dragged, spotUnder(event, stage));
          setDragged(undefined);
          setDrop(undefined);
        }}
      >
        {[...pile].reverse().map(thing => {
          const isHeld = thing.n === held?.n;
          const book = (
            <Flat
              thing={thing}
              unit={UNIT}
              className={
                isHeld
                  ? 'is-held'
                  : thing.n === dragged
                    ? 'is-dragged'
                    : undefined
              }
              draggable={!isHolding}
              onDragStart={event => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', thing.title);
                setDragged(thing.n);
              }}
              onDragEnd={() => {
                setDragged(undefined);
                setDrop(undefined);
              }}
            />
          );
          const under = others.indexOf(thing);
          return (
            <li
              key={thing.n}
              className={
                isOver && thing.n !== dragged
                  ? drop.under === under
                    ? 'is-drop-under'
                    : drop.under === others.length &&
                        under === others.length - 1
                      ? 'is-drop-over'
                      : undefined
                  : undefined
              }
            >
              {isHolding ? (
                book
              ) : (
                <BookPopover
                  thing={thing}
                  onPickUp={() => pickUp(thing, false)}
                >
                  {book}
                </BookPopover>
              )}
            </li>
          );
        })}
      </ol>
    );
  };

  const tall = Math.max(
    ...STAGES.map(stage =>
      restOf(stage).reduce(
        (total, { days }) => total + Math.max(days * UNIT, 26),
        0
      )
    )
  );
  const sizeOf = (stage: Stage) => {
    const pile = pileOf(stage);
    return `${many(daysIn(pile), 'day')}, ${many(pile.length, 'thing')}`;
  };
  const at = held ? STAGES.indexOf(held.spot.stage) : -1;

  return (
    <>
      <Wall
        title="The same work, in piles"
        lead="A tall pile is a lot of work, not a lot of cards."
        actions={<Views at="/piles" />}
      />
      <div className="page piles">
        {isDesktop ? (
          <>
            <div className="pile-row" style={{ minHeight: tall + 32 }}>
              {STAGES.map(stage => (
                <div key={stage}>{pileList(stage)}</div>
              ))}
            </div>
            <Plank />
            <div className="pile-names">
              {STAGES.map(stage => (
                <div key={stage}>
                  <Title as="h2" className="head-3">
                    {STAGE_NAMES[stage]}
                  </Title>
                  <p className="is-quiet">{sizeOf(stage)}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="pile-tabs" role="group" aria-label="Which pile">
              {STAGES.map(stage => (
                <button
                  key={stage}
                  type="button"
                  aria-pressed={shown === stage}
                  disabled={isHolding && shown !== stage}
                  onClick={() => pick({ pile: stage })}
                >
                  <span className="pile-tab-picture" aria-hidden="true">
                    {[...pileOf(stage)].reverse().map(thing => (
                      <i
                        key={thing.n}
                        style={{ ...colors(thing), height: thing.days * 2.5 }}
                      />
                    ))}
                  </span>
                  {STAGE_NAMES[stage]}
                </button>
              ))}
            </div>
            {pileList(shown)}
            <Plank />
            <p className="pile-size is-quiet">{sizeOf(shown)}</p>
          </>
        )}
        {inHand ? (
          <section className="hand" aria-label="In your hand">
            <strong>You’ve picked up “{inHand.title}”</strong>
            {isDesktop ? (
              <div className="hand-hints">
                <Hint keys="← →">another pile</Hint>
                <Hint keys="↑ ↓">sooner or later</Hint>
                <Hint keys="Enter">put it down</Hint>
                <Hint keys="Esc">leave it where it was</Hint>
              </div>
            ) : null}
            {isDesktop && held!.byKey ? null : (
              <div className="hand-buttons">
                {[-1, 1].map(by => {
                  const to = STAGES[at + by];
                  return to ? (
                    <Button
                      key={by}
                      isRounded
                      onClick={() => shift({ pile: by })}
                    >
                      <Icon name={by < 0 ? 'arrow-left' : 'arrow-right'} />
                      <span>{STAGE_NAMES[to]}</span>
                    </Button>
                  ) : null;
                })}
                <Button
                  isRounded
                  aria-disabled={held!.spot.under === 0}
                  onClick={() => shift({ up: -1 })}
                >
                  <Icon name="arrow-down" />
                  <span>Sooner</span>
                </Button>
                <Button
                  isRounded
                  aria-disabled={
                    held!.spot.under ===
                    restOf(held!.spot.stage, held!.n).length
                  }
                  onClick={() => shift({ up: 1 })}
                >
                  <Icon name="arrow-up" />
                  <span>Later</span>
                </Button>
                <Button
                  isRounded
                  className="is-down"
                  onClick={() => void putDown()}
                >
                  Put it down
                </Button>
                <Button isRounded className="is-leave" onClick={leave}>
                  Leave it where it was
                </Button>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </>
  );
}
