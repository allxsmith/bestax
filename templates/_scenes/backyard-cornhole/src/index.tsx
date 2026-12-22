/**
 * Backyard cornhole: a league night's lawn before anyone has thrown. Two
 * boards face each other on the grass under a sagging string of lights, a
 * bag hangs at the top of its arc to the near board's hole, more bags lie where they landed, and a fence and a house with its windows
 * lit close the yard, with fireflies about. It shows no people.
 *
 * The near board is the scene's hero. At rest the lights glow, the bag
 * hovers and the fireflies wander. Its trick, in a SceneButton, sinks the
 * bag: it drops through the hole and a small burst comes up after it.
 *
 * Its default palette is `dusk`. The grass starts from a green of its own,
 * nudged toward the palette. The seed hangs the lights, lands the spare bags
 * and scatters the fireflies and the stars.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  polar,
  random,
  rim,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 800;
const H = 640;

/** Where the lawn begins. */
const LAWN = 372;

/** The grass's own green, which every palette's lawn starts from. */
const GRASS = '#5fae6b';

/** The near board's face, low end first, and its hole. */
const NEAR = { x0: 404, x1: 690, y0: 572, top0: 462, top1: 632, y1: 416 };
const HOLE = { x: 547, y: 448, rx: 30, ry: 12 };

/** Where the bag hangs at the top of its arc. */
const BAG = { x: 470, y: 300 };

/** The string of lights: its two ends, and how far it sags. */
const STRING = { x0: 60, y0: 120, x1: 744, y1: 96, sag: 96 };

const MOTION = [
  '.bxs-backyard-cornhole .backyard-cornhole-bag,.bxs-backyard-cornhole .backyard-cornhole-burst',
  '{transform-box:fill-box;transform-origin:center}',
  '[data-trick] .bxs-backyard-cornhole .backyard-cornhole-bag',
  '{animation:backyard-cornhole-sink 1.4s cubic-bezier(.5,0,.8,.6)}',
  '[data-trick] .bxs-backyard-cornhole .backyard-cornhole-burst',
  '{animation:backyard-cornhole-burst 1.4s ease-out}',
  '[data-trick] .bxs-backyard-cornhole .backyard-cornhole-trail{animation:backyard-cornhole-hide 1.4s linear}',
  '@keyframes backyard-cornhole-sink{0%{transform:translate(0,0) rotate(0) scale(1)}',
  '38%{transform:translate(77px,140px) rotate(150deg) scale(.6);opacity:1}',
  '46%,88%{transform:translate(77px,152px) rotate(170deg) scale(.3);opacity:0}',
  '88.01%{transform:translate(0,0) rotate(0) scale(1);opacity:0}',
  '100%{transform:translate(0,0) rotate(0) scale(1);opacity:1}}',
  '@keyframes backyard-cornhole-burst{0%,36%{opacity:0;transform:scale(.3)}48%{opacity:1}',
  '80%,100%{opacity:0;transform:scale(1.25)}}',
  '@keyframes backyard-cornhole-hide{0%,100%{opacity:1}20%,85%{opacity:0}}',
].join('');

/** A bean bag at the origin, `size` across, in `color`. */
function Bag({ size, color, p }: { size: number; color: string; p: Palette }) {
  const h = size / 2;
  return (
    <g>
      <path
        d={
          `M${-h} ${n(-h * 0.8)}Q0 ${n(-h * 1.08)} ${h} ${n(-h * 0.8)}Q${n(h * 1.14)} 0 ${h} ${n(h * 0.8)}` +
          `Q0 ${n(h * 1.08)} ${-h} ${n(h * 0.8)}Q${n(-h * 1.14)} 0 ${-h} ${n(-h * 0.8)}Z`
        }
        fill={color}
        {...rim(p.pale, 1.5, 0.45)}
      />
      <path
        d={`M${n(-h * 0.7)} ${n(-h * 0.52)}Q0 ${n(-h * 0.72)} ${n(h * 0.7)} ${n(-h * 0.52)}`}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.4}
        strokeWidth={2}
        strokeDasharray="4 4"
      />
    </g>
  );
}

