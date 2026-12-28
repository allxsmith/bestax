// The drawings that teach: each a plain SVG with a name, on a dark sky of its
// own in both color schemes. A drawing builds up by `step`, as a lesson's
// chapters go by. Their words are drawn larger on a phone, in index.css.
import { useId, type ReactNode } from 'react';
import { Sextant } from '../scenes/sextant';
import { NOON } from '../content';
import { inWords, latitude, MARCH } from '../sun';
import type { FigureKind } from '../types';

const RAD = Math.PI / 180;
type Point = readonly [number, number];
/** A point `r` from another, `degrees` up from the right. */
const from = ([x, y]: Point, r: number, degrees: number): Point => [
  x + r * Math.cos(degrees * RAD),
  y - r * Math.sin(degrees * RAD),
];
const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const arc = (center: Point, r: number, a: number, b: number) =>
  `M${at(from(center, r, a))}A${r} ${r} 0 0 0 ${at(from(center, r, b))}`;

const SUN = NOON.warm;
const PALE = '#ffffff';
const GREEN = '#a6e6c9';

function Sky({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <svg
      className="noon-figure"
      viewBox="0 0 640 360"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={NOON.field[0]} />
          <stop offset="1" stopColor={NOON.field[2]} />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#${id})`} />
      {children}
    </svg>
  );
}

function Sea({ y }: { y: number }) {
  return (
    <>
      <rect y={y} width="640" height={360 - y} fill={NOON.ink} />
      <path
        d={`M0 ${y}H640`}
        stroke={PALE}
        strokeOpacity=".6"
        strokeWidth="2"
      />
    </>
  );
}

/** Horizon, sun, equator and overhead, with the angles that give a latitude. */
export function NoonFigure({
  step = 4,
  plain,
}: {
  step?: number;
  /** Without the numbers, for a lesson that isn't about this sight. */
  plain?: boolean;
}) {
  const you: Point = [250, 300];
  const up = MARCH.height / 60;
  const equator = 90 - MARCH.place / 60;
  const sun = from(you, 262, up);
  return (
    <Sky
      label={
        plain
          ? 'The noon sun over the southern horizon, and the point overhead'
          : `At noon the sun stands ${inWords(MARCH.height)} over the southern horizon${step >= 2 ? `, ${inWords(MARCH.fromOverhead)} from overhead` : ''}${step >= 4 ? `. Less the sun’s distance south of the equator, that’s a latitude of ${latitude(MARCH.place)}` : ''}`
      }
    >
      <Sea y={300} />
      {step >= 3 && (
        <path
          d={`M${at(you)}L${at(from(you, 285, equator))}`}
          stroke={GREEN}
          strokeWidth="2.5"
          strokeDasharray="7 6"
        />
      )}
      <path
        d={`M${at(you)}V34`}
        stroke={PALE}
        strokeOpacity=".75"
        strokeWidth="2.5"
        strokeDasharray="7 6"
      />
      <path d={`M${at(you)}L${at(sun)}`} stroke={SUN} strokeWidth="3" />
      <circle cx={sun[0]} cy={sun[1]} r="17" fill={SUN} />
      <path d={arc(you, 92, 0, up)} fill="none" stroke={SUN} strokeWidth="5" />
      {!plain && (
        <text x="352" y="272" className="noon-number">
          {inWords(MARCH.height)}
        </text>
      )}
      {step >= 2 && (
        <path
          d={arc(you, 128, up, 90)}
          fill="none"
          stroke={PALE}
          strokeWidth="5"
        />
      )}
      {step >= 2 && !plain && (
        <text x="262" y="156" className="noon-number">
          {inWords(MARCH.fromOverhead)}
        </text>
      )}
      {step >= 3 && (
        <text x="362" y="66" className="is-green">
          Over the equator
        </text>
      )}
      {step >= 4 && (
        <>
          <path
            d={arc(you, 62, equator, 90)}
            fill="none"
            stroke={GREEN}
            strokeWidth="6"
          />
          <text
            x="236"
            y={plain ? 243 : 216}
            textAnchor="end"
            className="noon-number is-green"
          >
            Latitude
          </text>
          {!plain && (
            <text
              x="236"
              y="243"
              textAnchor="end"
              className="noon-number is-green"
            >
              {latitude(MARCH.place)}
            </text>
          )}
        </>
      )}
      <text x="236" y="52" textAnchor="end">
        Overhead
      </text>
      <text x={sun[0] + 26} y={sun[1] + 6}>
        Sun at noon
      </text>
      <text x="616" y="332" textAnchor="end">
        South
      </text>
      <circle cx={you[0]} cy={you[1]} r="6" fill={PALE} />
      <text x={you[0]} y="334" textAnchor="middle">
        You
      </text>
    </Sky>
  );
}

