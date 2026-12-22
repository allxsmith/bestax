/**
 * Spa stones: a quiet spa room. A small plunge pool is sunk into a wooden
 * deck, steam lifting off it and candles on its coping, under a round window
 * onto bamboo, with a slatted screen at the left. On a low bench at the
 * right stand a stack of smooth stones on a tray, an orchid in its pot and a
 * pile of rolled towels. Nothing hurries: at rest the steam rises, the
 * candles flicker and the water shimmers. The seed shapes the stones, sets
 * the candles' heights, floats the petals and leafs the bamboo.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  between,
  cos,
  mix,
  n,
  paletteFor,
  random,
  rad,
  rim,
  roundRect,
  shade,
  sin,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
/** Where the back wall meets the deck. */
const FLOOR = 468;
/** The pool, sunk into the deck: its far and near edges. */
const POOL = {
  far: 500,
  near: 618,
  farLeft: 236,
  farRight: 704,
  nearLeft: 176,
  nearRight: 764,
};
/** The round window onto the bamboo. */
const WINDOW = { x: 548, y: 222, r: 140 };
/** The bench at the right, its top and its front's foot. */
const BENCH = { x: 790, top: 452, foot: 560 };
/** The middle of the stack of stones, between the orchid and the towels. */
const STONES = 950;
/** The water, the bamboo and the orchid start from colors of their own, tinted by the palette. */
const WATER = '#4cc3c4';
const BAMBOO = '#6aa86f';
const ORCHID = '#e58bb8';

const MOTION = [
  '.bxs-spa-stones .spa-stones-flame{transform-box:fill-box;transform-origin:50% 100%;',
  'animation:spa-stones-flicker 1.9s ease-in-out infinite alternate}',
  '@keyframes spa-stones-flicker{0%{transform:scale(1,1)}50%{transform:scale(.92,1.08)}',
  '100%{transform:scale(1.04,.94)}}',
  '.bxs-spa-stones .spa-stones-shimmer{animation:spa-stones-shimmer 5s ease-in-out infinite}',
  '@keyframes spa-stones-shimmer{0%,100%{opacity:.75}50%{opacity:.35}}',
].join('');

/** A wisp of steam rising from (x, y). */
const wisp = (x: number, y: number, sway: number) =>
  `M${x} ${y}C${x - sway} ${y - 30} ${x + sway} ${y - 56} ${x} ${y - 86}` +
  `C${x - sway} ${y - 112} ${x + sway * 0.6} ${y - 132} ${x} ${y - 154}`;

/** A candle standing at (x, foot), `h` tall and `w` wide, with its flame. */
function Candle({
  x,
  foot,
  h,
  w,
  p,
  ids,
  delay,
}: {
  x: number;
  foot: number;
  h: number;
  w: number;
  p: Palette;
  ids: SceneIds;
  delay: number;
}) {
  const top = foot - h;
  return (
    <g>
      <circle
        cx={x}
        cy={top - 12}
        r={n(w * 1.6)}
        fill={ids.url('candle-light')}
      />
      <path
        d={`M${n(x - w / 2)} ${foot}V${n(top + 4)}Q${x} ${n(top - 2)} ${n(x + w / 2)} ${n(top + 4)}V${foot}Z`}
        fill={ids.url('wax')}
        {...rim(shade(p.warm, -0.2), 1, 0.45)}
      />
      <ellipse
        cx={x}
        cy={n(top + 3)}
        rx={n(w / 2 - 2)}
        ry={3}
        fill={mix(p.pale, p.warm, 0.3)}
      />
      <path
        d={`M${x} ${n(top + 2)}v-6`}
        stroke={p.ink}
        strokeOpacity={0.6}
        strokeWidth={1.4}
      />
      <path
        className="spa-stones-flame"
        style={{ animationDelay: `${delay}s` }}
        d={`M${x} ${n(top - 4)}C${x - 6} ${n(top - 10)} ${x - 3} ${n(top - 20)} ${x} ${n(top - 26)}C${x + 3} ${n(top - 20)} ${x + 6} ${n(top - 10)} ${x} ${n(top - 4)}Z`}
        fill={ids.url('flame')}
      />
    </g>
  );
}

