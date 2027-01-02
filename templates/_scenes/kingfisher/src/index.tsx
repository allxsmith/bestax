/**
 * Kingfisher: a small bird on a garden tap, at the end of a pipe that comes in
 * from the left. It bobs its head now and then, and its trick, in a
 * SceneButton, is a hop that shakes a drop out of the tap.
 *
 * It has no field of its own, so it sits on whatever is behind it, and a page
 * can carry on the pipe: that meets the left edge at `PIPE_Y` of the drawing's
 * height, `PIPE_SIZE` of it thick, and the tap's mouth is over `SPOUT_X` of its
 * width. The seed sets the flecks on the wing.
 */
import {
  Linear,
  SceneFrame,
  between,
  mix,
  n,
  paletteFor,
  random,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 400;
const H = 480;

/** The pipe's middle and thickness, and the middle of the tap's mouth. */
const PIPE = 304;
const THICK = 88;
const SPOUT = 296;
export const PIPE_Y = PIPE / H;
export const PIPE_SIZE = THICK / H;
export const SPOUT_X = SPOUT / W;

const MOTION = [
  '.bxs-kingfisher .kingfisher-head{animation:kingfisher-head 7s ease-in-out infinite;',
  'transform-box:view-box;transform-origin:176px 90px}',
  '@keyframes kingfisher-head{0%,62%,100%{transform:rotate(0)}68%,80%{transform:rotate(9deg)}',
  '86%{transform:rotate(-4deg)}}',
  '[data-trick] .bxs-kingfisher .kingfisher-bird{animation:kingfisher-hop 1.4s ease-in-out}',
  '@keyframes kingfisher-hop{0%,45%,100%{transform:translateY(0)}18%{transform:translateY(-26px)}',
  '62%{transform:translateY(-12px)}78%{transform:translateY(0)}}',
  '[data-trick] .bxs-kingfisher .kingfisher-drop{animation:kingfisher-drop 1.4s ease-in}',
  '@keyframes kingfisher-drop{0%,28%{opacity:0;transform:translateY(-14px)}',
  '40%{opacity:1;transform:translateY(0)}90%{opacity:1}100%{opacity:0;transform:translateY(40px)}}',
].join('');

export function Kingfisher(props: SceneProps) {
  const {
    seed = 1,
    label = 'A kingfisher with a long bill, perched on a garden tap at the end of a pipe.',
  } = props;
  const ids = useSceneIds('kingfisher', props.idPrefix);
  const p = paletteFor(props, 'day');
  const copper = {
    lit: shade(p.warm, 0.4),
    mid: p.warm,
    dark: shade(p.warm, -0.36),
  };
  const feather = p.body[1];
  const deep = p.body[2];
  const breast = mix(p.warm, '#f08a4b', 0.6);
  const bill = p.dark ? mix(p.ink, p.pale, 0.7) : mix(p.ink, p.pale, 0.08);
  const eye = mix(p.ink, '#0b1418', 0.5);

  const next = random(subSeed(seed, 1));
  const flecks = [0, 1, 2].map(i => ({
    x: n(70 + i * 9 + between(next, -3, 3)),
    y: n(180 - i * 31 + between(next, -4, 4)),
    l: n(between(next, 52, 68)),
  }));

  return (
    <SceneFrame
      {...props}
      name="kingfisher"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('wing')}
          stops={[
            [0, mix(feather, p.pale, 0.15)],
            [1, feather],
          ]}
        />
      </defs>

      {/* The tap. */}
      <path
        className="kingfisher-drop"
        opacity={0}
        d={`M${SPOUT} 436Q${SPOUT + 16} 458 ${SPOUT} 470Q${SPOUT - 16} 458 ${SPOUT} 436Z`}
        fill={feather}
      />
      <path
        d={`M12 ${PIPE}H224Q${SPOUT} ${PIPE} ${SPOUT} 400V424`}
        fill="none"
        stroke={copper.mid}
        strokeWidth={THICK}
      />
      <path
        d={`M44 ${PIPE - 22}H226Q302 ${PIPE - 18} 312 376`}
        fill="none"
        stroke={copper.lit}
        strokeWidth={15}
        strokeLinecap="round"
      />
      <rect
        x={SPOUT - 64}
        y={414}
        width={128}
        height={38}
        rx={11}
        fill={copper.dark}
      />
      <rect
        x={0}
        y={PIPE - 56}
        width={34}
        height={112}
        rx={9}
        fill={copper.dark}
      />

      {/* The bird. */}
      <g className="kingfisher-bird">
        <path
          d="M144 214V252l14 6M176 214V252l14 6"
          fill="none"
          stroke={shade(breast, -0.35)}
          strokeWidth={11}
          strokeLinecap="round"
        />
        <path d="M80 184L32 264L72 248L96 208Z" fill={deep} />
        <path
          d="M64 160Q72 56 168 48Q232 48 240 104Q248 184 168 216Q96 232 64 160Z"
          fill={breast}
        />
        <path
          d="M56 184Q64 80 144 72Q176 120 144 184Q104 224 56 184Z"
          fill={ids.url('wing')}
        />
        <g
          stroke={mix(feather, p.pale, 0.72)}
          strokeWidth={6}
          strokeLinecap="round"
        >
          {flecks.map((f, i) => (
            <path
              key={i}
              d={`M${f.x} ${f.y}l${n(f.l * 0.8)} ${n(-f.l * 0.6)}`}
            />
          ))}
        </g>
        <g className="kingfisher-head">
          <path d="M242 42L356 68L242 82Z" fill={bill} />
          <circle cx={200} cy={58} r={52} fill={feather} />
          <path d="M152 36Q200 -12 248 36Q208 18 152 36Z" fill={deep} />
          <path d="M184 76Q216 106 250 80Q224 62 184 76Z" fill={breast} />
          <path d="M160 82Q176 110 200 106Q184 86 176 70Z" fill={p.pale} />
          <circle cx={222} cy={46} r={11} fill={eye} />
          <circle cx={226} cy={42} r={3.6} fill={p.pale} />
        </g>
      </g>
    </SceneFrame>
  );
}