/** A board seen from its low end: a face that narrows away, a hole near the top, and its front edge. */
function Board({
  x0,
  x1,
  y0,
  top0,
  top1,
  y1,
  hole,
  p,
  wood,
  hero,
}: {
  x0: number;
  x1: number;
  y0: number;
  top0: number;
  top1: number;
  y1: number;
  hole: { x: number; y: number; rx: number; ry: number };
  p: Palette;
  wood: string;
  hero: boolean;
}) {
  const edge = Math.round((x1 - x0) * 0.045);
  /** The point `t` of the way across and `u` of the way up the face. */
  const at = (t: number, u: number) => {
    const left = x0 + (top0 - x0) * u;
    const right = x1 + (top1 - x1) * u;
    return `${n(left + (right - left) * t)} ${n(y0 + (y1 - y0) * u)}`;
  };
  return (
    <g>
      <ellipse
        cx={n((x0 + x1) / 2)}
        cy={y0 + edge}
        rx={n((x1 - x0) * 0.6)}
        ry={n((x1 - x0) * 0.06)}
        fill={p.ink}
        opacity={0.3}
      />
      <path
        d={`M${top0 + edge} ${y1 + 4}V${n(y1 + (y0 - y1) * 0.42)}M${top1 - edge} ${y1 + 4}V${n(y1 + (y0 - y1) * 0.42)}`}
        stroke={shade(wood, -0.5)}
        strokeWidth={edge}
        strokeLinecap="round"
      />
      <path
        d={`M${x0} ${y0}H${x1}V${y0 + edge}H${x0}Z`}
        fill={shade(wood, -0.35)}
      />
      <path
        d={`M${at(0, 0)}L${at(1, 0)}L${at(1, 1)}L${at(0, 1)}Z`}
        fill={wood}
        {...(hero ? rim(p.glow, 2.5, 0.75) : rim(p.pale, 1, 0.3))}
      />
      <path
        d={`M${at(0.07, 0.04)}L${at(0.2, 0.04)}L${at(0.2, 0.96)}L${at(0.07, 0.96)}Z`}
        fill={p.body[0]}
        opacity={0.85}
      />
      <path
        d={`M${at(0.8, 0.04)}L${at(0.93, 0.04)}L${at(0.93, 0.96)}L${at(0.8, 0.96)}Z`}
        fill={p.body[0]}
        opacity={0.85}
      />
      <path
        d={`M${at(0.24, 0.04)}L${at(0.28, 0.04)}L${at(0.28, 0.96)}L${at(0.24, 0.96)}Z`}
        fill={p.glow}
        opacity={0.7}
      />
      <path
        d={`M${at(0.72, 0.04)}L${at(0.76, 0.04)}L${at(0.76, 0.96)}L${at(0.72, 0.96)}Z`}
        fill={p.glow}
        opacity={0.7}
      />
      <ellipse cx={hole.x} cy={hole.y} rx={hole.rx} ry={hole.ry} fill={p.ink} />
      <path
        d={`M${hole.x - hole.rx} ${hole.y}A${hole.rx} ${hole.ry} 0 0 0 ${hole.x + hole.rx} ${hole.y}`}
        fill="none"
        stroke={shade(wood, -0.4)}
        strokeWidth={n(hole.ry * 0.3)}
      />
    </g>
  );
}