/** What the eye sees: the sun coming down, until its lower edge touches the sea. */
function HorizonFigure({ step }: { step: number }) {
  const y = [70, 120, 176][Math.min(step, 3) - 1];
  return (
    <Sky
      label={
        step >= 3
          ? 'Through the telescope, the sun’s lower edge just touches the horizon'
          : 'Through the telescope, the sun comes down toward the horizon'
      }
    >
      <Sea y={220} />
      <path
        d="M470 246h70M96 262h52M330 288h86M180 316h64M500 322h44"
        stroke={PALE}
        strokeOpacity=".3"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {step >= 3 && (
        <path
          d="M190 96Q320 256 450 96"
          fill="none"
          stroke={PALE}
          strokeOpacity=".5"
          strokeWidth="2.5"
          strokeDasharray="7 6"
        />
      )}
      {step < 3 && (
        <path
          d={`M320 ${y + 52}V212M310 202l10 12 10-12`}
          fill="none"
          stroke={PALE}
          strokeOpacity=".75"
          strokeWidth="3"
        />
      )}
      <circle cx="320" cy={y} r="44" fill={SUN} />
      <text x="24" y="250">
        Horizon
      </text>
    </Sky>
  );
}

/** The earth from over the pole: noon runs west from Greenwich to you. */
function GlobeFigure({ step }: { step: number }) {
  const earth: Point = [250, 180];
  return (
    <Sky
      label={`The earth seen from over the north pole, with the sun over Greenwich${step >= 2 ? ' and you to the west of it' : ''}${step >= 3 ? ', 50 degrees around, or 3 hours 20 minutes' : ''}`}
    >
      <circle cx="575" cy="180" r="30" fill={SUN} />
      <path
        d="M536 180H392M536 140L394 128M536 220L394 232"
        stroke={SUN}
        strokeWidth="3"
        strokeDasharray="9 8"
      />
      <circle cx={earth[0]} cy={earth[1]} r="130" fill={NOON.field[2]} />
      <path
        d="M250 50A130 130 0 0 0 250 310Z"
        fill={NOON.ink}
        fillOpacity=".55"
      />
      <circle
        cx={earth[0]}
        cy={earth[1]}
        r="130"
        fill="none"
        stroke={PALE}
        strokeOpacity=".7"
        strokeWidth="2.5"
      />
      <path d={`M${at(earth)}L380 180`} stroke={SUN} strokeWidth="3" />
      <text x="368" y="206" textAnchor="end">
        Greenwich
      </text>
      {step >= 2 && (
        <>
          <path
            d={`M${at(earth)}L${at(from(earth, 130, -50))}`}
            stroke={GREEN}
            strokeWidth="3"
          />
          <circle
            cx={from(earth, 130, -50)[0]}
            cy={from(earth, 130, -50)[1]}
            r="7"
            fill={GREEN}
          />
          <text x="346" y="304" className="is-green">
            You
          </text>
        </>
      )}
      {step >= 3 && (
        <>
          <path
            d={arc(earth, 52, -50, 0)}
            fill="none"
            stroke={PALE}
            strokeWidth="5"
          />
          <text x="236" y="250" textAnchor="end" className="noon-number">
            50°
          </text>
          <text x="236" y="276" textAnchor="end">
            3 h 20 min
          </text>
        </>
      )}
      <circle cx={earth[0]} cy={earth[1]} r="5" fill={PALE} />
      <text x="238" y="174" textAnchor="end">
        North pole
      </text>
    </Sky>
  );
}

