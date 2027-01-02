import type { Cut } from './parts.ts';

/** Six cut shapes, each drawn around 0,0 at a size of about 100. */
const SHAPES = [
  'M0 -50A50 50 0 1 1 0 50A50 50 0 1 1 0 -50Z',
  'M0 -56Q56 -30 50 10Q40 52 0 52Q-42 50 -50 8Q-50 -34 0 -56Z',
  'M0 -54L54 44Q0 62 -54 44Z',
  'M-54 -18Q-10 -58 34 -44Q62 -30 52 6Q38 48 -12 44Q-62 36 -54 -18Z',
  'M-46 -44H46V44Q0 56 -46 44Z',
  'M0 -54Q30 -20 50 10Q50 50 0 50Q-50 50 -50 10Q-30 -20 0 -54Z',
];

/** One piece of the mobile. Where it is and how it's turned are styles, so it can fall. */
export function Piece({
  cut,
  size,
  x = 0,
  y = 0,
  turn = 0,
  numberSize,
  delay = 0,
}: {
  cut: Cut;
  size: number;
  x?: number;
  y?: number;
  turn?: number;
  numberSize: number;
  /** How long after the first one it falls, in milliseconds. */
  delay?: number;
}) {
  const scale = size / 100;
  const isOutline = cut.isUnknown || cut.isIdle;
  return (
    <g
      className={`piece is-paint-${cut.paint}${isOutline ? ' is-outline' : ''}${cut.isUnknown ? ' is-unknown' : ''}`}
      style={{
        transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`,
        transitionDelay: `${delay}ms`,
      }}
    >
      <g transform={`scale(${scale})`}>
        <path
          className="piece-shade"
          d={SHAPES[cut.shape]}
          transform="translate(13 16)"
        />
        <path
          className="piece-cut"
          d={SHAPES[cut.shape]}
          strokeWidth={2.5 / scale}
          strokeDasharray={
            cut.isUnknown ? `${9 / scale} ${6 / scale}` : undefined
          }
        />
      </g>
      <text
        className="piece-number"
        style={{
          transform: `rotate(${-turn}deg)`,
          transitionDelay: `${delay}ms`,
        }}
        dy="0.3em"
        fontSize={numberSize}
      >
        {cut.isUnknown ? '?' : cut.n}
      </text>
    </g>
  );
}

/** A piece by itself, beside its words in a list. */
export const PieceIcon = ({
  cut,
  hasFallen,
}: {
  cut: Cut;
  hasFallen: boolean;
}) => (
  <svg
    className="piece-icon"
    width="40"
    height="40"
    viewBox="-26 -26 52 52"
    aria-hidden="true"
  >
    <Piece cut={cut} size={44} turn={hasFallen ? 16 : 0} numberSize={17} />
  </svg>
);
