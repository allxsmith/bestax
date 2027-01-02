import type { CSSProperties } from 'react';
import type { Key } from '../keyStore.ts';
import { partsOf, type Part } from './parts.ts';
import { Piece } from './Piece.tsx';

/** The drawing at each of its sizes, in its own units. */
const SIZES = {
  /** Across a page, with each piece's name beside it. */
  wide: {
    width: 1000,
    height: 620,
    big: 104,
    small: 66,
    top: 52,
    radius: 34,
    apart: 90,
    bar: 46,
    floor: 64,
    boards: 26,
    use: 236,
    step: 34,
    third: 18,
    effect: 166,
    bow: 26,
    spread: 84,
    bigNumber: 23,
    smallNumber: 23,
  },
  /** On a card, without the names. */
  card: {
    width: 1000,
    height: 560,
    big: 104,
    small: 66,
    top: 52,
    radius: 34,
    apart: 90,
    bar: 46,
    floor: 64,
    boards: 26,
    use: 236,
    step: 34,
    third: 18,
    effect: 166,
    bow: 26,
    spread: 76,
    bigNumber: 36,
    smallNumber: 32,
  },
  /** On a phone, where the list under it has the names. */
  phone: {
    width: 358,
    height: 430,
    big: 66,
    small: 44,
    top: 42,
    radius: 25,
    apart: 44,
    bar: 40,
    floor: 44,
    boards: 18,
    use: 190,
    step: 26,
    third: 14,
    effect: 108,
    bow: 16,
    spread: 30,
    bigNumber: 23,
    smallNumber: 17,
  },
};
type Size = (typeof SIZES)[keyof typeof SIZES];

interface Place {
  part: Part;
  x: number;
  y: number;
}

/** A name in as few lines as it needs, and those as even as they can be. */
function linesOf(text: string, most: number) {
  const wrap = (width: number) =>
    text.split(' ').reduce<string[]>((lines, word) => {
      const longer = `${lines.at(-1)} ${word}`;
      return lines.length && longer.length <= width
        ? [...lines.slice(0, -1), longer]
        : [...lines, word];
    }, []);
  let lines = wrap(most);
  for (let width = most - 1; width > 5; width -= 1) {
    const narrower = wrap(width);
    if (
      narrower.length > lines.length ||
      narrower.some(line => line.length > width)
    )
      break;
    lines = narrower;
  }
  return lines;
}

/** The wires from a key down to the pieces that hang from it. */
function wiresFrom(x: number, places: Place[], size: Size) {
  const top = size.top + size.radius;
  const hang = (place: Place) => place.y - size.big / 2;
  const [first, ...rest] = places;
  if (!first) return '';
  if (rest.length === 0) {
    const turn = top + 46;
    return `M${x} ${top}V${top + 24}Q${x} ${turn} ${(x + first.x) / 2} ${turn}T${first.x} ${top + 76}V${hang(first)}`;
  }
  const bar = top + size.bar;
  const right = rest.reduce((all, each) => all + each.x, 0) / rest.length;
  const wires = `M${x} ${top}V${bar}M${first.x} ${hang(first)}V${bar + 20}Q${x} ${bar - 20} ${right} ${bar + 4}`;
  if (rest.length === 1) return `${wires}V${hang(rest[0]!)}`;
  // More than two hang from a second bar, under the first one's right end.
  const a = rest[0]!;
  const b = rest.at(-1)!;
  const between = rest
    .slice(1, -1)
    .map(each => `M${each.x} ${bar + 28}V${hang(each)}`)
    .join('');
  return `${wires}V${bar + 30}M${a.x} ${hang(a)}V${bar + 44}Q${right} ${bar + 14} ${b.x} ${bar + 40}V${hang(b)}${between}`;
}