const DIPPER: Point[] = [
  [420, 86],
  [430, 134],
  [492, 146],
  [500, 100],
  [540, 78],
  [566, 52],
  [604, 46],
];

/** Polaris over the northern horizon, found from the Big Dipper. */
function PolarisFigure({ step }: { step: number }) {
  const you: Point = [120, 300];
  const star = from(you, 240, 41);
  return (
    <Sky
      label={`Polaris over the northern horizon, on a line from the end of the Big Dipper${step >= 2 ? '. Its height is nearly your latitude' : ''}`}
    >
      <Sea y={300} />
      <path
        d={`M${at(DIPPER[1])}L${at(DIPPER[0])}L${at(star)}`}
        fill="none"
        stroke={PALE}
        strokeOpacity=".6"
        strokeWidth="2.5"
        strokeDasharray="7 6"
      />
      <path
        d={`M${DIPPER.map(at).join('L')}M${at(DIPPER[3])}L${at(DIPPER[0])}`}
        fill="none"
        stroke={PALE}
        strokeOpacity=".35"
        strokeWidth="2"
      />
      {DIPPER.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="5" fill={PALE} />
      ))}
      {step >= 2 && (
        <>
          <path d={`M${at(you)}L${at(star)}`} stroke={GREEN} strokeWidth="3" />
          <path
            d={arc(you, 92, 0, 41)}
            fill="none"
            stroke={GREEN}
            strokeWidth="6"
          />
          <text x="222" y="280" className="noon-number is-green">
            Your latitude, nearly
          </text>
        </>
      )}
      {step >= 3 && (
        <circle
          cx={star[0] - 8}
          cy={star[1] + 8}
          r="24"
          fill="none"
          stroke={SUN}
          strokeWidth="2.5"
          strokeDasharray="5 5"
        />
      )}
      <circle cx={star[0]} cy={star[1]} r="8" fill={SUN} />
      <text x={star[0] - 20} y={star[1] - 26} textAnchor="end">
        Polaris
      </text>
      <circle cx={you[0]} cy={you[1]} r="6" fill={PALE} />
      <text x={you[0]} y="334" textAnchor="middle">
        You
      </text>
      <text x="616" y="332" textAnchor="end">
        North
      </text>
    </Sky>
  );
}

/** A chart with a line across it, one down it, and the place where they cross. */
function ChartFigure({ step }: { step: number }) {
  return (
    <Sky
      label={
        step >= 3
          ? 'A chart where a line of latitude crosses a line of longitude, and a ring round the place'
          : step === 2
            ? 'A chart with a line of latitude and a line of longitude'
            : 'A chart with a line of latitude across it'
      }
    >
      <path
        d="M0 90H640M0 180H640M0 270H640M130 0V360M260 0V360M390 0V360M520 0V360"
        stroke={PALE}
        strokeOpacity=".18"
        strokeWidth="2"
      />
      <path
        d="M0 262C46 250 58 292 104 300S176 330 196 360H0Z"
        fill={GREEN}
        fillOpacity=".35"
      />
      <path d="M0 148H640" stroke={SUN} strokeWidth="4" />
      <text x="24" y="134">
        Noon, by the angle
      </text>
      {step >= 2 && (
        <>
          <path d="M424 0V360" stroke={GREEN} strokeWidth="4" />
          <text x="440" y="326" className="is-green">
            Noon, by the clock
          </text>
        </>
      )}
      {step >= 3 && (
        <>
          <circle
            cx="424"
            cy="148"
            r="22"
            fill="none"
            stroke={PALE}
            strokeWidth="4"
          />
          <text x="456" y="184" className="noon-number">
            You, at noon
          </text>
        </>
      )}
    </Sky>
  );
}

/**
 * The arc and the drum, laid flat: the mark points at the degrees above and
 * the minutes below.
 */
