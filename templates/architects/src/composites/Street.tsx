import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Container,
  IconButton,
  Link,
  Paragraph,
  ScrollArea,
  Slider,
} from '@allxsmith/bestax-bulma';
import { FRONTS } from '../drawings/fronts.tsx';
import { Feet, Person, Tree } from '../drawings/parts.tsx';
import { PROJECTS, STREET, STREET_LONG, type Project } from '../projects.ts';
import { useYours } from '../yours.tsx';
import { Front } from './Front.tsx';
import { PHONE, useIsUnder } from './useIsUnder.ts';

/** Pixels to a foot, and the feet of sky over the street. */
const FOOT = 4;
const SKY = 78;
/** What an arrow key walks, in feet. */
const A_STEP = 20;

/**
 * What stands in the gap after a building, by its id: a tree, as high as this,
 * and somebody, facing either way.
 */
const AFTER: Record<
  string,
  { tree?: number; person?: 'left' | 'right' } | undefined
> = {
  'reedmace-house': { tree: 30 },
  'tern-street': { person: 'left' },
  'saltmarsh-library': { person: 'right' },
  'heron-tower': { tree: 21, person: 'right' },
  'the-boathouse': { tree: 28, person: 'left' },
  'oxbow-school': { tree: 32, person: 'right' },
  'kiln-row': { tree: 26 },
};

/** Every building in its place, with the trees. */
const Buildings = () => (
  <>
    {STREET.map(({ project, x }) => {
      const tree = AFTER[project.id]?.tree;
      return (
        <g key={project.id} transform={`translate(${x} 0)`}>
          {tree && <Tree x={project.wide + 13.5} high={tree} />}
          {FRONTS[project.id]}
        </g>
      );
    })}
  </>
);

const Size = ({ wide, high }: Project) => (
  <span className="is-sr-only">
    , {wide} feet wide and {high} high
  </span>
);

/** The buildings somebody can see from here, for a screen reader. */
function inView(from: number, feet: number) {
  const seen = STREET.filter(
    ({ project, x }) => x + project.wide / 2 > from && x < from + feet
  ).map(({ project }) => project.name);
  return seen.length > 1
    ? `${seen[0]} to ${seen[seen.length - 1]}`
    : (seen[0] ?? 'The end of the street');
}

