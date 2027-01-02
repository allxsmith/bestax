/** What's printed in a passport: stamps, paper and rosettes, all drawn here. */
import type { ReactNode } from 'react';
import { classNames } from '@allxsmith/bestax-bulma';
import { md } from '../blocks/skelderby-world';
import { clock, moment } from '../data/passport';
import type { Check, Stamp } from '../data/store';

const cut = (x: number, y: number, w: number, h: number, c: number) =>
  `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;

/** An edge of small arcs around an oval. */
function scalloped() {
  const points = Array.from({ length: 21 }, (_, at) => {
    const angle = (at / 20) * Math.PI * 2;
    return `${(110 + Math.cos(angle) * 94).toFixed(1)} ${(65 + Math.sin(angle) * 50).toFixed(1)}`;
  });
  return `M${points.join('A15 15 0 0 1 ')}Z`;
}

interface Look {
  outline: ReactNode;
  tilt: number;
  /** One of the inks in `index.css`. */
  ink: number;
  /** How big its word is, and where its middle is. */
  size?: number;
  middle?: number;
}

/** Each check has its own outline, so stamps can be told apart without color. */
const LOOKS: Record<string, Look> = {
  read: {
    tilt: -5,
    ink: 0,
    outline: (
      <>
        <ellipse cx="110" cy="65" rx="103" ry="57" />
        <ellipse cx="110" cy="65" rx="96" ry="50.5" strokeWidth="1.2" />
      </>
    ),
  },
  tests: {
    tilt: 3,
    ink: 1,
    outline: (
      <>
        <rect x="12" y="12" width="196" height="106" rx="9" />
        <rect x="18" y="18" width="184" height="94" rx="5" strokeWidth="1.2" />
      </>
    ),
  },
  parts: {
    tilt: -2,
    ink: 2,
    outline: (
      <>
        <path d={cut(10, 9, 200, 112, 28)} />
        <path d={cut(16.5, 15.5, 187, 99, 25)} strokeWidth="1.2" />
      </>
    ),
  },
  keys: {
    tilt: 5,
    ink: 3,
    outline: (
      <>
        <path d="M44 10H176L210 65L176 120H44L10 65Z" />
        <path d="M48 16.5H172L202 65L172 113.5H48L18 65Z" strokeWidth="1.2" />
      </>
    ),
  },
  scan: {
    tilt: -4,
    ink: 2,
    outline: (
      <>
        <rect x="10" y="14" width="200" height="102" />
        <path d="M10 27H210M10 103H210" strokeWidth="1.2" />
      </>
    ),
  },
  back: {
    tilt: 2,
    ink: 1,
    size: 23.5,
    middle: 114,
    outline: <path d="M10 20H170L210 65L170 110H10L34 65Z" />,
  },
  mouse: {
    tilt: 4,
    ink: 4,
    outline: <path d={scalloped()} strokeWidth="2.6" />,
  },
  told: {
    tilt: -3,
    ink: 5,
    outline: (
      <path d="M12 12H208V48A17 17 0 0 0 208 82V118H12V82A17 17 0 0 0 12 48Z" />
    ),
  },
};

/** For a check of your own that has no outline here yet. */
const PLAIN: Look = {
  tilt: 0,
  ink: 1,
  outline: <rect x="12" y="12" width="196" height="106" />,
};

/** The stamp in a box. One that was waived is dashed, whichever check it's for. */
export function StampMark({
  check,
  stamp,
  isFresh = false,
}: {
  check: Check;
  stamp: Stamp;
  /** Just put there, so it comes down on the paper. */
  isFresh?: boolean;
}) {
  const look = LOOKS[check.id] ?? PLAIN;
  const { waiver } = stamp;
  const ink =
    waiver || stamp.hasFailed
      ? 'var(--toll-warn)'
      : `var(--toll-ink-${look.ink})`;
  const x = waiver ? 110 : (look.middle ?? 110);
  const state = waiver ? 'Waived' : stamp.hasFailed ? 'Turned back' : 'Stamped';
  return (
    <svg
      viewBox="0 0 220 130"
      className={classNames('stamp', { 'is-fresh': isFresh })}
      role="img"
      aria-label={`${state}${waiver ? ` until ${md(waiver.ends)}` : ''} by ${stamp.by}, ${moment(stamp.at)}`}
    >
      <g
        transform={`rotate(${look.tilt} 110 65) translate(5.5 3.25) scale(0.95)`}
      >
        <g fill="none" stroke={ink} strokeWidth="3.2">
          {waiver ? (
            <>
              <rect
                x="8"
                y="12"
                width="204"
                height="106"
                strokeDasharray="13 6"
              />
              <path d="M8 33H212M8 97H212" strokeWidth="1.2" />
            </>
          ) : (
            look.outline
          )}
        </g>
        <g fill={ink} textAnchor="middle" className="stamp-words">
          <text x={x} y={waiver ? 27.5 : 41} fontSize="12" fontWeight="500">
            {waiver
              ? 'let through once'
              : stamp.isMachine
                ? 'by machine'
                : 'by hand'}
          </text>
          <text
            x={x}
            y="71"
            fontSize={waiver ? 31 : stamp.hasFailed ? 23.5 : (look.size ?? 27)}
            fontWeight="800"
            letterSpacing="-0.5"
          >
            {waiver ? 'WAIVED' : stamp.hasFailed ? 'NOT PASSED' : check.stamp}
          </text>
          <text x={x} y={waiver ? 89 : 92} fontSize="13" fontWeight="600">
            {waiver ? `ends ${md(waiver.ends)}` : moment(stamp.at)}
          </text>
          {waiver && (
            <text x="110" y="111" fontSize="11.5" fontWeight="500">
              {moment(stamp.at)}
            </text>
          )}
        </g>
      </g>
    </svg>
  );
}

/** A box nobody has stamped, and who it's waiting on. */
export const EmptyBox = ({ who }: { who?: string }) => (
  <div className="empty-box">
    <strong>No stamp yet</strong>
    <span>{who ? `Waiting on ${who.split(' ')[0]}` : 'Nobody was asked'}</span>
  </div>
);

/** The one across the passport once every box is filled, or when it's gone. */
export function BigStamp({ left }: { left: Date | null }) {
  return (
    <svg
      viewBox="0 0 340 116"
      className="stamp"
      role="img"
      aria-label={left ? `Left ${moment(left)}` : 'Cleared to leave'}
    >
      <g transform="rotate(-3 170 58)">
        <g fill="none" stroke="var(--toll-ink-1)">
          <rect x="12" y="20" width="316" height="76" rx="8" strokeWidth="4" />
          <rect
            x="19"
            y="27"
            width="302"
            height="62"
            rx="4"
            strokeWidth="1.4"
          />
        </g>
        <g fill="var(--toll-ink-1)" textAnchor="middle" className="stamp-words">
          {left ? (
            <>
              <text x="170" y="60" fontSize="27" fontWeight="800">
                LEFT
              </text>
              <text x="170" y="80" fontSize="14" fontWeight="600">
                {md(left)}, {clock(left)}
              </text>
            </>
          ) : (
            <text
              x="170"
              y="67"
              fontSize="26"
              fontWeight="800"
              letterSpacing="-0.8"
            >
              CLEARED TO LEAVE
            </text>
          )}
        </g>
      </g>
    </svg>
  );
}

const LINES = Array.from({ length: 26 }, (_, row) => row);

/** Banknote lines, so a page reads as paper. */
export const Paper = ({ seed }: { seed: number }) => (
  <svg
    className="paper-lines"
    viewBox="0 0 600 600"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    {LINES.map(row => (
      <path
        key={row}
        d={`M${Array.from({ length: 63 }, (_, at) => {
          const x = at * 10 - 10;
          const y =
            row * 24 -
            6 +
            Math.sin(x / 58 + row * 0.42 + seed) * 17 +
            Math.sin(x / 23 - row * 0.6) * 4;
          return `${x} ${y.toFixed(1)}`;
        }).join('L')}`}
        stroke={`var(--toll-line-${row % 2})`}
      />
    ))}
  </svg>
);

const RINGS = Array.from({ length: 11 }, (_, ring) => ring);

/** A rosette drawn from the release's own number, so each has its own. */
export function Rosette({ id }: { id: string }) {
  const number = Number(id.replace(/\D/g, ''));
  const petals = 5 + (number % 7);
  const twist = 2 + (number % 3);
  const ring = (radius: number, wave: number, turn: number) =>
    `M${Array.from({ length: 181 }, (_, at) => {
      const angle = (at / 90) * Math.PI;
      const from =
        radius +
        wave * Math.cos(petals * angle + turn) +
        4 * Math.cos(petals * twist * angle);
      return `${(105 + from * Math.cos(angle)).toFixed(1)} ${(105 + from * Math.sin(angle)).toFixed(1)}`;
    }).join('L')}Z`;
  return (
    <svg viewBox="0 0 210 210" className="rosette" aria-hidden="true">
      {RINGS.map(place => (
        <path
          key={place}
          d={ring(20 + place * 6.3, 5 + place * 0.95, place * 0.34)}
          stroke={`var(--toll-thread-${place % 3})`}
        />
      ))}
    </svg>
  );
}