export function ArcScale({ setting }: { setting: number }) {
  const degrees = setting / 60;
  const minutes = setting % 60;
  const wide = 84;
  const narrow = 13;
  const whole = Array.from(
    { length: 11 },
    (_, i) => Math.floor(degrees) - 5 + i
  );
  const small = Array.from(
    { length: 61 },
    (_, i) => Math.floor(minutes) - 30 + i
  );
  return (
    <Sky label="The sextant’s arc with the arm’s mark on it, over the drum. Read it to find the angle.">
      <rect y="58" width="640" height="92" fill={PALE} />
      {whole.map(d => {
        const x = 320 + (d - degrees) * wide;
        const long = d % 5 === 0;
        return (
          <g key={d}>
            <path
              d={`M${x.toFixed(1)} 150V${long ? 112 : 124}`}
              stroke={NOON.ink}
              strokeWidth={long ? 4 : 3}
            />
            <text
              x={x}
              y="98"
              textAnchor="middle"
              className="noon-number is-ink"
            >
              {d}
            </text>
          </g>
        );
      })}
      <rect y="196" width="640" height="92" fill={PALE} />
      {small.map(m => {
        const x = 320 + (m - minutes) * narrow;
        const shown = (m + 60) % 60;
        const long = shown % 5 === 0;
        return (
          <g key={m}>
            <path
              d={`M${x.toFixed(1)} 196V${long ? 226 : 214}`}
              stroke={NOON.ink}
              strokeWidth={long ? 3 : 1.6}
            />
            {shown % 10 === 0 && (
              <text
                x={x}
                y="258"
                textAnchor="middle"
                className="noon-number is-ink"
              >
                {shown}
              </text>
            )}
          </g>
        );
      })}
      {/* The mark, between the two. */}
      <path d="M320 128L304 173H336Z" fill={SUN} />
      <path d="M320 218L304 173H336Z" fill={SUN} />
      <path d="M320 128V218" stroke={NOON.ink} strokeWidth="2" />
      <text x="24" y="42">
        Arc, in degrees
      </text>
      <text x="24" y="322">
        Drum, in minutes
      </text>
    </Sky>
  );
}

/** A lesson's drawing, as far as its chapter has got. */
export function LessonFigure({
  kind,
  step,
  last,
}: {
  kind: FigureKind;
  /** The chapter playing, counted from 1. */
  step: number;
  /** Whether it's the lesson that works the March sight, with its numbers. */
  last?: boolean;
}) {
  switch (kind) {
    case 'noon':
      return <NoonFigure step={step} plain={!last} />;
    case 'horizon':
      return <HorizonFigure step={step} />;
    case 'globe':
      return <GlobeFigure step={step} />;
    case 'polaris':
      return <PolarisFigure step={step} />;
    case 'chart':
      return <ChartFigure step={step} />;
    case 'arc':
      return <ArcScale setting={step >= 2 ? 2 : 0} />;
    case 'sextant':
      return (
        <Sextant
          palette={NOON}
          className="noon-figure"
          style={{ height: '100%' }}
        />
      );
  }
}

/** The circle the telescope shows, with the sun on the horizon. */
export function SightView() {
  const id = useId();
  return (
    <svg
      viewBox="0 0 240 240"
      className="noon-view"
      role="img"
      aria-label="Through the telescope, the sun’s lower edge just touches the horizon"
    >
      <clipPath id={id}>
        <circle cx="120" cy="120" r="108" />
      </clipPath>
      <circle cx="120" cy="120" r="118" fill="#2e333d" />
      <g clipPath={`url(#${id})`}>
        <rect width="240" height="240" fill="#bfe0f2" />
        <rect y="142" width="240" height="100" fill={NOON.field[2]} />
        <path
          d="M30 166h38M150 178h52M78 196h44M168 208h26"
          stroke={PALE}
          strokeOpacity=".35"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="120" cy="107" r="34" fill="#ffb70f" />
        <path d="M0 142H240" stroke={NOON.field[0]} strokeWidth="2.5" />
      </g>
    </svg>
  );
}
