import { usePalette } from '../palette.ts';
import { Kingfisher, PIPE_Y, SPOUT_X } from '../scenes/kingfisher';
import { SceneButton } from '../scenes/scene-kit';
import { Valve } from './Valve.tsx';

/** The drawing's size, the height of the pipe's middle, and what sits along it. */
const W = 1200;
const H = 152;
const PIPE = 66;
const VALVES = [148, 465, 782];
const JOINTS = [60, 306, 624, 930];
/** The tap's mouth, over the bucket, and the size the kingfisher's drawing takes. */
const SPOUT = 1075;
const BIRD = { width: 100, height: 120 };
const BIRD_X = SPOUT - SPOUT_X * BIRD.width;
const BIRD_Y = PIPE - PIPE_Y * BIRD.height;
const START = 62;
const END = BIRD_X + 2;

export interface Flow {
  /** How many of the three valves are open. */
  open: number;
  /** Whether there is any water to come down from the tank. */
  isWet: boolean;
  /** Whether it's running into the bucket. */
  isPouring: boolean;
}

/**
 * The pipe over the steps, from the tank's outlet to the tap: water fills it as
 * far as the first shut valve. Nothing in bestax draws a line that fills and
 * carries on into a picture.
 */
export function Waterline({ open, isWet, isPouring }: Flow) {
  const palette = usePalette();
  const reach = isWet ? (VALVES[open] ?? END) : START;
  const share = (reach - START) / (END - START);
  return (
    <div className="waterline">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="well-across">
            <stop offset="0" stopColor="var(--copper-dark)" />
            <stop offset=".35" stopColor="var(--copper-lit)" />
            <stop offset="1" stopColor="var(--copper-dark)" />
          </linearGradient>
          <linearGradient id="well-down" x2="0" y2="1">
            <stop offset="0" stopColor="var(--copper-dark)" />
            <stop offset=".35" stopColor="var(--copper-lit)" />
            <stop offset="1" stopColor="var(--copper-dark)" />
          </linearGradient>
        </defs>
        <rect x="23" y="-2" width="14" height="46" fill="url(#well-across)" />
        <path
          d={`M30 40V46Q30 ${PIPE} 50 ${PIPE}H64`}
          fill="none"
          stroke="var(--copper)"
          strokeWidth="16"
        />
        <rect
          x="60"
          y={PIPE - 11}
          width={END - 60}
          height="22"
          rx="4"
          className="glass"
        />
        <rect
          x={START}
          y={PIPE - 7}
          width={END - START}
          height="16"
          className="waterline-water"
          style={{ transform: `scaleX(${share})` }}
        />
        <path
          key={reach}
          d={`M${START + 4} ${PIPE - 3}H${Math.max(START + 4, reach - 6)}`}
          className={
            open === 3 ? 'waterline-shine is-moving' : 'waterline-shine'
          }
          opacity={isWet ? 1 : 0}
        />
        {JOINTS.map(x => (
          <rect
            key={x}
            x={x - 7}
            y={PIPE - 15}
            width="14"
            height="30"
            rx="3"
            fill="url(#well-down)"
          />
        ))}
        {VALVES.map((x, i) => (
          <g key={x}>
            <path
              d={`M${x} ${PIPE + 26}V${H - 4}`}
              className="waterline-lead"
            />
            <Valve x={x} y={PIPE} isOpen={i < open} />
          </g>
        ))}
        {isPouring && (
          <rect
            x={SPOUT - 7}
            y={PIPE + 34}
            width="14"
            height={H - PIPE - 33}
            className="pour"
          />
        )}
      </svg>
      <div
        className="bird"
        style={{
          left: `${(BIRD_X / W) * 100}%`,
          top: `${(BIRD_Y / H) * 100}%`,
          width: `${(BIRD.width / W) * 100}%`,
        }}
      >
        <SceneButton
          label="Say hello to the kingfisher"
          says="The kingfisher hops, and a drop falls from the tap"
          glow={palette.glow}
        >
          <Kingfisher palette={palette} label="" />
        </SceneButton>
      </div>
    </div>
  );
}
