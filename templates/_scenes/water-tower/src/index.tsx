/**
 * Water tower: a tank on a braced stand, with a window in its side that shows
 * how much is left. `level` sets the water, from 0 to 100, and a template can
 * change it as it goes: the water rises or falls to the new mark.
 *
 * It has no field of its own, so it stands on whatever is behind it: hills, a
 * plain page, a card. Its feet and the foot of its pipe end at the bottom edge,
 * for a page that carries the ground, or the pipe, on from there. The pipe
 * leaves at `PIPE_X` of the drawing's width. The seed places the bubbles.
 */
import {
  Linear,
  SceneFrame,
  between,
  clamp,
  mix,
  n,
  paletteFor,
  random,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 420;
const H = 440;

/** The window, and the water's surface at full and at empty. */
const WINDOW = { x: 104, y: 124, width: 170, height: 132 };
const FULL = 130;
const EMPTY = 254;

/** The pipe's middle, and where it is across the drawing, from 0 to 1. */
const PIPE = 110;
export const PIPE_X = PIPE / W;

const MOTION = [
  '.bxs-water-tower .water-tower-water{transition:transform 1.2s ease-in-out}',
  '.bxs-water-tower .water-tower-waves{animation:water-tower-waves 7s linear infinite}',
  '@keyframes water-tower-waves{to{transform:translateX(-84px)}}',
  '.bxs-water-tower .water-tower-bubble{animation:water-tower-bubble 6s ease-in infinite}',
  '@keyframes water-tower-bubble{0%{opacity:0;transform:translateY(34px)}',
  '25%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}',
].join('');

export interface WaterTowerProps extends SceneProps {
  /** How full the tank is, from 0 to 100. */
  level?: number;
}

export function WaterTower(props: WaterTowerProps) {
  const {
    seed = 1,
    level = 62,
    label = 'A water tank with a domed roof on a tall braced stand, a window in its side showing how full it is beside a scale, and a pipe running down from it.',
  } = props;
  const ids = useSceneIds('water-tower', props.idPrefix);
  const p = paletteFor(props, 'day');
  const full = clamp(level, 0, 100);

  const enamel = mix(p.pale, p.body[0], 0.05);
  const steel = mix(mix(p.body[2], p.pale, 0.45), '#8a8f92', 0.5);
  const copper = {
    lit: shade(p.warm, 0.4),
    mid: p.warm,
    dark: shade(p.warm, -0.36),
  };
  const glass = p.dark
    ? mix(p.body[2], p.ink, 0.6)
    : mix(p.body[0], p.pale, 0.84);
  // The scale is written on the pale tank, whatever the palette.
  const ink = mix(p.ink, p.body[2], 0.15);

  const next = random(subSeed(seed, 1));
  const bubbles = [0, 1, 2, 3, 4].map(i => ({
    x: n(122 + i * 33 + between(next, -9, 9)),
    y: n(between(next, 22, 62)),
    r: n(between(next, 2.4, 5)),
    delay: n(-between(next, 0, 6)),
  }));
  const mark = (at: number) => n(EMPTY - ((EMPTY - FULL) * at) / 100);
  const wave = 'M104 0q21 -7 42 0t42 0t42 0t42 0t42 0t42 0t42 0';

  return (
    <SceneFrame
      {...props}
      name="water-tower"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('tank')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(steel, enamel, 0.35)],
            [0.2, enamel],
            [0.68, enamel],
            [1, mix(steel, enamel, 0.2)],
          ]}
        />
        <Linear
          id={ids.id('roof')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, copper.dark],
            [0.3, copper.lit],
            [0.6, copper.mid],
            [1, copper.dark],
          ]}
        />
        <Linear
          id={ids.id('pipe')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, copper.dark],
            [0.35, copper.lit],
            [1, copper.dark],
          ]}
        />
        <Linear
          id={ids.id('water')}
          stops={[
            [0, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <clipPath id={ids.id('window')}>
          <rect {...WINDOW} rx={12} />
        </clipPath>
      </defs>

      {/* The stand, and the pipe down one side of it. */}
      <g stroke={copper.dark} strokeLinecap="round" fill="none">
        <path d="M138 280L118 440M302 280L322 440" strokeWidth={7} />
        <path
          d="M134 314L312 396M306 314L124 396"
          strokeWidth={3.5}
          strokeOpacity={0.75}
        />
        <path d="M128 360H312" strokeWidth={5} />
      </g>
      <rect
        x={PIPE - 7}
        y={276}
        width={14}
        height={H - 276}
        fill={ids.url('pipe')}
      />
      {[290, 372].map(y => (
        <rect
          key={y}
          x={PIPE - 12}
          y={y}
          width={24}
          height={11}
          rx={3}
          fill={copper.dark}
        />
      ))}

      {/* The tank and its roof. */}
      <rect
        x={68}
        y={92}
        width={304}
        height={188}
        rx={20}
        fill={ids.url('tank')}
        stroke={steel}
        strokeWidth={2}
      />
      <rect x={213} y={38} width={14} height={24} rx={3} fill={copper.dark} />
      <circle cx={220} cy={34} r={8} fill={p.glow} />
      <path
        d="M52 100Q220 74 388 100L388 92Q220 18 52 92Z"
        fill={ids.url('roof')}
      />
      <path d="M70 272H370" stroke={copper.mid} strokeWidth={6} />
      <g fill={copper.dark}>
        {[92, 140, 188, 236, 284, 332, 352].map(x => (
          <circle key={x} cx={x} cy={272} r={2.4} />
        ))}
      </g>

      {/* The window, with the water drawn at the top and let down to its level. */}
      <rect
        x={100}
        y={120}
        width={178}
        height={140}
        rx={15}
        fill={copper.mid}
      />
      <g clipPath={ids.url('window')}>
        <rect {...WINDOW} fill={glass} />
        <g
          className="water-tower-water"
          style={{ transform: `translateY(${mark(full)}px)` }}
        >
          {full > 0 ? (
            <>
              <g className="water-tower-waves">
                <path d={`${wave}V150H104Z`} fill={ids.url('water')} />
                <path
                  d={wave}
                  fill="none"
                  stroke={p.pale}
                  strokeOpacity={0.65}
                  strokeWidth={2.5}
                />
              </g>
              <g fill={p.pale} fillOpacity={0.35}>
                {bubbles.map((b, i) => (
                  <circle
                    key={i}
                    className="water-tower-bubble"
                    style={{ animationDelay: `${b.delay}s` }}
                    cx={b.x}
                    cy={b.y}
                    r={b.r}
                  />
                ))}
              </g>
            </>
          ) : null}
        </g>
        <path
          d="M120 124H150L118 256H104V190Z"
          fill={p.pale}
          fillOpacity={0.22}
        />
      </g>

      {/* The scale, with a pointer at the water's level. */}
      <g fill={ink}>
        {[100, 75, 50, 25, 0].map(at => (
          <g key={at}>
            <path
              d={`M286 ${mark(at)}h${at % 50 ? 8 : 14}`}
              stroke={ink}
              strokeWidth={2.5}
            />
            {at % 50 === 0 ? (
              <text
                x={306}
                y={n(mark(at) + 5.5)}
                fontSize={17}
                fontWeight={600}
              >
                {at}
              </text>
            ) : null}
          </g>
        ))}
      </g>
      <g
        className="water-tower-water"
        style={{ transform: `translateY(${mark(full)}px)` }}
      >
        <path d="M279 0l11 -7v14z" fill={copper.dark} />
      </g>
    </SceneFrame>
  );
}