/** The whole street at one scale, and a small one to walk it with. */
function Walk() {
  const { walked, keepWalked } = useYours();
  const streetRef = useRef<HTMLDivElement>(null);
  const smallRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(walked);
  const [room, setRoom] = useState({ street: 0, small: 0, tall: 0 });
  // Where the street was left, for the page to open at when it comes back.
  const walkedRef = useRef(walked);

  useLayoutEffect(() => {
    const street = streetRef.current;
    const small = smallRef.current;
    if (!street || !small) return;
    const measure = () =>
      setRoom({
        street: street.clientWidth,
        small: small.clientWidth,
        tall: small.clientHeight,
      });
    const observer = new ResizeObserver(measure);
    observer.observe(street);
    observer.observe(small);
    measure();
    street.scrollLeft = walkedRef.current * FOOT;
    return () => {
      observer.disconnect();
      keepWalked(walkedRef.current);
    };
  }, [keepWalked]);

  const feet = room.street / FOOT;
  const end = Math.max(0, Math.ceil(STREET_LONG - feet));
  const now = Math.min(Math.round(at), end);

  // Where the street is now, which a quick second press finds ahead of `at`.
  const here = () => (streetRef.current?.scrollLeft ?? 0) / FOOT;
  const walkTo = (to: number, isSmooth = false) => {
    streetRef.current?.scrollTo({
      left: Math.max(0, Math.min(to, end)) * FOOT,
      behavior:
        isSmooth &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'smooth'
          : 'instant',
    });
  };
  const stepWith = (event: KeyboardEvent) => {
    const step = {
      ArrowRight: A_STEP,
      ArrowUp: A_STEP,
      ArrowLeft: -A_STEP,
      ArrowDown: -A_STEP,
    }[event.key];
    // With a key held, the arrows are the browser's, such as for going back.
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    walkTo(here() + step);
  };

  // A browser centers a slider's thumb on the pointer, which makes one as wide
  // as this jump. So the small street moves it, from where it was taken hold
  // of, and the slider has the keys and the words.
  const holdRef = useRef<number>(null);
  const footAt = ({ currentTarget, clientX }: PointerEvent) =>
    ((clientX - currentTarget.getBoundingClientRect().left) /
      currentTarget.clientWidth) *
    STREET_LONG;
  const takeHold = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button) return;
    const foot = footAt(event);
    const from = here();
    const isOnBox = foot >= from && foot <= from + feet;
    holdRef.current = isOnBox ? foot - from : feet / 2;
    if (!isOnBox) walkTo(foot - feet / 2);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const letGo = () => {
    holdRef.current = null;
  };

  const long = Math.max(STREET_LONG, feet);
  return (
    <>
      <ScrollArea
        ref={streetRef}
        orientation="horizontal"
        aria-label="The street"
        className="street"
        onScroll={({ currentTarget }) => {
          const gone = currentTarget.scrollLeft / FOOT;
          walkedRef.current = gone;
          setAt(gone);
        }}
      >
        <div
          className="street-whole"
          style={
            {
              width: long * FOOT,
              '--sky': `${SKY * FOOT}px`,
            } as CSSProperties
          }
        >
          <div className="on-ground">
            <Feet long={long} top={SKY}>
              {[20, 40, 60].map(level => (
                <path
                  key={level}
                  className="height-line"
                  d={`M0 ${-level}H${long}`}
                />
              ))}
              <Buildings />
              <Person x={STREET[0].x - 6} />
              {STREET.map(({ project, x }) => {
                const person = AFTER[project.id]?.person;
                return (
                  person && (
                    <Person
                      key={project.id}
                      x={x + project.wide + 5}
                      isTurned={person === 'left'}
                    />
                  )
                );
              })}
            </Feet>
            {[20, 40, 60].map(level => (
              <span
                key={level}
                className="height-name"
                style={{ insetBlockEnd: level * FOOT }}
                aria-hidden
              >
                {level} ft
              </span>
            ))}
          </div>
          <ul role="list">
            {STREET.map(({ project, x }) => (
              <li
                key={project.id}
                style={{
                  insetInlineStart: x * FOOT,
                  width: project.wide * FOOT,
                }}
              >
                <Link as={RouterLink} to={`/buildings/${project.id}`}>
                  <strong>{project.name}</strong>
                  <span className="is-sr-only">, </span>
                  <span>{project.what}</span>
                  <span className="is-sr-only">, </span>
                  <span>{project.year}</span>
                  <Size {...project} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </ScrollArea>
      <Container>
        <div
          ref={smallRef}
          className="small-street"
          onPointerDown={takeHold}
          onPointerMove={event => {
            if (holdRef.current !== null)
              walkTo(footAt(event) - holdRef.current);
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          hidden={end === 0}
          style={
            {
              '--box': `${Math.round(room.small * (feet / STREET_LONG))}px`,
              '--tall': `${room.tall}px`,
            } as CSSProperties
          }
        >
          <Feet long={STREET_LONG} top={SKY - 4}>
            <Buildings />
            <path className="ground" d={`M0 0H${STREET_LONG}`} />
          </Feet>
          <Slider
            aria-label="Walk along the street"
            min={0}
            max={Math.max(1, end)}
            value={now}
            onChange={walkTo}
            onKeyDown={stepWith}
            getAriaValueText={value => inView(value, feet)}
          />
        </div>
        <div className="walk" hidden={end === 0}>
          <Paragraph>
            The whole street. Drag the box to walk along it.
          </Paragraph>
          <div>
            <IconButton
              icon="arrow-left"
              aria-label="Walk left"
              aria-disabled={now <= 0}
              onClick={() => walkTo(here() - feet * 0.7, true)}
            />
            <IconButton
              icon="arrow-right"
              aria-label="Walk right"
              aria-disabled={now >= end}
              onClick={() => walkTo(here() + feet * 0.7, true)}
            />
          </div>
        </div>
      </Container>
    </>
  );
}

/** How many feet of street a phone is wide. */
const PHONE_FEET = 184;

/** On a phone every building has a piece of street to itself, at one scale. */
const Pieces = () => (
  <ul className="pieces" role="list" aria-label="The street">
    {PROJECTS.map(project => (
      <li key={project.id}>
        <Link as={RouterLink} to={`/buildings/${project.id}`}>
          <Front project={project} long={PHONE_FEET} />
          <span className="piece-name">
            <span>
              <strong>{project.name}</strong>
              <span className="is-sr-only">, </span>
              <span>{project.what}</span>
              <span className="is-sr-only">, </span>
            </span>
            <span>
              <span>{project.year}</span>
              <span className="is-sr-only">, </span>
              <span>{project.wide} ft wide</span>
            </span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

/** Everything they've built, side by side. */
export const Street = () => (useIsUnder(PHONE) ? <Pieces /> : <Walk />);
