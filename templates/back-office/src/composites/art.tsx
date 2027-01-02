import type { ReactNode } from 'react';
import type { Thing } from '../office';
import { daysLeft, isLow, waitFor } from '../reading';
import { useWork } from '../work';
import { many } from '../write';

/** Pegline's mark: a paper pegged to a line. */
export const Mark = () => (
  <svg viewBox="0 0 40 40" width={36} height={36} aria-hidden="true">
    <path className="mark-rope" d="M1 9q19 9 38 0" />
    <path
      d="M10 13h20v19l-6 6H10z"
      fill="#fff"
      stroke="#0f2c20"
      strokeWidth={2}
    />
    <path d="M12 13h16" stroke="#f08a24" strokeWidth={4} />
    <path d="M14.5 7v10M25.500 7v10" stroke="#8f5f2a" strokeWidth={4} />
  </svg>
);

const WOOD = { fill: '#c58f4e', stroke: '#7c4f24' };
const PAINT = { fill: '#3f7fc4', stroke: '#1f4f8f' };
const STRAW = '#e0a445';
const PALE = '#e9cf9c';
const TWINE = '#b97d28';
const WIRE = '#7b8a92';

/** A row of bristles from one side to the other, every third one darker. */
function Tuft({
  from,
  to,
  top,
  long,
  color = STRAW,
  spread = 0,
}: {
  from: number;
  to: number;
  top: number;
  long: number;
  color?: string;
  spread?: number;
}) {
  const last = Math.round((to - from) / 3.4);
  return Array.from({ length: last + 1 }, (_, at) => {
    const part = at / last;
    const x = from + (to - from) * part;
    return (
      <path
        key={at}
        d={`M${x} ${top}L${x + (part - 0.5) * spread} ${top + long}`}
        stroke={at % 3 === 1 ? TWINE : color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    );
  });
}

/** What each thing in the stock looks like, in a box of 64. */
const DRAWN: Record<string, ReactNode> = {
  hand: (
    <>
      <path d="M6 24h32q16-1 20-6l2 5q-6 9-22 9H6z" {...WOOD} />
      <Tuft from={8} to={36} top={33} long={15} />
    </>
  ),
  yard: (
    <>
      <path d="M32 2v34" stroke={WOOD.fill} strokeWidth={5} />
      <rect x={8} y={34} width={48} height={9} rx={3} {...WOOD} />
      <Tuft from={11} to={53} top={44} long={14} />
    </>
  ),
  house: (
    <>
      <path d="M32 2v32" stroke={PAINT.fill} strokeWidth={4.5} />
      <rect x={16} y={33} width={32} height={8} rx={4} {...PAINT} />
      <Tuft from={18} to={46} top={42} long={16} color={PALE} spread={12} />
    </>
  ),
  scrub: (
    <>
      <rect x={6} y={18} width={52} height={14} rx={7} {...WOOD} />
      <Tuft from={10} to={54} top={33} long={12} />
    </>
  ),
  nail: (
    <>
      <path
        d="M20 20q12-12 24 0"
        stroke={WOOD.stroke}
        strokeWidth={3}
        fill="none"
      />
      <rect x={14} y={20} width={36} height={11} rx={5} {...WOOD} />
      <Tuft from={17} to={47} top={32} long={9} color={PALE} />
    </>
  ),
  bottle: (
    <>
      <path d="M12 54L30 34" stroke={WIRE} strokeWidth={4} />
      <path
        d="M28 36L52 10"
        stroke={STRAW}
        strokeWidth={15}
        strokeLinecap="round"
      />
      <path
        d="M25 31l10 10M31 25l10 10M37 18l10 10M43 12l10 10"
        stroke={TWINE}
        strokeWidth={2}
      />
      <path d="M28 36L52 10" stroke={WIRE} strokeWidth={2} />
    </>
  ),
  boot: (
    <>
      <path d="M12 46V20M52 46V20" stroke={WOOD.fill} strokeWidth={6} />
      <Tuft from={20} to={44} top={32} long={13} />
      <path
        d="M16 23h7M16 28h7M16 33h7M16 38h7M41 23h7M41 28h7M41 33h7M41 38h7"
        stroke={STRAW}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <path d="M6 46h52v8H6z" {...WOOD} />
    </>
  ),
  dish: (
    <>
      <Tuft from={37} to={55} top={42} long={11} color={PALE} spread={6} />
      <path
        d="M6 20l34 10"
        stroke={WOOD.fill}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <circle cx={46} cy={32} r={11} {...WOOD} />
    </>
  ),
  chimney: (
    <>
      <path d="M32 62V30" stroke={WIRE} strokeWidth={4} />
      <ellipse
        cx={32}
        cy={25}
        rx={13}
        ry={10}
        fill="none"
        stroke="#5b4023"
        strokeWidth={22}
        strokeDasharray="2.4 2"
      />
      <circle cx={32} cy={25} r={4} fill={WIRE} />
    </>
  ),
  dustpan: (
    <>
      <path d="M10 24h44l6 24q-28 8-56 0z" {...PAINT} />
      <rect x={27} y={6} width={10} height={20} rx={4} {...PAINT} />
    </>
  ),
  coco: (
    <g transform="rotate(-14 32 32)">
      <Tuft from={18} to={46} top={8} long={46} spread={16} />
      <path d="M18 29h28" stroke={PAINT.stroke} strokeWidth={6} />
    </g>
  ),
  beech: [
    [8, 36],
    [33, 36],
    [20, 20],
  ].map(([x, y]) => (
    <g key={x}>
      <rect x={x} y={y} width={24} height={14} rx={3} {...WOOD} />
      <path
        d={`M${x! + 5} ${y! + 5}h13M${x! + 6} ${y! + 9}h11`}
        stroke="#a5713a"
      />
    </g>
  )),
};

/** A thing from the stock, drawn. */
export const Picture = ({ id, size = 46 }: { id: string; size?: number }) => (
  <svg
    className="picture"
    viewBox="0 0 64 64"
    width={size}
    height={size}
    aria-hidden="true"
  >
    {DRAWN[id] ?? (
      <rect x={12} y={18} width={40} height={32} rx={3} {...WOOD} />
    )}
  </svg>
);

const MOST = 28;

/** A brush with a bristle for each working day left, and a mark where more can come. */
export function Bristles({ thing }: { thing: Thing }) {
  const { office } = useWork();
  const left = daysLeft(thing);
  const wait = waitFor(office, thing);
  return (
    <svg
      className={`bristles${isLow(office, thing) ? ' is-low' : ''}`}
      viewBox={`0 0 ${MOST * 7 + 6} 34`}
      width={MOST * 7 + 6}
      height={34}
      role="img"
      aria-label={`${many(left, 'working day')} left, and more takes ${wait}`}
    >
      {Array.from({ length: MOST }, (_, at) => (
        <path
          key={at}
          className={at < left ? 'is-left' : undefined}
          d={`M${6 + at * 7} 9v${at < left ? 20 + ((at * 5) % 4) : 6}`}
        />
      ))}
      <rect
        className="bristles-wood"
        x={0.5}
        y={1}
        width={MOST * 7 + 4}
        height={9}
        rx={4.5}
      />
      <path
        className="bristles-mark"
        d={`M${2.6 + Math.min(wait, MOST) * 7} 11v23`}
      />
    </svg>
  );
}
