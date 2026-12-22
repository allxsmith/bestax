/**
 * Weathervane: a vane on the crest of a hill, for a page about which way
 * things are heading. Its arrow has swung into the wind before a full moon,
 * a few small houses sit on the ridge behind, and wind lines and sparks blow
 * past. The vane is the scene's hero: its arrow rocks as the gusts take it.
 *
 * The vane stands in the middle of the frame with the moon behind it, so a
 * box of another shape at `fit="cover"`, a tall sign-in panel or a low band
 * on a phone, keeps the arrow and the moon and trims the sky or the hills.
 * A light palette makes the moon a sun. The seed draws the wind, lights the
 * houses' windows and scatters the stars and the sparks.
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
  random,
  rim,
  scatter,
  shade,
  smooth,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 800;
const H = 600;

/** The pole's foot on the crest, and the heights of what it carries. */
const POLE = { x: 400, foot: 468, top: 196 };
const ARROW = 236;
const ARMS = 338;

/** The moon behind the vane. */
const MOON = { x: 400, y: 250, r: 118 };

const MOTION = [
  '.bxs-weathervane .weathervane-arrow{animation:weathervane-rock 6s ease-in-out infinite;',
  'transform-box:view-box;transform-origin:400px 236px}',
  '@keyframes weathervane-rock{0%,100%{transform:rotate(-3deg)}35%{transform:rotate(4deg)}',
  '60%{transform:rotate(-1deg)}80%{transform:rotate(2.5deg)}}',
  '.bxs-weathervane .weathervane-wind{animation:weathervane-wind 5s linear infinite}',
  '@keyframes weathervane-wind{to{stroke-dashoffset:-520}}',
].join('');

