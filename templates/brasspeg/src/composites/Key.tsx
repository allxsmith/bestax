// The key a password is cut as, drawn for this template. Its shape comes from
// the cut's id, and how many teeth it has from how hard the password is to
// guess, so the same password is always the same key.
import { useId, type ReactNode } from 'react';
import type { KeyShape } from '../vault';

export type Metal = 'brass' | 'steel' | 'tarnish';

/** Light, middle and dark of each metal. */
const METALS: Record<Metal, [string, string, string]> = {
  brass: ['#f4d484', '#c8922f', '#8a5d15'],
  steel: ['#eef1f3', '#a9b3ba', '#6d7980'],
  tarnish: ['#b9c0a2', '#86917a', '#4f5f54'],
};

/** A number that's the same for the same text. */
function hashOf(text: string) {
  let hash = 50;
  for (const letter of text)
    hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
  return (hash ^ (hash >>> 13)) >>> 0;
}

/** Numbers from 0 to 1, each from the one before. */
function numbersFrom(seed: number) {
  let hash = seed;
  return () => {
    hash = (Math.imul(hash ^ (hash >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32;
  };
}

const BOWS: ReactNode[] = [
  <circle key="round" cx="32" cy="32" r="27" />,
  <path
    key="six-sided"
    d="M32 4 56 18V46L32 60 8 46V18Z"
    strokeLinejoin="round"
  />,
  <path
    key="lobed"
    d="M32 5a14 14 0 0 1 13.5 18.5a16 16 0 0 1-1.5 32.5H20a16 16 0 0 1-1.5-32.5A14 14 0 0 1 32 5Z"
  />,
  <rect key="square" x="7" y="7" width="50" height="50" rx="13" />,
];

// The blade, in a drawing 64 wide and 168 tall: its two sides, where the
// teeth start and where they end.
const LEFT = 24;
const RIGHT = 41;
const TOP = 70;
const TIP = 156;

/** The blade's outline, its teeth cut into the right side from the tip up. */
function bladeOf(cuts: number, next: () => number) {
  const step = (TIP - TOP - 12) / cuts;
  let path = `M${LEFT} 56V${TIP - 4}L${(LEFT + RIGHT) / 2 - 2} ${TIP + 5}L${RIGHT} ${TIP - 6}`;
  let y = TIP - 8;
  for (let cut = 0; cut < cuts; cut += 1) {
    const inward = RIGHT - (2 + Math.round(next() * 4) * 1.9);
    path += `L${inward.toFixed(1)} ${(y - step * 0.32).toFixed(1)}V${(y - step * 0.62).toFixed(1)}L${RIGHT} ${(y - step).toFixed(1)}`;
    y -= step;
  }
  return `${path}V56Z`;
}

export interface KeyProps {
  shape: KeyShape;
  metal?: Metal;
  /** Its length, as a CSS size. */
  length: string;
  /** Lying on its side, teeth down, in place of hanging. */
  isFlat?: boolean;
  className?: string;
}

/** A picture only: the words beside it say the same. */
export function Key({
  shape: { cut, cuts },
  metal = 'brass',
  length,
  isFlat = false,
  className,
}: KeyProps) {
  const id = useId();
  const seed = hashOf(cut);
  const next = numbersFrom(seed);
  const bow = BOWS[seed % BOWS.length];
  const [light, middle, dark] = METALS[metal];
  const fill = `url(#${id})`;
  return (
    <svg
      viewBox={isFlat ? '0 0 168 64' : '0 0 64 168'}
      style={isFlat ? { width: length } : { height: length }}
      className={className ? `key ${className}` : 'key'}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0" stopColor={light} />
          <stop offset="0.55" stopColor={middle} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <g transform={isFlat ? 'matrix(0 1 1 0 0 0)' : undefined} stroke={dark}>
        <path d={bladeOf(cuts, next)} fill={fill} strokeLinejoin="round" />
        <path
          d={`M${LEFT + 5} 62V${TIP - 10}`}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <g fill={fill}>{bow}</g>
        <g
          fill="none"
          stroke={light}
          strokeWidth="1.3"
          opacity="0.75"
          transform="translate(5.76 5.76) scale(0.82)"
        >
          {bow}
        </g>
        <circle cx="32" cy="17" r="6.5" fill="var(--hole)" />
        {metal === 'tarnish' && (
          <g fill="#6f9a86" stroke="none" opacity="0.6">
            <ellipse cx="22" cy="44" rx="8" ry="5" />
            <ellipse cx="44" cy="35" rx="5" ry="8" />
            <ellipse cx="30" cy="92" rx="4" ry="9" />
            <ellipse cx="33" cy="128" rx="3.5" ry="7" />
          </g>
        )}
      </g>
    </svg>
  );
}
