import { useId } from 'react';
import { ListItem, UnorderedList } from '@allxsmith/bestax-bulma';
import { dollars } from '../format.ts';
import type { Length } from '../prices.ts';
import { downDollar, layRun, START, WIDE, type Piece } from './run.ts';
import { PHONE, useIsUnder } from './useIsUnder.ts';

export interface Bill {
  lengths: Length[];
  total: number;
}

/** The roundness of the copper, across the pipe. */
const Copper = ({ id, isDown }: { id: string; isDown?: boolean }) => (
  <linearGradient id={id} x1="0" y1="0" x2={isDown ? 1 : 0} y2={isDown ? 0 : 1}>
    <stop offset="0" stopColor="var(--copper-dark)" />
    <stop offset=".18" stopColor="var(--copper)" />
    <stop offset=".36" stopColor="var(--copper-lit)" />
    <stop offset=".62" stopColor="var(--copper)" />
    <stop offset="1" stopColor="var(--copper-dark)" />
  </linearGradient>
);

const THICK = 58;
/** From one row's middle to the next one's, and to the first. */
const ROW = 156;
const TOP = 74;
/** A rough width for words at the size they're drawn, to see what fits. */
const fits = (words: string, size: number, room: number) =>
  words.length * size * 0.5 < room;

/** The size a job's name is drawn at under its length, if it fits there. */
const underSize = (about: string, size: number) =>
  size > 120 ? [17, 15].find(each => fits(about, each, size)) : undefined;

/**
 * The names of the jobs with no length long enough to have it under it. Each
 * goes under the job's lengths together, on the row that has the most of them.
 */
function namesAcross(pieces: Piece[]) {
  const jobs = new Map<string, Piece[]>();
  for (const piece of pieces)
    jobs.set(piece.length.about, [
      ...(jobs.get(piece.length.about) ?? []),
      piece,
    ]);
  return [...jobs].flatMap(([about, mine]) => {
    if (
      mine.some(
        ({ isNamed, from, to }) =>
          isNamed && underSize(about, Math.abs(to - from))
      )
    )
      return [];
    const rows = [...new Set(mine.map(({ row }) => row))].map(row => {
      const ends = mine
        .filter(each => each.row === row)
        .flatMap(({ from, to }) => [from, to]);
      return { row, from: Math.min(...ends), to: Math.max(...ends) };
    });
    const { row, from, to } = rows.reduce((a, b) =>
      b.to - b.from > a.to - a.from ? b : a
    );
    // Lengths either side of a turn can be short on both rows, and then it's
    // small and runs a little past its own.
    const fontSize = underSize(about, to - from) ?? 15;
    return { about, row, x: (from + to) / 2, fontSize };
  });
}

/** The pipe along the page, turning back at each side, into the sink. */
function Across({ lengths, total }: Bill) {
  const id = useId();
  const { pieces, turns, end } = layRun(lengths);
  const y = (row: number) => TOP + row * ROW;
  const last = y(end.row);
  const mouth = end.x + end.way * 72;
  const rim = last + 168;
  const sink = Math.max(140, Math.min(WIDE - 140, mouth));
  return (
    <svg viewBox={`0 0 ${WIDE} ${rim + 122}`} className="pipe" aria-hidden>
      <defs>
        <Copper id={id} />
      </defs>
      <rect
        y={y(0) - THICK / 2}
        width={START}
        height={THICK}
        fill={`url(#${id})`}
      />
      <rect
        x={START - 9}
        y={y(0) - THICK / 2 - 6}
        width="18"
        height={THICK + 12}
        rx="5"
        className="collar"
      />
      <path
        d={`M${mouth - 13} ${last + 56}h26V${rim + 4}h-26z`}
        className="water"
      />
      {turns.map(({ row, x, way }) => (
        <g key={row} className="turn">
          {[THICK, THICK - 14, 12].map(width => (
            <path
              key={width}
              d={`M${x} ${y(row)}h${way * 10}q${way * 42} 0 ${way * 42} 42v${ROW - 84}q0 42 ${-way * 42} 42h${-way * 10}`}
              strokeWidth={width}
            />
          ))}
        </g>
      ))}
      {pieces.map(({ length, row, from, to, isNamed, isEnd }) => {
        const size = Math.abs(to - from);
        const middle = (from + to) / 2;
        const about = underSize(length.about, size);
        const name = [19, 17, 15].find(each => fits(length.name, each, size));
        return (
          <g key={`${length.id}-${row}`} className="piece">
            <rect
              x={Math.min(from, to)}
              y={y(row) - THICK / 2}
              width={size}
              height={THICK}
              fill={`url(#${id})`}
            />
            {isNamed && (
              <>
                <text x={middle} y={y(row) + 9} className="figure">
                  {dollars(length.price)}
                </text>
                <text
                  x={middle}
                  y={y(row) - THICK / 2 - 16}
                  fontSize={name ?? 15}
                  className="name"
                >
                  {length.name}
                </text>
                {about && (
                  <text
                    x={middle}
                    y={y(row) + THICK / 2 + 27}
                    fontSize={about}
                    className="about"
                  >
                    {length.about}
                  </text>
                )}
              </>
            )}
            {isEnd && (
              <rect
                x={to - 9}
                y={y(row) - THICK / 2 - 6}
                width="18"
                height={THICK + 12}
                rx="5"
                className="collar"
              />
            )}
          </g>
        );
      })}
      {namesAcross(pieces).map(({ about, row, x, fontSize }) => (
        <text
          key={about}
          x={x}
          y={y(row) + THICK / 2 + 27}
          fontSize={fontSize}
          className="about"
        >
          {about}
        </text>
      ))}
      <path
        d={`M${end.x + end.way * 9} ${last}h${end.way * 35}q${end.way * 28} 0 ${end.way * 28} 28v36`}
        className="spout"
        strokeWidth="40"
      />
      <path
        d={`M${end.x + end.way * 46} ${last - 18}v-30m-25 0h50`}
        className="spout"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d={`M${sink - 125} ${rim}h250v44q0 70 -70 70h-110q-70 0 -70 -70z`}
        className="sink"
      />
      <rect
        x={sink - 137}
        y={rim - 14}
        width="274"
        height="26"
        rx="13"
        className="rim"
      />
      <ellipse cx={mouth} cy={rim - 1} rx="46" ry="6" className="water" />
      <text x={sink} y={rim + 84} fontSize="62" className="total">
        {dollars(total)}
      </text>
    </svg>
  );
}