export function BackyardCornhole(props: SceneProps) {
  const p = paletteFor(props, 'dusk');
  const ids = useSceneIds('backyard-cornhole', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    "Two cornhole boards on a lawn under a sagging string of lights, a bag in the air headed for the near board's hole, by a fence and a house, with fireflies about.";

  const grass = p.dark
    ? mix(mix(GRASS, p.field[2], 0.25), p.ink, 0.45)
    : mix(GRASS, p.glow, 0.1);
  const wood = p.dark
    ? mix(mix(p.pale, p.warm, 0.5), p.field[2], 0.22)
    : mix(p.pale, p.warm, 0.4);
  const fence = p.dark
    ? mix(p.field[1], p.ink, 0.45)
    : mix(p.body[1], p.pale, 0.45);
  const house = p.dark
    ? mix(p.field[2], p.ink, 0.35)
    : mix(p.body[0], p.pale, 0.5);
  const cord = p.dark ? mix(p.ink, p.pale, 0.25) : mix(p.ink, p.pale, 0.3);

  // The string: a curve from end to end, and a bulb every so often along it.
  const lampNext = random(subSeed(seed, 1));
  const midX = (STRING.x0 + STRING.x1) / 2;
  const midY = (STRING.y0 + STRING.y1) / 2 + STRING.sag * 2;
  const bulbs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => {
    const t = i / 12;
    const u = 1 - t;
    return {
      x: n(u * u * STRING.x0 + 2 * u * t * midX + t * t * STRING.x1),
      y: n(u * u * STRING.y0 + 2 * u * t * midY + t * t * STRING.y1),
      delay: n(between(lampNext, 0, 4)),
      warm: lampNext() > 0.3,
    };
  });

  const bagNext = random(subSeed(seed, 2));
  const spare = [
    { x: 196, y: 420, s: 20, color: p.body[0] },
    { x: 322, y: 430, s: 20, color: p.glow },
    { x: 610, y: 520, s: 44, color: p.body[0] },
    { x: 732, y: 588, s: 46, color: p.body[0] },
  ].map(b => ({
    ...b,
    x: n(b.x + between(bagNext, -10, 10)),
    turn: n(between(bagNext, -30, 30)),
  }));

  const flies = scatter(
    subSeed(seed, 3),
    18,
    { x: 20, y: 250, width: 760, height: 340 },
    {
      r: [2, 4],
      spacing: 56,
      avoid: (x, y) => x > 380 && x < 700 && y > 260,
    }
  );

  return (
    <SceneFrame
      {...props}
      name="backyard-cornhole"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('lawn')}
          stops={[
            [0, shade(grass, p.dark ? 0.1 : 0.14)],
            [1, shade(grass, -0.22)],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          stops={[
            [0, p.warm, p.dark ? 0.26 : 0.3],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('burst')}
          stops={[
            [0, p.pale, 0.9],
            [0.4, p.warm, 0.5],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} strength={1.6} />
      </defs>

      {p.dark ? (
        <Stars
          seed={subSeed(seed, 4)}
          count={50}
          box={{ x: 0, y: 0, width: W, height: 250 }}
          palette={p}
          options={{ r: [0.7, 2], spacing: 18 }}
        />
      ) : null}

      {/* The house, the hedge and the fence that close the yard. */}
      <path d="M70 372V262L160 206L250 262V372Z" fill={house} />
      <path
        d="M54 268L160 198L266 268"
        fill="none"
        stroke={shade(house, -0.3)}
        strokeWidth={10}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {[
        [98, 264],
        [184, 264],
      ].map(([x, y], i) => (
        <g key={x}>
          <rect
            x={x}
            y={y}
            width={38}
            height={32}
            rx={3}
            fill={p.warm}
            opacity={p.dark ? 0.95 : 0.7}
            className="bxs-twinkle"
            style={{ animationDuration: '8s', animationDelay: `${i * -3}s` }}
          />
          <path
            d={`M${x + 19} ${y}V${y + 32}M${x} ${y + 16}H${x + 38}`}
            stroke={house}
            strokeWidth={3}
          />
        </g>
      ))}
      <path
        d="M300 372C310 300 360 282 400 312C420 270 480 268 500 312C540 282 600 296 610 340C650 322 700 340 720 372Z"
        fill={mix(grass, p.ink, p.dark ? 0.45 : 0.25)}
      />
      {Array.from({ length: 27 }, (_, i) => (
        <path
          key={i}
          d={`M${i * 30} ${LAWN + 6}V${LAWN - 58}L${i * 30 + 12} ${LAWN - 68}L${i * 30 + 24} ${LAWN - 58}V${LAWN + 6}Z`}
          fill={i % 2 ? fence : shade(fence, p.dark ? 0.06 : -0.05)}
        />
      ))}
      <rect
        y={LAWN - 40}
        width={W}
        height={6}
        fill={shade(fence, -0.25)}
        opacity={0.6}
      />

      {/* The lawn, and the lights' glow on it. */}
      <rect y={LAWN} width={W} height={H - LAWN} fill={ids.url('lawn')} />
      <ellipse cx={400} cy={500} rx={420} ry={130} fill={ids.url('pool')} />
      <path
        d="M0 470H800M0 540H800"
        stroke={p.pale}
        strokeOpacity={0.05}
        strokeWidth={26}
      />

      {/* The poles and the string of lights. */}
      <rect
        x={STRING.x0 - 5}
        y={STRING.y0 - 8}
        width={10}
        height={LAWN - STRING.y0 + 20}
        rx={4}
        fill={shade(fence, -0.3)}
      />
      <rect
        x={STRING.x1 - 5}
        y={STRING.y1 - 8}
        width={10}
        height={LAWN - STRING.y1 + 30}
        rx={4}
        fill={shade(fence, -0.3)}
      />
      <path
        d={`M${STRING.x0} ${STRING.y0}Q${midX} ${midY} ${STRING.x1} ${STRING.y1}`}
        fill="none"
        stroke={cord}
        strokeWidth={2.5}
      />
      {bulbs.map((b, i) => (
        <g key={i}>
          <rect
            x={n(b.x - 3)}
            y={b.y}
            width={6}
            height={7}
            rx={1.5}
            fill={cord}
          />
        </g>
      ))}
      <g filter={ids.url('glow')}>
        {bulbs.map((b, i) => (
          <circle
            key={i}
            cx={b.x}
            cy={n(b.y + 14)}
            r={8}
            fill={b.warm ? p.warm : mix(p.warm, p.glow, 0.6)}
            className="bxs-twinkle"
            style={{ animationDelay: `${b.delay}s`, animationDuration: '5s' }}
          />
        ))}
      </g>

      {/* The far board, and the bags that landed by it. */}
      <Board
        x0={216}
        x1={316}
        y0={424}
        top0={236}
        top1={296}
        y1={368}
        hole={{ x: 266, y: 380, rx: 10, ry: 4 }}
        p={p}
        wood={shade(wood, -0.08)}
        hero={false}
      />
      {spare.slice(0, 2).map((b, i) => (
        <g
          key={i}
          transform={`translate(${b.x} ${b.y}) rotate(${b.turn}) scale(1 0.6)`}
        >
          <Bag size={b.s} color={b.color} p={p} />
        </g>
      ))}

      {/* Fireflies. */}
      <g filter={ids.url('glow')}>
        {flies.map((s, i) => (
          <circle
            key={i}
            className={i % 3 === 0 ? 'bxs-bob' : 'bxs-twinkle'}
            style={{ animationDelay: `${n(-s.delay)}s` }}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={s.tint > 0.35 ? p.warm : p.glow}
          />
        ))}
      </g>

      {/* The near board, with a bag on it and one in the grass. */}
      <Board {...NEAR} hole={HOLE} p={p} wood={wood} hero />
      {spare.slice(2).map((b, i) => (
        <g
          key={i}
          transform={`translate(${b.x} ${b.y}) rotate(${b.turn}) scale(1 0.62)`}
        >
          <Bag size={b.s} color={b.color} p={p} />
        </g>
      ))}

      {/* The burst the trick sends up, hidden until then. */}
      <g className="backyard-cornhole-burst" opacity={0}>
        <ellipse
          cx={HOLE.x}
          cy={HOLE.y - 8}
          rx={70}
          ry={44}
          fill={ids.url('burst')}
        />
        {[200, 235, 270, 305, 340].map((a, i) => {
          const [x, y] = polar(HOLE.x, HOLE.y - 6, 46 + (i % 2) * 14, a);
          return (
            <Sparkle
              key={a}
              x={n(x)}
              y={n(y)}
              size={i % 2 ? 7 : 10}
              color={i % 2 ? p.pale : p.warm}
            />
          );
        })}
      </g>

      {/* The bag's arc, and the bag at the top of it. */}
      <path
        className="backyard-cornhole-trail"
        d={`M250 640Q${BAG.x - 70} ${BAG.y - 60} ${BAG.x - 26} ${BAG.y + 4}`}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.5}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="2 12"
      />
      <path
        className="backyard-cornhole-trail"
        d={`M${BAG.x + 30} ${BAG.y + 14}Q${BAG.x + 74} ${BAG.y + 60} ${HOLE.x - 4} ${HOLE.y - 26}`}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.28}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="2 12"
      />
      <g transform={`translate(${BAG.x} ${BAG.y})`}>
        <g className="backyard-cornhole-bag">
          <g className="bxs-bob">
            <g transform="rotate(-24)">
              <Bag size={56} color={p.glow} p={p} />
            </g>
          </g>
        </g>
      </g>
    </SceneFrame>
  );
}