export function Weathervane(props: SceneProps) {
  const p = paletteFor(props, 'night');
  const ids = useSceneIds('weathervane', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'A weathervane on the crest of a hill, its arrow swung into the wind, with a few small houses on the ridge behind it and wind lines and sparks blowing past.';

  const far = p.dark
    ? mix(p.field[2], p.body[2], 0.5)
    : mix(p.body[0], p.pale, 0.55);
  const near = p.dark
    ? mix(p.field[0], p.ink, 0.4)
    : mix(p.body[1], p.pale, 0.2);
  const metal = p.dark ? p.warm : shade(p.warm, -0.12);
  const iron = p.dark ? mix(p.warm, p.ink, 0.45) : mix(p.body[2], p.ink, 0.3);
  const moon = p.dark ? p.pale : mix(p.warm, p.pale, 0.55);
  const wind = p.dark ? p.pale : p.body[1];

  // The wind: long lines that dip and rise across the frame, every other one
  // curling at its end. They are laid out left to right and drawn mirrored, so
  // they blow toward the left and the arrow, which points right, meets them.
  const windNext = random(subSeed(seed, 1));
  const gusts = [116, 204, 300, 388].map((y, i) => {
    const start = between(windNext, -40, 60) + (i % 2) * 120;
    const length = between(windNext, 420, 560);
    const points: Point[] = [0, 1, 2, 3, 4].map(k => [
      start + (length * k) / 4,
      y + (k % 2 ? -1 : 1) * between(windNext, 8, 22),
    ]);
    const [ex, ey] = points[4];
    const curl =
      i % 2 === 0
        ? `C${n(ex + 44)} ${n(ey + 4)} ${n(ex + 52)} ${n(ey - 40)} ${n(ex + 22)} ${n(ey - 36)}` +
          `C${n(ex + 2)} ${n(ey - 33)} ${n(ex + 4)} ${n(ey - 12)} ${n(ex + 20)} ${n(ey - 14)}`
        : '';
    return {
      d: smooth(points, { tension: 0.9 }) + curl,
      delay: n(-between(windNext, 0, 5)),
    };
  });

  // Small houses along the far ridge, a window lit in most of them.
  const houseNext = random(subSeed(seed, 2));
  const houses = [92, 168, 236, 598, 676].map(x => ({
    x: n(x + between(houseNext, -12, 12)),
    w: Math.round(between(houseNext, 26, 38)),
    h: Math.round(between(houseNext, 18, 28)),
    lit: houseNext() > 0.25,
  }));
  /** How high the far ridge stands at `x`, the curve the houses sit on. */
  const ridge = (x: number) =>
    452 - 26 * (1 - ((x - 400) / 400) * ((x - 400) / 400));

  const sparks = scatter(
    subSeed(seed, 3),
    12,
    { x: 40, y: 90, width: 720, height: 330 },
    {
      r: [3, 6],
      spacing: 80,
      avoid: (x, y) =>
        (x - MOON.x) * (x - MOON.x) + (y - MOON.y) * (y - MOON.y) < 150 * 150,
    }
  );
  const onMoon = (x: number, y: number) =>
    (x - MOON.x) * (x - MOON.x) + (y - MOON.y) * (y - MOON.y) <
    (MOON.r + 14) * (MOON.r + 14);

  return (
    <SceneFrame
      {...props}
      name="weathervane"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, moon, p.dark ? 0.4 : 0.6],
            [0.55, moon, 0.12],
            [1, moon, 0],
          ]}
        />
        <Radial
          id={ids.id('moon')}
          cx={0.4}
          cy={0.35}
          r={0.75}
          stops={[
            [0, moon],
            [1, mix(moon, p.dark ? p.body[0] : p.warm, 0.35)],
          ]}
        />
        <Linear
          id={ids.id('metal')}
          stops={[
            [0, shade(metal, 0.3)],
            [1, shade(metal, -0.2)],
          ]}
        />
        <Linear
          id={ids.id('near')}
          stops={[
            [0, mix(near, p.glow, p.dark ? 0.12 : 0.1)],
            [1, near],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} strength={1.4} />
      </defs>

      {p.dark ? (
        <Stars
          seed={subSeed(seed, 4)}
          count={70}
          box={{ x: 0, y: 0, width: W, height: 420 }}
          palette={p}
          options={{ r: [0.7, 2.2], spacing: 16, avoid: onMoon }}
        />
      ) : null}

      {/* The moon. */}
      <circle
        cx={MOON.x}
        cy={MOON.y}
        r={250}
        fill={ids.url('halo')}
        className="bxs-pulse"
      />
      <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill={ids.url('moon')} />
      <g opacity={p.dark ? 0.12 : 0.1} fill={p.dark ? p.body[1] : p.warm}>
        <circle cx={352} cy={214} r={22} />
        <circle cx={452} cy={296} r={30} />
        <circle cx={438} cy={190} r={12} />
        <circle cx={344} cy={300} r={10} />
      </g>

      {/* The wind. */}
      <g transform={`translate(${W} 0) scale(-1 1)`}>
        {gusts.map((g, i) => (
          <path
            key={i}
            className="weathervane-wind"
            style={{ animationDelay: `${g.delay}s` }}
            d={g.d}
            fill="none"
            stroke={wind}
            strokeOpacity={p.dark ? 0.5 : 0.45}
            strokeWidth={i % 2 ? 3 : 4}
            strokeLinecap="round"
            strokeDasharray="200 60"
          />
        ))}
      </g>
      {sparks.map((s, i) => (
        <g
          key={i}
          className="bxs-drift"
          style={{ animationDelay: `${n(-s.delay * 3)}s` }}
        >
          <Sparkle
            x={s.x}
            y={s.y}
            size={s.r}
            color={s.tint > 0.5 ? p.warm : p.glow}
          />
        </g>
      ))}

      {/* The far ridge, and its houses. */}
      <path
        d="M0 470C140 420 260 424 400 426S680 416 800 470V600H0Z"
        fill={far}
      />
      {houses.map((h, i) => {
        const base = n(ridge(h.x) + 8);
        return (
          <g key={i}>
            <rect
              x={h.x}
              y={base - h.h}
              width={h.w}
              height={h.h + 6}
              fill={mix(far, p.ink, p.dark ? 0.45 : 0.3)}
            />
            <path
              d={`M${n(h.x - 5)} ${base - h.h}L${n(h.x + h.w / 2)} ${base - h.h - 16}L${n(h.x + h.w + 5)} ${base - h.h}Z`}
              fill={mix(far, p.ink, p.dark ? 0.6 : 0.45)}
            />
            {h.lit ? (
              <rect
                x={n(h.x + h.w / 2 - 4)}
                y={base - h.h + 6}
                width={8}
                height={9}
                rx={1}
                fill={p.warm}
                className="bxs-twinkle"
                style={{
                  animationDelay: `${i * 0.9}s`,
                  animationDuration: '7s',
                }}
              />
            ) : null}
          </g>
        );
      })}

      {/* The crest. */}
      <path
        d="M0 560C150 520 270 474 400 468S660 520 800 548V600H0Z"
        fill={ids.url('near')}
      />
      <path
        d="M0 560C150 520 270 474 400 468S660 520 800 548"
        fill="none"
        stroke={p.glow}
        strokeOpacity={p.dark ? 0.35 : 0.25}
        strokeWidth={2}
      />

      {/* The vane. */}
      <path
        d={`M${POLE.x - 26} ${POLE.foot + 6}H${POLE.x + 26}L${POLE.x + 14} ${POLE.foot - 16}H${POLE.x - 14}Z`}
        fill={iron}
      />
      <rect
        x={POLE.x - 4}
        y={POLE.top}
        width={8}
        height={POLE.foot - POLE.top - 10}
        rx={4}
        fill={iron}
      />
      <path
        d={`M${POLE.x - 62} ${ARMS}H${POLE.x + 62}M${POLE.x - 30} ${ARMS + 14}L${POLE.x + 30} ${ARMS - 14}`}
        stroke={iron}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {[
        [POLE.x - 66, ARMS],
        [POLE.x + 66, ARMS],
        [POLE.x - 33, ARMS + 15],
        [POLE.x + 33, ARMS - 15],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i < 2 ? 8 : 6}
          fill={ids.url('metal')}
        />
      ))}
      <circle
        cx={POLE.x}
        cy={ARMS - 44}
        r={15}
        fill={ids.url('metal')}
        {...rim(p.pale, 1.5, 0.5)}
      />
      <g className="weathervane-arrow">
        <g filter={ids.url('glow')}>
          <path
            d={`M${POLE.x - 118} ${ARROW - 5}H${POLE.x + 96}V${ARROW - 22}L${POLE.x + 150} ${ARROW}L${POLE.x + 96} ${ARROW + 22}V${ARROW + 5}H${POLE.x - 118}Z`}
            fill={ids.url('metal')}
            {...rim(p.pale, 1.5, 0.5)}
          />
          <path
            d={`M${POLE.x - 82} ${ARROW}L${POLE.x - 112} ${ARROW - 36}H${POLE.x - 152}L${POLE.x - 128} ${ARROW}L${POLE.x - 152} ${ARROW + 36}H${POLE.x - 112}Z`}
            fill={ids.url('metal')}
            {...rim(p.pale, 1.5, 0.5)}
          />
        </g>
        <path
          d={`M${POLE.x - 104} ${ARROW - 18}H${POLE.x - 136}M${POLE.x - 104} ${ARROW + 18}H${POLE.x - 136}`}
          stroke={iron}
          strokeOpacity={0.5}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
      <circle cx={POLE.x} cy={ARROW} r={9} fill={iron} />
      <circle
        cx={POLE.x}
        cy={POLE.top - 4}
        r={10}
        fill={ids.url('metal')}
        {...rim(p.pale, 1.5, 0.5)}
      />
    </SceneFrame>
  );
}
