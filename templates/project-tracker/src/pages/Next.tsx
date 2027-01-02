import { useRef, type ReactNode } from 'react';
import { Link, useOutletContext } from 'react-router';
import { Button, Icon, IconButton } from '@allxsmith/bestax-bulma';
import type { Shelf as Span, Thing } from '../board';
import { focusIfLost } from '../blocks/lost-focus';
import { Plank } from '../composites/art';
import { BookPopover, Flat, useBookColors } from '../composites/Book';
import { Card, Wall } from '../composites/Page';
import { Shelf } from '../composites/Shelf';
import { useIsDesktop, useTitle } from '../hooks';
import {
  currentShelf,
  daysIn,
  goalOn,
  layShelf,
  personOf,
  shelfAfter,
} from '../reading';
import { useWork } from '../work';
import { firstName, many, span } from '../write';
import { NotFound } from './NotFound';

/** What every page gets from the frame around it. */
export interface FrameContext {
  /** Opens the box that finds or adds. */
  find: () => void;
  /** Whether the single keys are on. */
  hasKeys: boolean;
}

/** Something to put on the shelf, with arrows where its order can change. */
function PlanRow({
  thing,
  shelf,
  isNext = false,
  arrows,
  onPut,
}: {
  thing: Thing;
  shelf: Span;
  isNext?: boolean;
  arrows?: ReactNode;
  onPut: () => void;
}) {
  const { board, send } = useWork();
  const colors = useBookColors();
  return (
    <li className={`plan-row${isNext ? ' is-next' : ''}`} data-thing={thing.n}>
      <span
        className="plan-book"
        style={{ ...colors(thing), width: thing.days * 9 }}
        aria-hidden="true"
      />
      <div className="line-words">
        <Link to={`/things/${thing.n}`}>{thing.title}</Link>
        <p className="is-quiet is-small">
          {many(thing.days, 'day')},{' '}
          {firstName(personOf(board, thing.who).name)}
        </p>
      </div>
      <span className="plan-actions">
        {arrows}
        <Button
          isRounded
          aria-label={`Put on: ${thing.title}`}
          onClick={async () => {
            if (
              await send(
                to => to.move([thing.n], { shelf: shelf.id, before: null }),
                `${thing.title} is on the ${shelf.name.toLowerCase()}.`
              )
            )
              onPut();
          }}
        >
          Put on
        </Button>
      </span>
    </li>
  );
}

export function Next() {
  const { board, send } = useWork();
  const { find } = useOutletContext<FrameContext>();
  const isDesktop = useIsDesktop();
  const offRef = useRef<HTMLUListElement>(null);
  const waitRef = useRef<HTMLUListElement>(null);
  useTitle('Next shelf');
  const current = currentShelf(board);
  const shelf = shelfAfter(board, current);
  if (!shelf)
    return (
      <NotFound
        title="This is the last shelf"
        about="There’s nothing after it to plan."
      />
    );

  const { books, total, free, over } = layShelf(board, shelf);
  const { off, over: tooMany } = layShelf(board, current);
  const waiting = board.things.filter(thing => thing.shelf === null);
  const goal = goalOn(board, shelf.ends);
  /** The next row takes the focus, or the card's heading once it's empty. */
  const after = (list: HTMLUListElement | null) =>
    requestAnimationFrame(() => {
      const row = list?.querySelector<HTMLElement>('a');
      const heading = list?.closest('.slab')?.querySelector('h2');
      if (!row && heading) heading.tabIndex = -1;
      focusIfLost(row ?? heading);
    });
  const shift = async (thing: Thing, by: number) => {
    const rest = waiting.filter(each => each !== thing);
    const at = waiting.indexOf(thing) + by;
    await send(
      to => to.move([thing.n], { before: rest[at]?.n ?? null }),
      `${thing.title} is ${by < 0 ? 'sooner' : 'later'}, number ${at + 1} of ${waiting.length}.`
    );
  };

  return (
    <>
      <Wall
        title={`${shelf.name}, ${span(shelf.starts, shelf.ends)}`}
        lead={`${many(total, 'day')} on it so far, and ${
          over
            ? `that’s ${many(over, 'day')} too many`
            : free
              ? `room for ${free} more`
              : 'no room for more'
        }.${goal ? ` Its last day is “${goal.name}”.` : ''}`}
        actions={
          <Button color="primary" isRounded size="medium" onClick={find}>
            <Icon name="plus" size="small" />
            <span>New thing</span>
          </Button>
        }
      />
      <div className="page">
        {isDesktop ? (
          <div className="plan-wall">
            <Shelf shelf={shelf} isPlanned />
          </div>
        ) : (
          <Card>
            {free ? (
              <p className="plan-room">Room for {many(free, 'day')}</p>
            ) : null}
            <ol aria-label={`On the ${shelf.name.toLowerCase()}`}>
              {[...books].reverse().map(thing => (
                <li key={thing.n}>
                  <BookPopover thing={thing}>
                    <Flat thing={thing} unit={18} />
                  </BookPopover>
                </li>
              ))}
            </ol>
            <Plank />
          </Card>
        )}
        <div className="split is-even">
          <Card
            title={`Came off the ${current.name.toLowerCase()}`}
            note={
              off.length
                ? `${many(tooMany, 'day')} that ${tooMany === 1 ? 'doesn’t' : 'don’t'} fit.`
                : 'Everything on it fits.'
            }
          >
            <ul ref={offRef} className="plan">
              {off.map(thing => (
                <PlanRow
                  key={thing.n}
                  thing={thing}
                  shelf={shelf}
                  onPut={() => after(offRef.current)}
                />
              ))}
            </ul>
          </Card>
          <Card
            title="Waiting, in order"
            note={
              waiting.length
                ? `${many(daysIn(waiting), 'day')} nobody has promised.`
                : 'Nothing is waiting to be planned.'
            }
          >
            <ul ref={waitRef} className="plan">
              {waiting.map((thing, index) => (
                <PlanRow
                  key={thing.n}
                  thing={thing}
                  shelf={shelf}
                  isNext={index === 0}
                  onPut={() => after(waitRef.current)}
                  arrows={
                    <>
                      <IconButton
                        className="is-plain"
                        isRounded
                        icon={<Icon name="arrow-up" size="small" />}
                        aria-label={`Sooner: ${thing.title}`}
                        title="Sooner"
                        // Still there to press once it's first, so the focus stays.
                        aria-disabled={index === 0}
                        onClick={() => {
                          if (index > 0) void shift(thing, -1);
                        }}
                      />
                      <IconButton
                        className="is-plain"
                        isRounded
                        icon={<Icon name="arrow-down" size="small" />}
                        aria-label={`Later: ${thing.title}`}
                        title="Later"
                        aria-disabled={index === waiting.length - 1}
                        onClick={() => {
                          if (index < waiting.length - 1) void shift(thing, 1);
                        }}
                      />
                    </>
                  }
                />
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
