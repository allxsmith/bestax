import type { ReactNode } from 'react';

/**
 * The pieces the buildings are drawn from, in feet. The ground is at 0 and up
 * is negative, as SVG has it, so `up` is how far off the ground a piece starts.
 * Their colors and lines are classes in index.css.
 */
interface Piece {
  x?: number;
  up?: number;
  wide: number;
  high: number;
  className?: string;
}

export const Block = ({
  x = 0,
  up = 0,
  wide,
  high,
  className = 'wall',
}: Piece) => (
  <rect x={x} y={-up - high} width={wide} height={high} className={className} />
);

/** Windows in a row, `step` feet apart, each split by `bars` upright bars. */
export const Windows = ({
  x = 0,
  up = 0,
  wide,
  high,
  many = 1,
  step = 0,
  bars = 0,
}: Piece & { many?: number; step?: number; bars?: number }) =>
  Array.from({ length: many }, (_, index) => {
    const left = x + index * step;
    const panes = Array.from(
      { length: bars },
      (_each, bar) =>
        `M${left + ((bar + 1) * wide) / (bars + 1)} ${-up - high}v${high}`
    );
    return (
      <g key={index} className="window">
        <rect x={left} y={-up - high} width={wide} height={high} />
        {bars > 0 && <path d={panes.join('')} />}
      </g>
    );
  });

/** Upright boards. */
export const Boards = ({
  x = 0,
  up = 0,
  wide,
  high,
  step,
}: Piece & { step: number }) => (
  <path
    className="boards"
    d={Array.from(
      { length: Math.floor(wide / step) - 1 },
      (_, index) => `M${x + (index + 1) * step} ${-up}v${-high}`
    ).join('')}
  />
);

/** Somebody about five and a half feet tall. */
export const Person = ({ x, isTurned }: { x: number; isTurned?: boolean }) => (
  <g
    className="person"
    transform={`translate(${x} 0) scale(${isTurned ? -1 : 1} 1)`}
  >
    <circle cy="-5.1" r="0.48" />
    <path d="M-.62-4.45q.62-.3 1.24 0l.25 2h-.3l.05 2.45h-.5L0-1.9-.12 0h-.5l.05-2.45h-.3z" />
  </g>
);

export const Tree = ({ x, high = 26 }: { x: number; high?: number }) => (
  <g className="tree" transform={`translate(${x} 0)`}>
    <path d={`M0 0v${-high / 2}`} />
    <ellipse cy={-high * 0.66} rx={high * 0.24} ry={high * 0.34} />
  </g>
);

/** Anything drawn in feet, and as wide as the room it's given. */
export const Feet = ({
  from = 0,
  long,
  top,
  children,
}: {
  from?: number;
  long: number;
  top: number;
  children: ReactNode;
}) => (
  <svg viewBox={`${from} ${-top} ${long} ${top}`} className="feet" aria-hidden>
    {children}
  </svg>
);