/** An orchid's bloom at (x, y), `s` across: five petals round a lip. */
function Bloom({
  x,
  y,
  s,
  petal,
  lip,
}: {
  x: number;
  y: number;
  s: number;
  petal: string;
  lip: string;
}) {
  const petals = [-90, -18, 54, 126, 198].map(deg => {
    const a = rad(deg);
    const cx = n(x + cos(a) * s * 0.45);
    const cy = n(y + sin(a) * s * 0.45);
    return (
      <ellipse
        key={deg}
        cx={cx}
        cy={cy}
        rx={n(s * 0.36)}
        ry={n(s * 0.26)}
        transform={`rotate(${deg} ${cx} ${cy})`}
        fill={petal}
      />
    );
  });
  return (
    <g>
      {petals}
      <ellipse
        cx={x}
        cy={n(y + s * 0.16)}
        rx={n(s * 0.2)}
        ry={n(s * 0.16)}
        fill={lip}
      />
      <circle
        cx={x}
        cy={n(y - s * 0.04)}
        r={n(s * 0.08)}
        fill={mix(lip, '#ffe08a', 0.6)}
      />
    </g>
  );
}

/** A towel rolled up, seen end on, at (x, y) with radius `r`. */
function Towel({
  x,
  y,
  r,
  cloth,
  stripe,
  p,
}: {
  x: number;
  y: number;
  r: number;
  cloth: string;
  stripe: string;
  p: Palette;
}) {
  const spiral: Point[] = [];
  for (let k = 0; k <= 16; k++) {
    const a = rad(k * 45);
    const rr = r * (0.18 + (k / 16) * 0.56);
    spiral.push([x + cos(a) * rr, y + sin(a) * rr]);
  }
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={cloth}
        {...rim(shade(cloth, -0.35), 1.5, 0.75)}
      />
      <path
        d={smooth(spiral, { tension: 0.6 })}
        fill="none"
        stroke={shade(cloth, -0.22)}
        strokeWidth={2}
      />
      {/* The towel's striped hem, round the outside of the roll. */}
      <circle
        cx={x}
        cy={y}
        r={n(r * 0.88)}
        fill="none"
        stroke={stripe}
        strokeWidth={3}
        opacity={0.8}
      />
      <circle
        cx={n(x - r * 0.35)}
        cy={n(y - r * 0.4)}
        r={n(r * 0.12)}
        fill={p.pale}
        opacity={0.6}
      />
    </g>
  );
}