/** Where what a use does for people hangs: one under it, or spread on a bar. */
function belowOf({ part, x, y }: Place, size: Size) {
  const count = part.below.length;
  const row = y + size.effect;
  return part.below.map((cut, index) => ({
    cut,
    x: x + (count === 1 ? 0 : (index - (count - 1) / 2) * 2 * size.spread),
    y: row + index * 10,
  }));
}

function wiresBelow(place: Place, size: Size) {
  const below = belowOf(place, size);
  const from = place.y + size.big / 2 - 4;
  const row = place.y + size.effect - size.small / 2;
  const first = below[0];
  const last = below.at(-1);
  if (!first || !last) return '';
  if (first === last) return `M${place.x} ${from}V${row + 4}`;
  return [
    `M${place.x} ${from}V${row - size.bow}`,
    `M${first.x} ${row + 4}V${row - 6}Q${place.x} ${row - size.bow * 1.7} ${last.x} ${row - 2}V${row + 14}`,
    ...below
      .slice(1, -1)
      .map(
        ({ x, y }) => `M${x} ${row - size.bow * 0.8}V${y - size.small / 2 + 4}`
      ),
  ].join('');
}

/** Which line of a name it is, for the stylesheet to space larger ones. */
const lineAt = (line: number) => ({ '--line': line }) as CSSProperties;

const TURNS = [-5, 4, -3];
const FALLEN_TURNS = [-24, 18, -12];
const SMALL_FALLEN_TURNS = [34, -28, 20];

function KeyDisc({
  x,
  size: { top, radius },
  look,
}: {
  x: number;
  size: Size;
  look: 'on' | 'off' | 'new';
}) {
  return (
    <g className={`key-disc is-${look}`} transform={`translate(${x} ${top})`}>
      <circle
        className="piece-shade"
        r={radius}
        cx={radius * 0.13}
        cy={radius * 0.17}
      />
      <circle className="key-face" r={radius} />
      <g className="key-mark" transform={`scale(${radius / 30}) rotate(-45)`}>
        <circle cx="-7" r="6" />
        <path d="M-1 0H15M9 0V6M15 0V6" />
      </g>
    </g>
  );
}

/**
 * A key and everything that still uses it, as a mobile. Turn the key off and
 * what hangs from it falls. What has moved hangs from a new key beside it.
 */