const DOWN = { width: 340, middle: 52, thick: 50, top: 26 };

/** The pipe straight down the page, for a phone. */
function Down({ lengths, total }: Bill) {
  const id = useId();
  const { width, middle, thick, top } = DOWN;
  const dollar = downDollar(total);
  const end = top + total * dollar;
  const starts = lengths.map(
    (_, index) =>
      top +
      dollar *
        lengths.slice(0, index).reduce((sum, { price }) => sum + price, 0)
  );
  return (
    <svg viewBox={`0 0 ${width} ${end + 190}`} className="pipe" aria-hidden>
      <defs>
        <Copper id={id} isDown />
      </defs>
      <rect
        x={middle - thick / 2}
        width={thick}
        height={top}
        fill={`url(#${id})`}
      />
      <rect
        x={middle - thick / 2 - 5}
        y={top - 8}
        width={thick + 10}
        height="14"
        rx="4"
        className="collar"
      />
      <path d={`M${middle - 11} ${end + 40}h22v60h-22z`} className="water" />
      {lengths.map((length, index) => {
        const size = length.price * dollar;
        const from = starts[index];
        const at = from + size / 2;
        return (
          <g key={length.id} className="piece">
            <rect
              x={middle - thick / 2}
              y={from}
              width={thick}
              height={size}
              fill={`url(#${id})`}
            />
            <rect
              x={middle - thick / 2 - 5}
              y={from + size - 7}
              width={thick + 10}
              height="14"
              rx="4"
              className="collar"
            />
            <text x={middle + 46} y={at} fontSize="18" className="name is-down">
              {length.name}
            </text>
            <text
              x={middle + 46}
              y={at + 20}
              fontSize="15"
              className="about is-down"
            >
              {length.about}
            </text>
            <text x={width - 4} y={at + 8} className="figure is-down">
              {dollars(length.price)}
            </text>
          </g>
        );
      })}
      <rect
        x={middle - 20}
        y={end + 6}
        width="40"
        height="40"
        className="rim"
      />
      <path
        d={`M${middle + 20} ${end + 24}h24m0-16v32`}
        className="spout"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d={`M8 ${end + 96}h${width - 16}v30q0 60-60 60h${136 - width}q-60 0-60-60z`}
        className="sink"
      />
      <rect y={end + 84} width={width} height="22" rx="11" className="rim" />
      <ellipse cx={middle} cy={end + 95} rx="34" ry="5" className="water" />
      <text x={width / 2} y={end + 163} fontSize="50" className="total">
        {dollars(total)}
      </text>
    </svg>
  );
}

/**
 * The price, as a run of copper pipe: each length is as long as what it
 * costs, and the total is in the sink. The drawing is hidden from screen
 * readers, which get the same bill as a list.
 */
export function Pipe(bill: Bill) {
  const isPhone = useIsUnder(PHONE);
  // What costs nothing has no length to draw.
  const drawn = { ...bill, lengths: bill.lengths.filter(each => each.price) };
  return (
    <div className="pipe-box">
      {isPhone ? <Down {...drawn} /> : <Across {...drawn} />}
      <UnorderedList visibility="sr-only" aria-label="What it costs">
        {bill.lengths.map(({ id, name, about, price }) => (
          <ListItem key={id}>
            {name}, {dollars(price)}. {about}.
          </ListItem>
        ))}
        <ListItem>In all, {dollars(bill.total)}.</ListItem>
      </UnorderedList>
    </div>
  );
}