export function SpaStones(props: SceneProps) {
  const {
    seed = 1,
    label = 'A spa room with a plunge pool in a deck, candles and rising steam, a round window onto bamboo, and stacked stones, an orchid and rolled towels on a bench.',
  } = props;
  const ids = useSceneIds('spa-stones', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const dark = p.dark;

  const wood = dark
    ? mix(p.body[2], p.warm, 0.2)
    : mix(p.body[0], p.pale, 0.25);
  const deck = dark ? mix(p.body[2], p.ink, 0.25) : mix(p.body[0], p.pale, 0.5);
  const coping = dark
    ? mix(p.body[1], p.pale, 0.2)
    : mix(p.pale, p.field[2], 0.6);
  const water = mix(WATER, p.glow, 0.15);
  const leaf = dark ? mix(BAMBOO, p.ink, 0.3) : BAMBOO;
  const cloth = dark ? mix(p.pale, p.body[0], 0.2) : p.pale;
  const petal = mix(p.pale, ORCHID, dark ? 0.35 : 0.25);
  const lip = mix(ORCHID, p.glow, 0.25);

  // The stones, stacked: each smaller than the one below, a little off true.
  const stoneNext = random(subSeed(seed, 1));
  const tones = [
    mix(p.ink, p.pale, dark ? 0.5 : 0.42),
    mix(p.body[2], p.pale, dark ? 0.45 : 0.4),
    mix(p.ink, p.pale, dark ? 0.62 : 0.56),
    mix(p.body[1], p.ink, dark ? 0.1 : 0.35),
    mix(p.ink, p.pale, dark ? 0.7 : 0.66),
  ];
  const stones: {
    x: number;
    y: number;
    rx: number;
    ry: number;
    tone: string;
  }[] = [];
  let y = BENCH.top - 6;
  for (let k = 0; k < 5; k++) {
    const rx = n((62 - k * 11) * between(stoneNext, 0.92, 1.06));
    const ry = n((20 - k * 2.2) * between(stoneNext, 0.9, 1.1));
    const cy = n(y - ry);
    stones.push({
      x: n(STONES + between(stoneNext, -5, 5)),
      y: cy,
      rx,
      ry,
      tone: tones[k],
    });
    y = cy - ry + 3;
  }

  // The candles, on the coping: three at its near edge, two at its far one.
  const candleNext = random(subSeed(seed, 2));
  const candles = [
    { x: 700, foot: 626, w: 26 },
    { x: 736, foot: 629, w: 22 },
    { x: 668, foot: 630, w: 20 },
    { x: 252, foot: 497, w: 18 },
    { x: 276, foot: 494, w: 14 },
  ].map((c, i) => ({
    ...c,
    h: Math.round(between(candleNext, 0.6, 1.25) * c.w * 1.8),
    delay: n(i * 0.37),
  }));

  // Petals floating on the water.
  const petalNext = random(subSeed(seed, 3));
  const floating = [0, 1, 2, 3].map(() => ({
    x: n(between(petalNext, 300, 640)),
    y: n(between(petalNext, 528, 596)),
    a: Math.round(between(petalNext, 0, 180)),
  }));

  // The bamboo behind the window: stalks, and leaves on them.
  const bambooNext = random(subSeed(seed, 4));
  const stalks = [0, 1, 2, 3].map(k => ({
    x: n(WINDOW.x - 98 + k * 64 + between(bambooNext, -12, 12)),
    lean: n(between(bambooNext, -14, 14)),
  }));
  const bambooLeaves = stalks.flatMap(({ x, lean }) =>
    [0, 1].map(() => {
      const t = between(bambooNext, 0.2, 0.7);
      const at: Point = [x + lean * t, WINDOW.y + WINDOW.r - t * WINDOW.r * 2];
      const side = bambooNext() < 0.5 ? -1 : 1;
      return { at, side, len: between(bambooNext, 34, 52) };
    })
  );

  // The pool's outline, and lines across its water.
  const pool = `M${POOL.farLeft} ${POOL.far}H${POOL.farRight}L${POOL.nearRight} ${POOL.near}H${POOL.nearLeft}Z`;
  const ripples: string[] = [];
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    const yy = POOL.far + (POOL.near - POOL.far) * t;
    const x0 = POOL.farLeft + (POOL.nearLeft - POOL.farLeft) * t + 40;
    const x1 = POOL.farRight + (POOL.nearRight - POOL.farRight) * t - 40;
    const step = (x1 - x0) / 5;
    let d = `M${n(x0)} ${n(yy)}`;
    for (let s = 0; s < 5; s++) d += `q${n(step / 2)} -3 ${n(step)} 0`;
    ripples.push(d);
  }

  return (
    <SceneFrame
      {...props}
      name="spa-stones"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('wood')}
          stops={[
            [0, shade(wood, 0.1)],
            [1, shade(wood, -0.15)],
          ]}
        />
        <Linear
          id={ids.id('deck')}
          stops={[
            [0, shade(deck, -0.05)],
            [1, shade(deck, 0.08)],
          ]}
        />
        <Linear
          id={ids.id('water')}
          stops={[
            [0, mix(water, p.ink, dark ? 0.35 : 0.15)],
            [0.6, water],
            [1, mix(water, p.pale, 0.35)],
          ]}
        />
        <Radial
          id={ids.id('window')}
          cy={0.4}
          stops={[
            [0, mix(p.pale, p.warm, dark ? 0.3 : 0.15)],
            [0.7, mix(p.field[1], p.glow, dark ? 0.12 : 0.18)],
            [1, mix(p.field[2], p.glow, dark ? 0.2 : 0.25)],
          ]}
        />
        <Radial
          id={ids.id('stone')}
          cx={0.35}
          cy={0.25}
          r={0.8}
          stops={[
            [0, p.pale, dark ? 0.35 : 0.5],
            [0.6, p.pale, 0],
          ]}
        />
        <Linear
          id={ids.id('wax')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(p.pale, p.warm, 0.18)],
            [0.4, p.pale],
            [1, mix(p.pale, p.warm, 0.35)],
          ]}
        />
        <Linear
          id={ids.id('flame')}
          stops={[
            [0, mix(p.warm, p.pale, 0.5)],
            [1, mix(p.warm, '#ff8a3a', 0.4)],
          ]}
        />
        <Radial
          id={ids.id('candle-light')}
          stops={[
            [0, p.warm, dark ? 0.55 : 0.4],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('pool-light')}
          stops={[
            [0, water, dark ? 0.3 : 0.2],
            [1, water, 0],
          ]}
        />
        <filter
          id={ids.id('haze')}
          x="-50%"
          y="-20%"
          width="200%"
          height="140%"
        >
          <feGaussianBlur stdDeviation={5} />
        </filter>
      </defs>

      {/* The slatted screen at the left, with light between its slats. */}
      <rect
        x={0}
        y={0}
        width={300}
        height={FLOOR}
        fill={mix(p.pale, p.warm, dark ? 0.1 : 0.2)}
        opacity={dark ? 0.2 : 0.55}
      />
      <g fill={ids.url('wood')}>
        {Array.from({ length: 10 }, (_, k) => (
          <rect key={k} x={k * 30 + 6} y={0} width={18} height={FLOOR} />
        ))}
      </g>
      <rect
        x={0}
        y={FLOOR - 10}
        width={300}
        height={10}
        fill={shade(wood, -0.2)}
      />

      {/* The round window, and the bamboo beyond it. */}
      <circle
        cx={WINDOW.x}
        cy={WINDOW.y}
        r={WINDOW.r + 16}
        fill={ids.url('wood')}
        {...rim(p.glow, 1.5, 0.45)}
      />
      <circle
        cx={WINDOW.x}
        cy={WINDOW.y}
        r={WINDOW.r}
        fill={ids.url('window')}
      />
      <g>
        <clipPath id={ids.id('window-clip')}>
          <circle cx={WINDOW.x} cy={WINDOW.y} r={WINDOW.r} />
        </clipPath>
        <g clipPath={ids.url('window-clip')}>
          {stalks.map(({ x, lean }, i) => (
            <g key={i}>
              <path
                d={`M${x} ${WINDOW.y + WINDOW.r}L${n(x + lean)} ${WINDOW.y - WINDOW.r}`}
                stroke={i % 2 ? leaf : shade(leaf, -0.12)}
                strokeWidth={i % 2 ? 11 : 14}
              />
              {[0.25, 0.5, 0.75].map(t => (
                <path
                  key={t}
                  d={`M${n(x + lean * t - 8)} ${n(WINDOW.y + WINDOW.r - t * WINDOW.r * 2)}h16`}
                  stroke={shade(leaf, -0.3)}
                  strokeWidth={2}
                />
              ))}
            </g>
          ))}
          {bambooLeaves.map(({ at, side, len }, i) => (
            <path
              key={i}
              d={`M${n(at[0])} ${n(at[1])}Q${n(at[0] + side * len * 0.5)} ${n(at[1] - 14)} ${n(at[0] + side * len)} ${n(at[1] + 6)}Q${n(at[0] + side * len * 0.5)} ${n(at[1] + 2)} ${n(at[0])} ${n(at[1])}Z`}
              fill={shade(leaf, 0.08)}
            />
          ))}
        </g>
      </g>

      {/* The deck, its planks running to the back wall. */}
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('deck')} />
      <path
        d={`M0 ${FLOOR}H${W}`}
        stroke={shade(deck, -0.3)}
        strokeOpacity={0.5}
        strokeWidth={3}
      />
      <g stroke={shade(deck, -0.25)} strokeOpacity={0.35} strokeWidth={1.5}>
        {Array.from({ length: 23 }, (_, k) => {
          const x = -110 + k * 64;
          return (
            <line key={k} x1={n(x * 0.8 + 120)} y1={FLOOR} x2={x} y2={H} />
          );
        })}
      </g>

      {/* The pool's light on the wall and deck. */}
      <ellipse
        cx={470}
        cy={FLOOR + 40}
        rx={420}
        ry={120}
        fill={ids.url('pool-light')}
      />

      {/* The pool: its stone coping, the water, ripples and petals. */}
      <path
        d={`M${POOL.farLeft - 18} ${POOL.far - 12}H${POOL.farRight + 18}L${POOL.nearRight + 22} ${POOL.near + 14}H${POOL.nearLeft - 22}Z`}
        fill={coping}
        {...rim(shade(coping, -0.25), 1.5, 0.6)}
      />
      <path d={pool} fill={ids.url('water')} />
      <path
        d={`M${POOL.farLeft} ${POOL.far}H${POOL.farRight}`}
        stroke={mix(water, p.ink, 0.45)}
        strokeOpacity={0.6}
        strokeWidth={6}
      />
      <path d={pool} fill="none" {...rim(water, 1.5, 0.7)} />
      <path
        className="spa-stones-shimmer"
        d={ripples.join('')}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.6}
        strokeWidth={1.6}
      />
      {floating.map(({ x, y: py, a }, i) => (
        <ellipse
          key={i}
          cx={x}
          cy={py}
          rx={8}
          ry={4.5}
          transform={`rotate(${a} ${x} ${py})`}
          fill={petal}
          {...rim(lip, 1, 0.5)}
        />
      ))}

      {/* Steam lifting off the water. */}
      <g
        fill="none"
        stroke={p.pale}
        strokeWidth={16}
        strokeLinecap="round"
        opacity={dark ? 0.3 : 0.55}
        filter={ids.url('haze')}
      >
        {[330, 450, 570].map((x, i) => (
          <path
            key={x}
            className="bxs-rise"
            d={wisp(x, 560, 14 + i * 3)}
            style={{ animationDelay: `${n(i * 1.5)}s` }}
          />
        ))}
      </g>

      {/* The candles on the coping. */}
      {candles.map((c, i) => (
        <Candle key={i} {...c} p={p} ids={ids} />
      ))}

      {/* The bench at the right. */}
      <ellipse
        cx={1000}
        cy={BENCH.foot + 6}
        rx={240}
        ry={12}
        fill={p.ink}
        opacity={0.14}
      />
      <path
        d={`M${BENCH.x + 20} ${BENCH.top + 16}V${BENCH.foot}M${W - 30} ${BENCH.top + 16}V${BENCH.foot}`}
        stroke={shade(wood, -0.3)}
        strokeWidth={18}
      />
      <path
        d={roundRect(BENCH.x, BENCH.top, W - BENCH.x + 20, 22, 6)}
        fill={ids.url('wood')}
        {...rim(p.glow, 1.5, 0.45)}
      />

      {/* The stones, stacked on a tray. */}
      <path
        d={roundRect(STONES - 76, BENCH.top - 8, 152, 10, 4)}
        fill={shade(wood, -0.2)}
      />
      {stones.map((s, i) => (
        <g key={i}>
          <ellipse
            cx={s.x}
            cy={s.y}
            rx={s.rx}
            ry={s.ry}
            fill={s.tone}
            {...rim(p.glow, 1.2, 0.45)}
          />
          <ellipse
            cx={s.x}
            cy={s.y}
            rx={s.rx}
            ry={s.ry}
            fill={ids.url('stone')}
          />
        </g>
      ))}

      {/* The orchid in its pot, its stem arching up over the bench. */}
      <g>
        <path
          d={`M832 ${BENCH.top - 40}Q800 ${BENCH.top - 70} 812 ${BENCH.top - 78}Q836 ${BENCH.top - 60} 840 ${BENCH.top - 40}ZM846 ${BENCH.top - 40}Q880 ${BENCH.top - 62} 874 ${BENCH.top - 74}Q850 ${BENCH.top - 62} 842 ${BENCH.top - 40}Z`}
          fill={mix(BAMBOO, p.ink, dark ? 0.35 : 0.1)}
        />
        <path
          d={`M840 ${BENCH.top - 44}C838 ${BENCH.top - 150} 816 ${BENCH.top - 204} 776 ${BENCH.top - 208}`}
          fill="none"
          stroke={mix(BAMBOO, p.ink, 0.3)}
          strokeWidth={3}
          strokeLinecap="round"
        />
        {(
          [
            [838, BENCH.top - 128, 26],
            [826, BENCH.top - 168, 28],
            [804, BENCH.top - 196, 26],
            [776, BENCH.top - 210, 22],
          ] as const
        ).map(([x, by, s], i) => (
          <Bloom key={i} x={x} y={by} s={s} petal={petal} lip={lip} />
        ))}
        <path
          d={`M816 ${BENCH.top - 44}H864L858 ${BENCH.top}H822Z`}
          fill={mix(p.pale, p.body[0], dark ? 0.35 : 0.2)}
          {...rim(p.glow, 1.2, 0.45)}
        />
      </g>

      {/* The towels, rolled and piled. */}
      <Towel
        x={1062}
        y={BENCH.top - 30}
        r={30}
        cloth={cloth}
        stripe={p.glow}
        p={p}
      />
      <Towel
        x={1124}
        y={BENCH.top - 30}
        r={30}
        cloth={cloth}
        stripe={p.glow}
        p={p}
      />
      <Towel
        x={1093}
        y={BENCH.top - 82}
        r={30}
        cloth={cloth}
        stripe={p.warm}
        p={p}
      />
    </SceneFrame>
  );
}
