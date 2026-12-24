/**
 * Moon record: a record turning under a crescent moon while a moth circles
 * it, for a band's cover on a link page. The record fills the lower middle,
 * a tonearm resting on it, with the moon above it to the right and the moth
 * above it to the left, trailing dust round the record's edge. Moonflowers
 * open in the lower corners. It is square and holds a few large shapes, so
 * it reads at the size of a thumbnail, where its grooves and dust drop away.
 * The label turns, the moth beats its wings and the dust twinkles. Its trick,
 * in a SceneButton, spins the record up and throws dust off its edge. The
 * seed scatters the stars and the dust and turns the flowers.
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
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const S = 800;

/** The record: its centre and its edge. */
const DISC = { x: 392, y: 492, r: 252 };
const MOON = { x: 604, y: 164, r: 112 };
const MOTH = { x: 186, y: 190 };

const MOTION = [
  '.bxs-moon-record .moon-record-turn{transform-box:fill-box;transform-origin:center;',
  'animation:moon-record-turn 9s linear infinite}',
  '@keyframes moon-record-turn{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}',
  '.bxs-moon-record .moon-record-beat{transform-origin:0 0;',
  'animation:moon-record-beat 1.8s ease-in-out infinite}',
  '@keyframes moon-record-beat{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.7)}}',
  `.bxs-moon-record .moon-record-spin,.bxs-moon-record .moon-record-burst{transform-box:view-box;transform-origin:${DISC.x}px ${DISC.y}px}`,
  '[data-trick] .bxs-moon-record .moon-record-spin{animation:moon-record-spin 1.4s cubic-bezier(.3,0,.2,1)}',
  '@keyframes moon-record-spin{0%{transform:rotate(0deg)}100%{transform:rotate(1080deg)}}',
  '[data-trick] .bxs-moon-record .moon-record-burst{animation:moon-record-burst 1.4s ease-out}',
  '@keyframes moon-record-burst{0%{opacity:0;transform:rotate(-30deg) scale(.86)}35%{opacity:1}100%{opacity:0;transform:rotate(24deg) scale(1.06)}}',
].join('');

/** One side of the moth, its body along x = 0 and its head up. */
const FOREWING =
  'M0 -14C16 -58 68 -96 132 -92C140 -90 140 -82 134 -74C124 -44 98 -10 62 6C38 16 14 10 0 2Z';
const HINDWING =
  'M0 0C24 4 58 6 74 24C80 46 58 62 52 80C46 104 60 124 52 146C48 156 38 154 34 144C26 118 26 98 18 78C8 56 2 30 0 12Z';

/** A wedge of light on the vinyl, `spread` degrees either side of `at`. */
const wedge = (at: number, spread: number, inner: number, outer: number) => {
  const [ax, ay] = polar(DISC.x, DISC.y, outer, at - spread);
  const [bx, by] = polar(DISC.x, DISC.y, outer, at + spread);
  const [cx, cy] = polar(DISC.x, DISC.y, inner, at + spread);
  const [dx, dy] = polar(DISC.x, DISC.y, inner, at - spread);
  return (
    `M${n(ax)} ${n(ay)}A${outer} ${outer} 0 0 1 ${n(bx)} ${n(by)}` +
    `L${n(cx)} ${n(cy)}A${inner} ${inner} 0 0 0 ${n(dx)} ${n(dy)}Z`
  );
};

/** An arc of the record's edge, from one angle to another, clockwise. */
const arc = (r: number, from: number, to: number) => {
  const [ax, ay] = polar(DISC.x, DISC.y, r, from);
  const [bx, by] = polar(DISC.x, DISC.y, r, to);
  return `M${n(ax)} ${n(ay)}A${r} ${r} 0 0 1 ${n(bx)} ${n(by)}`;
};

/** A crescent round (0, 0) of radius `r`, its horns to the upper left. */
const crescent = (r: number) => {
  const [ax, ay] = polar(0, 0, r, 145);
  const [bx, by] = polar(0, 0, r, -55);
  return (
    `M${n(ax)} ${n(ay)}A${r} ${r} 0 1 0 ${n(bx)} ${n(by)}` +
    `A${n(r * 1.02)} ${n(r * 1.02)} 0 0 1 ${n(ax)} ${n(ay)}Z`
  );
};

/** The moonflowers in the corners: where each opens and how big. */
const FLOWERS = [
  { x: 74, y: 706, r: 66 },
  { x: 176, y: 770, r: 46 },
  { x: 22, y: 596, r: 38 },
  { x: 730, y: 716, r: 58 },
  { x: 640, y: 780, r: 40 },
];