export function Mobile({
  hangs,
  isOff = false,
  moved = [],
  kind,
}: {
  hangs: Key;
  isOff?: boolean;
  /** The ids of the uses that have moved to the new key. */
  moved?: string[];
  kind: keyof typeof SIZES;
}) {
  const size = SIZES[kind];
  const parts = partsOf(hangs);
  const hasNames = kind === 'wide';
  const slot = size.width / Math.max(parts.length, 1);
  const shift = hasNames && parts.length > 1 ? -24 : 0;
  const places = parts.map((part, index): Place => ({
    part,
    x: slot * (index + 0.5) + shift,
    y:
      size.use +
      (index % 2) * size.step +
      (parts.length === 3 && index === 2 ? size.third : 0),
  }));
  const hasMoved = ({ part }: Place) => moved.includes(part.use.id);
  const hasTwo = places.some(hasMoved);
  const middle = size.width / 2;
  const oldX = hasTwo ? middle + size.apart : middle;
  const newX = middle - size.apart;
  const old = places.filter(place => !hasMoved(place));
  const fallen = isOff ? old : [];
  const hanging = places.filter(place => !fallen.includes(place));
  const floor = size.height - size.floor;
  const side = hasTwo ? 1 : -1;
  const nameX = oldX + side * (size.radius + 14);

  const stateOf = (place: Place) =>
    fallen.includes(place)
      ? 'fallen'
      : hasMoved(place)
        ? 'on the new key'
        : 'hanging';
  const label = `${hangs.name}${isOff ? ', turned off' : ''}. ${places
    .map(place => `${place.part.use.name}: ${stateOf(place)}`)
    .join('. ')}.`;

  return (
    <svg
      className={`mobile is-${kind}`}
      viewBox={`0 0 ${size.width} ${size.height}`}
      role="img"
      aria-label={label}
    >
      <rect
        className="floor"
        x="-2000"
        y={floor + size.boards}
        width="5000"
        height={size.floor - size.boards}
      />
      <g className="wires">
        <path d={`M${oldX} 0V${size.top - size.radius}`} />
        {hasTwo && <path d={`M${newX} 0V${size.top - size.radius}`} />}
        {!isOff && <path d={wiresFrom(oldX, old, size)} />}
        <path d={wiresFrom(newX, places.filter(hasMoved), size)} />
        {fallen.length > 0 && (
          <path
            d={`M${oldX} ${size.top + size.radius}v26q6 8 -2 14q-8 6 0 14`}
          />
        )}
        {hanging.map(place => (
          <path key={place.part.use.id} d={wiresBelow(place, size)} />
        ))}
      </g>
      <KeyDisc x={oldX} size={size} look={isOff ? 'off' : 'on'} />
      {hasTwo && <KeyDisc x={newX} size={size} look="new" />}
      {hasNames && (
        <g className="names" textAnchor={hasTwo ? 'start' : 'end'}>
          <text className="name-key" x={nameX} y={size.top + 1}>
            {hangs.name}
          </text>
          <text className="name-word" x={nameX} y={size.top + 23}>
            {isOff ? 'off' : `ends in “${hangs.word}”`}
          </text>
          {hasTwo && (
            <text
              className="name-key"
              textAnchor="end"
              x={newX - size.radius - 14}
              y={size.top + 7}
            >
              The new key
            </text>
          )}
        </g>
      )}
      {places.map((place, index) => {
        const { part, x, y } = place;
        const fell = fallen.indexOf(place);
        const isDown = fell >= 0;
        const delay = isDown ? fell * 90 : 0;
        return (
          <g key={part.use.id}>
            <Piece
              cut={part}
              size={size.big}
              x={isDown ? x - (kind === 'phone' ? 18 : 30) : x}
              y={isDown ? floor - size.big * 0.28 : y}
              turn={(isDown ? FALLEN_TURNS[index % 3] : TURNS[index % 3])!}
              numberSize={size.bigNumber}
              delay={delay}
            />
            {belowOf(place, size).map(({ cut, x: atX, y: atY }, which) => (
              <Piece
                key={cut.n}
                cut={cut}
                size={size.small}
                x={
                  isDown
                    ? x +
                      (kind === 'phone' ? 36 : 62) +
                      which * (size.small + (kind === 'phone' ? -2 : 12))
                    : atX
                }
                y={isDown ? floor - size.small * 0.1 : atY}
                turn={
                  isDown
                    ? SMALL_FALLEN_TURNS[(index + which) % 3]!
                    : which
                      ? 7
                      : -6
                }
                numberSize={size.smallNumber}
                delay={isDown ? delay + 50 + which * 40 : 0}
              />
            ))}
            {hasNames && !isDown && (
              <g className="names">
                {linesOf(part.use.name, 15).map((line, at, lines) => (
                  <text
                    key={line}
                    className="name-use"
                    style={lineAt(at - (lines.length - 1) / 2)}
                    x={x + size.big / 2 + 22}
                    y={y + 4 + (at - (lines.length - 1) / 2) * 22}
                  >
                    {line}
                  </text>
                ))}
                {belowOf(place, size).map(({ cut, x: atX, y: atY }) =>
                  linesOf(cut.effect.name, part.below.length > 1 ? 15 : 20).map(
                    (line, at) => (
                      <text
                        key={`${cut.n} ${line}`}
                        className="name-effect"
                        style={lineAt(at)}
                        textAnchor="middle"
                        x={atX}
                        y={atY + size.small / 2 + 24 + at * 20}
                      >
                        {line}
                      </text>
                    )
                  )
                )}
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