const LEAVES = [
  { x: 128, y: 742, a: -58, l: 104 },
  { x: 96, y: 770, a: -8, l: 120 },
  { x: 30, y: 690, a: -96, l: 96 },
  { x: 36, y: 770, a: -40, l: 150 },
  { x: 690, y: 756, a: -128, l: 104 },
  { x: 770, y: 760, a: -88, l: 150 },
  { x: 712, y: 780, a: -168, l: 110 },
  { x: 786, y: 690, a: -112, l: 90 },
];

/** A heart-shaped leaf from (0, 0) out along x, as a moonflower's is. */
const leaf = (l: number) =>
  `M0 0C${n(l * 0.02)} ${n(-l * 0.34)} ${n(l * 0.5)} ${n(-l * 0.4)} ${n(l)} 0` +
  `C${n(l * 0.5)} ${n(l * 0.4)} ${n(l * 0.02)} ${n(l * 0.34)} 0 0Z`;

/** A round flower of five lobes, `r` from its heart to a lobe's tip. */
const bloom = (r: number) => {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const [ax, ay] = polar(0, 0, r * 0.84, i * 72 - 36);
    const [bx, by] = polar(0, 0, r * 0.84, i * 72 + 36);
    const [cx, cy] = polar(0, 0, r * 1.16, i * 72 - 14);
    const [dx, dy] = polar(0, 0, r * 1.16, i * 72 + 14);
    d +=
      (i ? '' : `M${n(ax)} ${n(ay)}`) +
      `C${n(cx)} ${n(cy)} ${n(dx)} ${n(dy)} ${n(bx)} ${n(by)}`;
  }
  return `${d}Z`;
};

export function MoonRecord(props: SceneProps) {
  const {
    seed = 1,
    label = 'A record turning under a crescent moon, a tonearm resting on it, with a long-tailed moth circling it over moonflowers.',
  } = props;
  const ids = useSceneIds('moon-record', props.idPrefix);
  const p = paletteFor(props, 'night');
  // Pale marks vanish on a light field, so there they take a deeper color.
  const sky = p.dark ? p : { ...p, pale: p.body[0], warm: p.body[1] };
  const moon = p.dark ? mix(p.pale, p.warm, 0.35) : p.warm;
  const vinyl = mix(p.ink, '#000000', 0.35);
  const wing = mix(p.glow, p.pale, p.dark ? 0.35 : 0.2);
  const metal = p.dark
    ? mix(p.pale, p.body[0], 0.18)
    : mix(p.body[1], p.pale, 0.25);
  const green = p.dark
    ? mix(p.field[2], p.glow, 0.3)
    : mix(p.body[1], p.glow, 0.45);
  const petal = p.dark ? mix(p.pale, p.body[0], 0.12) : p.pale;

  const clearOf = (x: number, y: number) => {
    const inside = (c: { x: number; y: number }, r: number) =>
      (x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) < r * r;
    return (
      inside(DISC, 272) ||
      inside(MOON, 140) ||
      inside(MOTH, 150) ||
      (x > 660 && y > 250)
    );
  };

  // The dust the moth sheds: a trail from its tails round the record's left
  // side and under it, thinning as it goes.
  const shed = random(subSeed(seed, 2));
  const dust = Array.from({ length: 44 }, (_, i) => {
    const along = i / 43;
    const [x, y] = polar(
      DISC.x,
      DISC.y,
      between(shed, 272, 306) + along * 10,
      212 - along * 128
    );
    return {
      x: n(x),
      y: n(y),
      r: n(between(shed, 1.4, 4.2) * (1.1 - along * 0.6)),
      gold: shed() > 0.6,
      delay: n(shed() * 3.6),
      opacity: n(0.95 - along * 0.6),
    };
  });

  const turns = random(subSeed(seed, 3));

  return (
    <SceneFrame
      {...props}
      name="moon-record"
      width={S}
      height={S}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={S} height={S} />
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, moon, 0.42],
            [0.45, moon, 0.16],
            [1, moon, 0],
          ]}
        />
        <Radial
          id={ids.id('aura')}
          stops={[
            [0.62, p.glow, p.dark ? 0.5 : 0.4],
            [0.8, p.glow, 0.16],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('moon')}
          from={[1, 1]}
          to={[0.2, 0]}
          stops={[
            [0, p.dark ? p.pale : shade(p.warm, 0.35)],
            [1, moon],
          ]}
        />
        <Radial
          id={ids.id('vinyl')}
          stops={[
            [0, mix(vinyl, p.body[2], 0.55)],
            [0.72, mix(vinyl, p.body[2], 0.22)],
            [1, vinyl],
          ]}
        />
        <Linear
          id={ids.id('lit')}
          from={[0.8, 0]}
          to={[0.2, 1]}
          stops={[
            [0, moon, 0.6],
            [1, moon, 0.06],
          ]}
        />
        <Linear
          id={ids.id('lit-low')}
          from={[0.2, 1]}
          to={[0.8, 0]}
          stops={[
            [0, p.glow, 0.5],
            [1, p.glow, 0.05],
          ]}
        />
        <Radial
          id={ids.id('label')}
          cx={0.62}
          cy={0.3}
          r={0.8}
          stops={[
            [0, shade(p.warm, 0.25)],
            [0.55, mix(p.warm, p.glow, 0.45)],
            [1, mix(p.glow, p.body[1], 0.45)],
          ]}
        />
        <Linear
          id={ids.id('forewing')}
          from={[1, 0]}
          to={[0, 1]}
          stops={[
            [0, shade(wing, 0.35)],
            [0.55, wing],
            [1, mix(wing, p.body[1], 0.45)],
          ]}
        />
        <Linear
          id={ids.id('hindwing')}
          stops={[
            [0, mix(wing, p.body[1], 0.4)],
            [0.6, wing],
            [1, mix(wing, p.warm, 0.6)],
          ]}
        />
        <Linear
          id={ids.id('arm')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, 0.4)],
            [1, shade(metal, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('leaf')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(green, p.ink, 0.45)],
            [1, green],
          ]}
        />
        <Radial
          id={ids.id('petal')}
          stops={[
            [0, mix(p.warm, petal, 0.25)],
            [0.3, petal],
            [1, mix(petal, p.body[0], 0.42)],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, p.field[0], 0],
            [1, p.dark ? p.field[0] : mix(p.field[2], p.body[0], 0.3), 0.85],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} />
        <Glow id={ids.id('soft')} blur={3} strength={1.1} />
        <filter
          id={ids.id('sheen')}
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation={15} />
        </filter>
        <clipPath id={ids.id('disc')}>
          <circle cx={DISC.x} cy={DISC.y} r={DISC.r - 5} />
        </clipPath>
      </defs>

      <Stars
        seed={subSeed(seed, 1)}
        count={96}
        box={{ x: 0, y: 0, width: S, height: 640 }}
        palette={sky}
        options={{ r: [0.8, 2.6], spacing: 26, avoid: clearOf }}
      />

      {/* The moon, with the rest of its face just showing. */}
      <circle
        cx={MOON.x + 44}
        cy={MOON.y + 40}
        r={300}
        fill={ids.url('halo')}
      />
      <g transform={`translate(${MOON.x} ${MOON.y})`}>
        <circle r={MOON.r - 2} fill={moon} fillOpacity={0.07} />
        <path
          d={crescent(MOON.r)}
          fill={ids.url('moon')}
          filter={ids.url('soft')}
        />
        <g fill={mix(moon, p.dark ? p.body[1] : p.ink, 0.35)} fillOpacity={0.3}>
          <circle cx={76} cy={42} r={11} />
          <circle cx={46} cy={82} r={7} />
          <circle cx={92} cy={6} r={5} />
          <circle cx={4} cy={98} r={5} />
        </g>
      </g>

      {/* The record. */}
      <circle cx={DISC.x} cy={DISC.y} r={378} fill={ids.url('aura')} />
      <rect y={620} width={S} height={180} fill={ids.url('floor')} />
      <circle cx={DISC.x} cy={DISC.y} r={DISC.r} fill={ids.url('vinyl')} />
      <g clipPath={ids.url('disc')}>
        <g filter={ids.url('sheen')}>
          <path d={wedge(-57, 21, 104, 262)} fill={ids.url('lit')} />
          <path d={wedge(-22, 5, 104, 262)} fill={moon} fillOpacity={0.12} />
          <path d={wedge(123, 21, 104, 262)} fill={ids.url('lit-low')} />
          <path d={wedge(160, 6, 104, 262)} fill={p.glow} fillOpacity={0.12} />
        </g>
      </g>
      <g fill="none" stroke={p.pale}>
        {Array.from({ length: 22 }, (_, i) => (
          <circle
            key={i}
            cx={DISC.x}
            cy={DISC.y}
            r={110 + i * 6}
            strokeOpacity={i % 3 ? 0.06 : 0.13}
            strokeWidth={1.4}
          />
        ))}
      </g>
      <g fill="none" stroke={vinyl} strokeOpacity={0.7} strokeWidth={5}>
        <circle cx={DISC.x} cy={DISC.y} r={155} />
        <circle cx={DISC.x} cy={DISC.y} r={203} />
      </g>
      <circle
        cx={DISC.x}
        cy={DISC.y}
        r={DISC.r - 1}
        fill="none"
        {...rim(p.glow, 2.5, 0.55)}
      />
      <g fill="none" strokeLinecap="round" filter={ids.url('glow')}>
        <path d={arc(250, -98, -14)} stroke={moon} strokeWidth={5} />
        <path d={arc(250, 98, 152)} stroke={p.glow} strokeWidth={3.5} />
      </g>

      {/* Its label: the moon again, over two hills. */}
      <g className="moon-record-spin">
        <g className="moon-record-turn">
          <circle cx={DISC.x} cy={DISC.y} r={92} fill={ids.url('label')} />
          <circle
            cx={DISC.x}
            cy={DISC.y}
            r={84}
            fill="none"
            stroke={p.ink}
            strokeOpacity={0.35}
            strokeWidth={2}
          />
          <g transform={`translate(${DISC.x} ${DISC.y})`} fill={p.ink}>
            <g transform="translate(0 -46)">
              <path d={crescent(22)} fillOpacity={0.75} />
            </g>
            <path
              d="M-75 30Q-38 8 -4 32T75 30A81 81 0 0 1 -75 30Z"
              fillOpacity={0.55}
            />
            <path
              d="M-62 52Q-20 34 14 54T62 52A81 81 0 0 1 -62 52Z"
              fillOpacity={0.5}
            />
          </g>
        </g>
      </g>
      <circle
        cx={DISC.x}
        cy={DISC.y}
        r={9}
        fill={p.dark ? p.field[2] : p.pale}
      />

      {/* The tonearm, from its pivot at the right down to the grooves. */}
      <g>
        <path
          d="M716 372L712 520Q710 552 688 570L560 640"
          fill="none"
          stroke={vinyl}
          strokeOpacity={0.35}
          strokeWidth={14}
          strokeLinecap="round"
          transform="translate(-7 12)"
        />
        <circle
          cx={716}
          cy={352}
          r={40}
          fill={mix(p.body[2], p.ink, 0.35)}
          {...rim(p.glow, 2.5, 0.6)}
        />
        <path
          d="M716 296L716 372L712 520Q710 552 688 570L560 640"
          fill="none"
          stroke={shade(metal, -0.35)}
          strokeWidth={13}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M714 296L714 372L710 519Q708 549 686 567L558 637"
          fill="none"
          stroke={shade(metal, 0.35)}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x={696}
          y={276}
          width={40}
          height={38}
          rx={9}
          fill={ids.url('arm')}
        />
        <circle cx={716} cy={352} r={18} fill={metal} />
        <circle cx={711} cy={347} r={7} fill={shade(metal, 0.5)} />
        <g transform="translate(560 640) rotate(-28.5)">
          <rect x={-40} y={-15} width={58} height={30} rx={7} fill={p.warm} />
          <rect
            x={-40}
            y={-15}
            width={58}
            height={12}
            rx={6}
            fill={shade(p.warm, 0.4)}
          />
          <rect x={-32} y={13} width={10} height={9} rx={2} fill={metal} />
        </g>
      </g>

      {/* The dust the trick throws off the record's edge. */}
      <g className="moon-record-burst" opacity={0}>
        {Array.from({ length: 30 }, (_, i) => {
          const [x, y] = polar(DISC.x, DISC.y, [276, 292, 284][i % 3], i * 12);
          const color = i % 3 ? p.glow : sky.warm;
          return i % 5 ? (
            <circle key={i} cx={n(x)} cy={n(y)} r={3 + (i % 2)} fill={color} />
          ) : (
            <Sparkle key={i} x={n(x)} y={n(y)} size={17} color={color} />
          );
        })}
      </g>

      {/* The dust, then the moth that sheds it. */}
      <g>
        {dust.map((d, i) => (
          <circle
            key={i}
            className={i % 2 ? 'bxs-twinkle' : undefined}
            style={i % 2 ? { animationDelay: `${d.delay}s` } : undefined}
            cx={d.x}
            cy={d.y}
            r={d.r}
            fill={d.gold ? sky.warm : p.glow}
            fillOpacity={d.opacity}
          />
        ))}
      </g>
      <g transform={`translate(${MOTH.x} ${MOTH.y}) rotate(24)`}>
        <g className="bxs-bob">
          {[1, -1].map(side => (
            <g key={side} transform={`scale(${side} 1)`}>
              <g className="moon-record-beat">
                <path
                  d={HINDWING}
                  fill={ids.url('hindwing')}
                  {...rim(shade(wing, 0.5), 1.6, 0.8)}
                />
                <path
                  d="M12 18C26 40 34 60 38 88M20 14C40 24 50 36 46 56"
                  fill="none"
                  stroke={p.pale}
                  strokeOpacity={0.45}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
                <circle cx={46} cy={36} r={9} fill={p.warm} />
                <circle cx={46} cy={36} r={4.5} fill={p.ink} />
                <path
                  d={FOREWING}
                  fill={ids.url('forewing')}
                  {...rim(shade(wing, 0.5), 1.8, 0.85)}
                />
                <path
                  d="M2 -12C24 -56 70 -86 130 -90"
                  fill="none"
                  stroke={mix(p.body[1], p.ink, 0.2)}
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <path
                  d="M118 -66C104 -40 84 -16 56 -2M8 -8C40 -30 74 -50 112 -68M8 -4C34 -14 62 -24 92 -36"
                  fill="none"
                  stroke={p.pale}
                  strokeOpacity={0.5}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
                <circle cx={78} cy={-52} r={13} fill={p.warm} />
                <circle cx={78} cy={-52} r={7.5} fill={p.ink} />
                <circle cx={75} cy={-55} r={2.4} fill={p.pale} />
              </g>
              <path
                d="M4 -34C10 -54 22 -64 38 -68M11 -48L22 -46M17 -56L30 -52M25 -62L38 -58M10 -50L10 -60M17 -58L19 -68M26 -64L30 -74"
                fill="none"
                stroke={p.dark ? p.pale : p.body[2]}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            </g>
          ))}
          <path
            d="M0 -38C11 -36 12 -22 10 -10C10 14 7 36 0 50C-7 36 -10 14 -10 -10C-12 -22 -11 -36 0 -38Z"
            fill={p.dark ? p.pale : mix(p.pale, p.body[0], 0.4)}
          />
          <path
            d="M-8 4Q0 10 8 4M-7 16Q0 22 7 16M-5 28Q0 33 5 28"
            fill="none"
            stroke={p.body[1]}
            strokeOpacity={0.55}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Moonflowers in the corners. */}
      <g>
        {LEAVES.map((l, i) => (
          <g
            key={i}
            transform={`translate(${l.x} ${l.y}) rotate(${n(l.a + between(turns, -8, 8))})`}
          >
            <path
              d={leaf(l.l)}
              fill={ids.url('leaf')}
              {...rim(p.glow, 1.4, 0.35)}
            />
            <path
              d={`M4 0H${n(l.l * 0.86)}`}
              stroke={p.glow}
              strokeOpacity={0.35}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </g>
        ))}
        {FLOWERS.map((f, i) => (
          <g
            key={i}
            transform={`translate(${f.x} ${f.y}) rotate(${n(between(turns, 0, 72))})`}
          >
            <path
              d={bloom(f.r)}
              fill={ids.url('petal')}
              {...rim(p.dark ? p.pale : p.body[0], 1.4, 0.5)}
            />
            {[0, 72, 144, 216, 288].map(a => (
              <path
                key={a}
                transform={`rotate(${a})`}
                d={`M${n(f.r * 0.2)} 0Q${n(f.r * 0.5)} ${n(f.r * 0.05)} ${n(f.r * 0.86)} 0`}
                fill="none"
                stroke={p.body[0]}
                strokeOpacity={0.4}
                strokeWidth={1.8}
                strokeLinecap="round"
              />
            ))}
            <circle r={n(f.r * 0.13)} fill={p.warm} />
          </g>
        ))}
      </g>
      <Sparkle
        x={330}
        y={72}
        size={15}
        color={sky.warm}
        className="bxs-twinkle"
      />
      <Sparkle
        x={62}
        y={404}
        size={12}
        color={p.glow}
        className="bxs-twinkle"
        delay={1.4}
      />
      <Sparkle
        x={752}
        y={196}
        size={11}
        color={p.glow}
        className="bxs-twinkle"
        delay={2.3}
      />
    </SceneFrame>
  );
}
