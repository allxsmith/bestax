/**
 * Building site: a tower crane at the left with its jib reaching in, a
 * half-built tower in scaffolding at the right, a far skyline low across the
 * width, and on the ground a site cabin, a stack of beams, a work light and a
 * few cones. A band across the middle, x 400 to 1040 and y 250 to 600 of the
 * 1440 by 900 drawing, stays calm sky for a page's headline and form, with the
 * hanging beam left of it, the scaffolding right of it and the skyline below
 * it: the sun sits right of it, behind the tower's open top floors, and on a
 * dark palette the moon sits high at the right, its glow clear of the band.
 * On a phone's tall crop the ground's middle still shows. A tall crop at
 * fit="cover" keeps only the middle and leaves the crane out, so a template
 * that shows the trick on a phone uses contain. At rest the clouds drift, the
 * work lights glow and the crane's lamp blinks; its trick, in a SceneButton,
 * lifts the beam high on its hook and lowers it again. The seed lays out the
 * skyline and the clouds, lights the windows and scatters the stars on a dark
 * palette.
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
  blob,
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  scatter,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1440;
const H = 900;
const GROUND = 790;

/** The crane's mast and jib. */
const MAST = { left: 196, right: 236, top: 206 };
const JIB = { top: 184, bottom: 206, tip: 610, back: 74 };
const APEX = { x: 216, y: 104 };
/** The trolley on the jib, and how far the hook hangs and lifts. */
const TROLLEY = 322;
const HOOK = 320;
const LIFT = 80;

/** The band kept calm for a page's words, which no glow reaches. */
const CALM = { left: 400, right: 1040, top: 250, bottom: 600 };

/** The tower going up at the right. */
const TOWER = { left: 1096, right: 1372, floor: 62, built: 5, frame: 3 };

const MOTION = [
  '.bxs-building-site .building-site-blink{animation:building-site-blink 2.4s steps(1) infinite}',
  '@keyframes building-site-blink{0%,60%{opacity:1}61%,100%{opacity:.15}}',
  `.bxs-building-site .building-site-cable{transform-box:view-box;transform-origin:${TROLLEY}px ${JIB.bottom}px}`,
  '[data-trick] .bxs-building-site .building-site-lift{animation:building-site-lift 1.4s ease-in-out}',
  '[data-trick] .bxs-building-site .building-site-cable{animation:building-site-reel 1.4s ease-in-out}',
  '[data-trick] .bxs-building-site .building-site-glint{animation:building-site-glint 1.4s ease-out}',
  `@keyframes building-site-lift{0%,100%{transform:translateY(0)}45%,70%{transform:translateY(-${LIFT}px)}}`,
  `@keyframes building-site-reel{0%,100%{transform:scaleY(1)}45%,70%{transform:scaleY(${n((HOOK - JIB.bottom - LIFT) / (HOOK - JIB.bottom))})}}`,
  '@keyframes building-site-glint{0%,40%{opacity:0}55%{opacity:1}100%{opacity:0}}',
].join('');

/** A lattice between two rails: the rails, and diagonals zigzagging along them. */
function lattice(
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number],
  d: readonly [number, number],
  bays: number
): { rails: string; braces: string } {
  // a-b is one rail, c-d the other, both running the same way.
  const rails = `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}M${n(c[0])} ${n(c[1])}L${n(d[0])} ${n(d[1])}`;
  let braces = '';
  for (let k = 0; k < bays; k++) {
    const t0 = k / bays;
    const t1 = (k + 1) / bays;
    const one = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
    const other = [c[0] + (d[0] - c[0]) * t1, c[1] + (d[1] - c[1]) * t1];
    const back = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
    braces += `M${n(one[0])} ${n(one[1])}L${n(other[0])} ${n(other[1])}L${n(back[0])} ${n(back[1])}`;
  }
  return { rails, braces };
}

/** A far skyline of blocks between `from` and `to`, each `height` tall at most. */
function skyline(
  seed: number,
  from: number,
  to: number,
  height: [number, number]
): { x: number; width: number; top: number }[] {
  const next = random(seed);
  const out: { x: number; width: number; top: number }[] = [];
  let x = from;
  while (x < to) {
    const width = n(between(next, 36, 92));
    out.push({
      x: n(x),
      width,
      top: n(GROUND - between(next, height[0], height[1])),
    });
    x += width + between(next, -4, 6);
  }
  return out;
}

function Skyline({
  blocks,
  fill,
  windows,
  windowOpacity,
  seed,
}: {
  blocks: { x: number; width: number; top: number }[];
  fill: string;
  windows: string;
  windowOpacity: number;
  seed: number;
}) {
  const next = random(seed);
  let lit = '';
  for (const b of blocks) {
    const cols = Math.floor((b.width - 10) / 11);
    const rows = Math.floor((GROUND - b.top - 16) / 15);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (next() > 0.22) continue;
        lit += `M${n(b.x + 8 + c * 11)} ${n(b.top + 10 + r * 15)}h5v7h-5Z`;
      }
    }
  }
  return (
    <g>
      <path
        d={blocks
          .map(
            b =>
              `M${b.x} ${GROUND}V${n(b.top + 3)}Q${b.x} ${b.top} ${n(b.x + 3)} ${b.top}H${n(b.x + b.width - 3)}Q${n(b.x + b.width)} ${b.top} ${n(b.x + b.width)} ${n(b.top + 3)}V${GROUND}Z`
          )
          .join('')}
        fill={fill}
      />
      {windowOpacity > 0 ? (
        <path d={lit} fill={windows} opacity={windowOpacity} />
      ) : null}
    </g>
  );
}

/** An I-beam lying along x, from `x` for `length`, its top at `y`. */
const beam = (x: number, y: number, length: number, depth = 14): string =>
  `M${n(x)} ${n(y)}h${n(length)}v3h${n(-length)}Z` +
  `M${n(x + 4)} ${n(y + 3)}h${n(length - 8)}v${n(depth - 6)}h${n(-length + 8)}Z` +
  `M${n(x)} ${n(y + depth - 3)}h${n(length)}v3h${n(-length)}Z`;

export function BuildingSite(props: SceneProps) {
  const {
    seed = 1,
    label = 'A building site: a tower crane lifting a beam beside a half-built tower in scaffolding, a far skyline, clouds, and stacked beams and a work light on the ground.',
  } = props;
  const ids = useSceneIds('building-site', props.idPrefix);
  const p: Palette = paletteFor(props, 'day');
  const dark = p.dark;

  // Colors, all from the palette but the cones', which keep their safety
  // orange in every palette, mixed halfway toward its warm.
  const steel = mix(p.warm, p.pale, dark ? 0.05 : 0.08);
  const steelDeep = mix(p.warm, p.ink, dark ? 0.45 : 0.32);
  const concrete = dark
    ? mix(p.body[1], p.field[0], 0.55)
    : mix(p.field[2], p.body[2], 0.2);
  const concreteDeep = dark
    ? mix(p.body[2], p.ink, 0.5)
    : mix(p.field[2], p.body[2], 0.36);
  const glass = dark ? mix(p.warm, p.pale, 0.35) : mix(p.body[0], p.pale, 0.55);
  const farFill = dark
    ? mix(p.field[2], p.body[1], 0.35)
    : mix(p.field[1], p.body[0], 0.24);
  const nearFill = dark
    ? mix(p.body[2], p.ink, 0.45)
    : mix(p.field[2], p.body[1], 0.3);
  const scaffold = dark
    ? mix(p.pale, p.body[0], 0.45)
    : mix(p.body[1], p.ink, 0.25);
  const lineInk = dark ? p.pale : p.ink;
  // The pallet's blocks, lighter than the ground they sit on in every palette.
  const blocks = dark
    ? [
        mix(p.body[0], p.field[0], 0.3),
        mix(p.body[1], p.pale, 0.18),
        mix(p.body[0], p.warm, 0.3),
      ]
    : [concrete, concreteDeep, mix(concrete, p.warm, 0.2)];

  const far = skyline(subSeed(seed, 1), -20, W + 20, [70, 190]);
  const near = [
    ...skyline(subSeed(seed, 2), 300, 560, [40, 110]),
    ...skyline(subSeed(seed, 3), 860, 1080, [40, 120]),
  ];

  // Clouds: three soft banks in the upper sky, clear of the headline's band.
  const cloudNext = random(subSeed(seed, 4));
  const clouds = [
    { x: between(cloudNext, 700, 820), y: between(cloudNext, 96, 128), s: 1.1 },
    {
      x: between(cloudNext, 1010, 1120),
      y: between(cloudNext, 150, 190),
      s: 0.8,
    },
    { x: between(cloudNext, 420, 520), y: between(cloudNext, 60, 84), s: 0.7 },
  ];
  const bumps = () =>
    [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(cloudNext, -0.12, 0.18)));

  const sun = dark
    ? { x: 1250, y: 130, r: 34, glow: 130 }
    : { x: 1300, y: 396, r: 52, glow: 180 };
  const calm = (x: number, y: number) =>
    (x > CALM.left && x < CALM.right && y > CALM.top && y < CALM.bottom) ||
    (x - sun.x) * (x - sun.x) + (y - sun.y) * (y - sun.y) < 90 * 90;

  // The crane's lattices.
  const mast = lattice(
    [MAST.left, GROUND - 30],
    [MAST.left, MAST.top],
    [MAST.right, GROUND - 30],
    [MAST.right, MAST.top],
    22
  );
  const jib = lattice(
    [MAST.right, JIB.top],
    [JIB.tip - 30, JIB.top + 6],
    [MAST.right, JIB.bottom],
    [JIB.tip, JIB.bottom],
    16
  );
  const counter = lattice(
    [MAST.left, JIB.top + 4],
    [JIB.back, JIB.top + 6],
    [MAST.left, JIB.bottom],
    [JIB.back, JIB.bottom],
    5
  );

  // The tower: floors from the ground up, the top few still a bare frame.
  const floors = TOWER.built + TOWER.frame;
  const towerTop = GROUND - floors * TOWER.floor;
  const columns = [0, 1, 2, 3, 4].map(k =>
    n(TOWER.left + 8 + k * ((TOWER.right - TOWER.left - 24) / 4))
  );
  const winNext = random(subSeed(seed, 5));
  const towerWindows: { x: number; y: number; lit: boolean }[] = [];
  for (let f = 0; f < TOWER.built; f++) {
    const y = GROUND - (f + 1) * TOWER.floor + 16;
    for (let c = 0; c < 4; c++) {
      towerWindows.push({
        x: n(columns[c] + 12),
        y: n(y),
        lit: winNext() < (dark ? 0.45 : 0.2),
      });
    }
  }

  const stars = dark ? (
    <Stars
      seed={subSeed(seed, 6)}
      count={110}
      box={{ x: 0, y: 0, width: W, height: 600 }}
      palette={p}
      options={{ r: [0.5, 1.7], spacing: 16, avoid: calm }}
    />
  ) : null;

  return (
    <SceneFrame
      {...props}
      name="building-site"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sun-glow')}
          stops={[
            [0, dark ? p.pale : p.warm, dark ? 0.3 : 0.42],
            [0.45, p.warm, dark ? 0.08 : 0.16],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('sun')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={
            dark
              ? [
                  [0, p.pale],
                  [1, mix(p.pale, p.warm, 0.4)],
                ]
              : [
                  [0, mix(p.warm, p.pale, 0.7)],
                  [1, mix(p.warm, p.pale, 0.25)],
                ]
          }
        />
        <Linear
          id={ids.id('haze')}
          stops={[
            [0, p.glow, 0],
            [1, dark ? p.glow : p.warm, dark ? 0.14 : 0.16],
          ]}
        />
        <Linear
          id={ids.id('far')}
          stops={[
            [0, mix(farFill, p.pale, dark ? 0.06 : 0.2)],
            [1, farFill],
          ]}
        />
        <Linear
          id={ids.id('near')}
          stops={[
            [0, mix(nearFill, p.pale, dark ? 0.08 : 0.12)],
            [1, mix(nearFill, p.ink, 0.12)],
          ]}
        />
        <Linear
          id={ids.id('steel')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, steel],
            [1, steelDeep],
          ]}
        />
        <Linear
          id={ids.id('concrete')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(concrete, p.pale, 0.12)],
            [1, concreteDeep],
          ]}
        />
        <Linear
          id={ids.id('ground')}
          stops={[
            [
              0,
              dark
                ? mix(p.body[2], p.ink, 0.35)
                : mix(p.field[2], p.warm, 0.18),
            ],
            [1, dark ? p.ink : mix(p.field[2], p.body[2], 0.3)],
          ]}
        />
        <Linear
          id={ids.id('glass')}
          stops={[
            [0, glass],
            [1, dark ? mix(p.warm, p.ink, 0.2) : mix(p.body[1], p.pale, 0.3)],
          ]}
        />
        <Linear
          id={ids.id('cloud')}
          stops={[
            [0, p.pale, dark ? 0.16 : 0.95],
            [
              1,
              dark ? p.body[0] : mix(p.pale, p.body[0], 0.18),
              dark ? 0.1 : 0.9,
            ],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, dark ? 0.55 : 0.4],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} />
        <Glow id={ids.id('soft')} blur={10} strength={1} />
      </defs>

      {stars}

      {/* The sun behind the tower's open floors, or the moon high on a dark palette. */}
      <circle cx={sun.x} cy={sun.y} r={sun.glow} fill={ids.url('sun-glow')} />
      <g filter={ids.url('glow')}>
        <circle
          cx={sun.x}
          cy={sun.y}
          r={sun.r}
          fill={ids.url('sun')}
          {...rim(dark ? p.pale : p.warm, 2, 0.45)}
        />
      </g>

      {/* Clouds drift slowly; on a dark palette they are faint. */}
      {clouds.map((c, i) => (
        <g
          key={i}
          className="bxs-drift"
          style={{ animationDelay: `${n(i * -5)}s` }}
        >
          <path
            d={blob(n(c.x), n(c.y), n(90 * c.s), n(26 * c.s), bumps())}
            fill={ids.url('cloud')}
            filter={ids.url('soft')}
          />
          <path
            d={blob(
              n(c.x + 40 * c.s),
              n(c.y - 10 * c.s),
              n(54 * c.s),
              n(22 * c.s),
              bumps()
            )}
            fill={ids.url('cloud')}
          />
        </g>
      ))}

      {/* The far skyline, a haze over it, and nearer blocks either side. */}
      <rect y={GROUND - 200} width={W} height={200} fill={ids.url('haze')} />
      <Skyline
        blocks={far}
        fill={ids.url('far')}
        windows={dark ? p.warm : mix(p.body[0], p.pale, 0.45)}
        windowOpacity={dark ? 0.4 : 0.3}
        seed={subSeed(seed, 7)}
      />
      <Skyline
        blocks={near}
        fill={ids.url('near')}
        windows={dark ? mix(p.warm, p.pale, 0.3) : mix(p.body[0], p.pale, 0.35)}
        windowOpacity={dark ? 0.75 : 0.45}
        seed={subSeed(seed, 8)}
      />

      {/* The tower going up: built floors with glass, then a bare frame. */}
      <g>
        <rect
          x={TOWER.left}
          y={GROUND - TOWER.built * TOWER.floor}
          width={TOWER.right - TOWER.left}
          height={TOWER.built * TOWER.floor}
          fill={ids.url('concrete')}
        />
        {towerWindows.map((w, i) => (
          <rect
            key={i}
            x={w.x}
            y={w.y}
            width={n((TOWER.right - TOWER.left - 24) / 4 - 16)}
            height={TOWER.floor - 26}
            rx={2}
            fill={w.lit && dark ? p.warm : ids.url('glass')}
            opacity={w.lit ? 0.95 : dark ? 0.35 : 0.8}
          />
        ))}
        {/* Columns all the way up, and the slabs. */}
        <g fill={ids.url('concrete')}>
          {columns.map(x => (
            <rect
              key={x}
              x={x}
              y={towerTop}
              width={10}
              height={GROUND - towerTop}
            />
          ))}
          {Array.from({ length: floors + 1 }, (_, f) => (
            <rect
              key={f}
              x={TOWER.left - 6}
              y={n(GROUND - f * TOWER.floor - 6)}
              width={TOWER.right - TOWER.left + 12}
              height={8}
              rx={1}
            />
          ))}
        </g>
        {/* A lit edge on each slab, and a shadow under it. */}
        <path
          d={Array.from(
            { length: floors + 1 },
            (_, f) =>
              `M${TOWER.left - 6} ${n(GROUND - f * TOWER.floor - 6)}h${TOWER.right - TOWER.left + 12}`
          ).join('')}
          stroke={p.pale}
          strokeOpacity={dark ? 0.25 : 0.8}
          strokeWidth={1.2}
        />
        <path
          d={Array.from(
            { length: TOWER.built },
            (_, i) =>
              `M${TOWER.left} ${n(GROUND - (i + 1) * TOWER.floor + 4)}h${TOWER.right - TOWER.left}`
          ).join('')}
          stroke={p.ink}
          strokeOpacity={dark ? 0.35 : 0.12}
          strokeWidth={4}
        />
        <rect
          x={TOWER.right - 26}
          y={towerTop}
          width={26}
          height={GROUND - towerTop}
          fill={p.ink}
          opacity={dark ? 0.25 : 0.08}
        />
        {/* Rebar standing up from the top columns. */}
        <path
          d={columns
            .map(
              x => `M${n(x + 3)} ${towerTop}v-16M${n(x + 7)} ${towerTop}v-12`
            )
            .join('')}
          stroke={steelDeep}
          strokeWidth={1.5}
        />
        <path
          d={`M${TOWER.left - 6} ${towerTop - 6}H${TOWER.right + 6}`}
          stroke={p.glow}
          strokeWidth={1.5}
          strokeOpacity={0.5}
        />
        {/* Scaffolding up the tower's left side, planks at each floor. */}
        <g stroke={scaffold} strokeWidth={2} fill="none" opacity={0.9}>
          <path
            d={`M${TOWER.left - 46} ${GROUND}V${towerTop + TOWER.floor}M${TOWER.left - 24} ${GROUND}V${towerTop + TOWER.floor}`}
          />
          {Array.from({ length: floors - 1 }, (_, f) => {
            const y = GROUND - (f + 1) * TOWER.floor;
            return (
              <path
                key={f}
                d={`M${TOWER.left - 50} ${y}H${TOWER.left - 6}M${TOWER.left - 46} ${y + TOWER.floor}L${TOWER.left - 24} ${y}`}
                strokeWidth={f % 2 ? 1.5 : 2}
              />
            );
          })}
        </g>
        <g fill={steelDeep}>
          {Array.from({ length: floors - 1 }, (_, f) => (
            <rect
              key={f}
              x={TOWER.left - 52}
              y={GROUND - (f + 1) * TOWER.floor - 4}
              width={48}
              height={4}
              rx={1}
            />
          ))}
        </g>
        {/* Work lamps on the open floors. */}
        {[0, 1].map(k => (
          <g key={k}>
            <circle
              cx={columns[1 + k * 2] + 5}
              cy={towerTop + TOWER.floor * (k + 1) - 12}
              r={30}
              fill={ids.url('lamp')}
              className="bxs-pulse"
              style={{ animationDelay: `${k * 1.3}s` }}
            />
            <circle
              cx={columns[1 + k * 2] + 5}
              cy={towerTop + TOWER.floor * (k + 1) - 12}
              r={3.5}
              fill={p.warm}
            />
          </g>
        ))}
      </g>

      {/* The crane: its footing, mast, jib, counter-jib and cab. */}
      <g>
        <path
          d={roundRect(MAST.left - 34, GROUND - 30, 108, 30, 3)}
          fill={ids.url('concrete')}
        />
        <g filter={ids.url('glow')}>
          <g stroke={ids.url('steel')} fill="none">
            <path d={mast.rails} strokeWidth={4.5} strokeLinecap="round" />
            <path d={mast.braces} strokeWidth={2} strokeLinejoin="round" />
            <path d={jib.rails} strokeWidth={4} strokeLinecap="round" />
            <path d={jib.braces} strokeWidth={1.8} strokeLinejoin="round" />
            <path d={counter.rails} strokeWidth={4} strokeLinecap="round" />
            <path d={counter.braces} strokeWidth={1.8} />
          </g>
          {/* The apex and its ties to each end. */}
          <path
            d={`M${MAST.left + 2} ${JIB.top}L${APEX.x} ${APEX.y}L${MAST.right - 2} ${JIB.top}`}
            stroke={ids.url('steel')}
            strokeWidth={4}
            fill="none"
            strokeLinejoin="round"
          />
          <path
            d={`M${APEX.x} ${APEX.y}L${JIB.tip - 120} ${JIB.top + 3}M${APEX.x} ${APEX.y}L${JIB.back + 8} ${JIB.top + 5}`}
            stroke={lineInk}
            strokeOpacity={0.55}
            strokeWidth={1.4}
          />
        </g>
        {/* Counterweights. */}
        <g>
          {[0, 1, 2].map(k => (
            <path
              key={k}
              d={roundRect(JIB.back + 6 + k * 22, JIB.bottom - 2, 20, 40, 2)}
              fill={concreteDeep}
              {...rim(p.glow, 1, 0.35)}
            />
          ))}
        </g>
        {/* The slewing unit and the cab, its window catching the glow. */}
        <path
          d={roundRect(MAST.left - 6, JIB.bottom - 2, 52, 14, 3)}
          fill={steelDeep}
        />
        <path
          d={roundRect(MAST.right - 2, JIB.bottom + 4, 40, 34, 6)}
          fill={ids.url('steel')}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d={roundRect(MAST.right + 18, JIB.bottom + 10, 16, 16, 3)}
          fill={dark ? p.warm : glass}
          opacity={0.9}
        />
        {/* The lamp on the apex and its halo blink together. */}
        <g className="building-site-blink">
          <circle cx={APEX.x} cy={APEX.y - 8} r={16} fill={ids.url('lamp')} />
          <circle cx={APEX.x} cy={APEX.y - 8} r={4.5} fill={p.warm} />
        </g>
        {/* The trolley on the jib. */}
        <path
          d={roundRect(TROLLEY - 14, JIB.bottom - 2, 28, 10, 2)}
          fill={steelDeep}
        />
      </g>

      {/* The hook and its beam, which the trick lifts; the cable reels in with it. */}
      <path
        className="building-site-cable"
        d={`M${TROLLEY - 3} ${JIB.bottom + 8}V${HOOK - 4}M${TROLLEY + 3} ${JIB.bottom + 8}V${HOOK - 4}`}
        stroke={lineInk}
        strokeOpacity={0.7}
        strokeWidth={1.5}
      />
      <g className="building-site-lift">
        <g>
          <path
            d={roundRect(TROLLEY - 9, HOOK - 6, 18, 16, 4)}
            fill={ids.url('steel')}
            {...rim(p.glow, 1.2, 0.6)}
          />
          <path
            d={`M${TROLLEY} ${HOOK + 10}v8q0 8 -7 8q-6 0 -6 -6`}
            stroke={steelDeep}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={`M${TROLLEY} ${HOOK + 22}L${TROLLEY - 58} ${HOOK + 58}M${TROLLEY} ${HOOK + 22}L${TROLLEY + 58} ${HOOK + 58}`}
            stroke={lineInk}
            strokeOpacity={0.6}
            strokeWidth={1.3}
          />
          <path
            d={beam(TROLLEY - 74, HOOK + 58, 148, 16)}
            fill={ids.url('steel')}
          />
          <path
            d={`M${TROLLEY - 74} ${HOOK + 58}h148`}
            stroke={p.glow}
            strokeOpacity={0.6}
            strokeWidth={1.2}
          />
          <g className="building-site-glint" opacity={0}>
            <Sparkle x={TROLLEY + 68} y={HOOK + 54} size={12} color={p.pale} />
            <Sparkle x={TROLLEY - 64} y={HOOK + 72} size={7} color={p.glow} />
          </g>
        </g>
      </g>

      {/* The ground, a fence behind the site, and what lies on it. */}
      <rect y={GROUND} width={W} height={H - GROUND} fill={ids.url('ground')} />
      <path
        d={`M0 ${GROUND}H${W}`}
        stroke={p.glow}
        strokeOpacity={dark ? 0.4 : 0.35}
        strokeWidth={1.5}
      />
      <g stroke={scaffold} strokeOpacity={0.5} strokeWidth={1.2}>
        {Array.from({ length: 30 }, (_, k) => {
          const x = n(20 + k * 48);
          if (x > MAST.left - 40 && x < MAST.right + 50) return null;
          if (x > TOWER.left - 60 && x < TOWER.right + 10) return null;
          return <path key={k} d={`M${x} ${GROUND}v-22`} />;
        })}
        <path
          d={`M0 ${GROUND - 16}H${MAST.left - 40}M${MAST.right + 50} ${GROUND - 16}H${TOWER.left - 60}M${TOWER.right + 10} ${GROUND - 16}H${W}`}
        />
      </g>

      {/* Tracks across the ground, and gravel scattered over it. */}
      <path
        d={`M-20 ${GROUND + 70}C300 ${GROUND + 40} 520 ${GROUND + 96} 820 ${GROUND + 64}S1240 ${GROUND + 40} ${W + 20} ${GROUND + 76}`}
        stroke={p.ink}
        strokeOpacity={dark ? 0.3 : 0.07}
        strokeWidth={14}
        fill="none"
      />
      <path
        d={`M-20 ${GROUND + 92}C300 ${GROUND + 62} 520 ${GROUND + 118} 820 ${GROUND + 86}S1240 ${GROUND + 62} ${W + 20} ${GROUND + 98}`}
        stroke={p.ink}
        strokeOpacity={dark ? 0.3 : 0.07}
        strokeWidth={14}
        fill="none"
      />
      <g fill={dark ? p.pale : p.ink} opacity={dark ? 0.18 : 0.14}>
        {scatter(
          subSeed(seed, 9),
          90,
          { x: 0, y: GROUND + 8, width: W, height: H - GROUND - 12 },
          { r: [0.8, 2.2], spacing: 10 }
        ).map((g, i) => (
          <circle key={i} cx={g.x} cy={g.y} r={g.r} />
        ))}
      </g>

      {/* A site cabin, its window lit. */}
      <g>
        <path d={roundRect(470, GROUND - 2, 120, 8, 2)} fill={concreteDeep} />
        <path
          d={roundRect(476, GROUND - 58, 108, 56, 4)}
          fill={
            dark ? mix(p.body[1], p.field[0], 0.4) : mix(p.pale, p.glow, 0.18)
          }
          {...rim(p.glow, 1.2, 0.5)}
        />
        <path
          d={`M470 ${GROUND - 60}h120`}
          stroke={steelDeep}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d={roundRect(492, GROUND - 46, 40, 24, 3)}
          fill={dark ? p.warm : glass}
          opacity={dark ? 0.9 : 0.85}
        />
        <path
          d={roundRect(546, GROUND - 46, 22, 44, 2)}
          fill={steelDeep}
          opacity={0.8}
        />
      </g>

      {/* A stack of beams and a pallet of blocks, low in the middle. */}
      <g>
        <path d={beam(612, GROUND + 26, 160, 14)} fill={steelDeep} />
        <path d={beam(620, GROUND + 12, 144, 14)} fill={ids.url('steel')} />
        <path d={beam(634, GROUND - 2, 124, 14)} fill={ids.url('steel')} />
        <path
          d={`M634 ${GROUND - 2}h124`}
          stroke={p.glow}
          strokeOpacity={0.55}
          strokeWidth={1.2}
        />
        <g>
          {[0, 1, 2].map(r =>
            [0, 1, 2, 3].map(c => (
              <path
                key={`${r}-${c}`}
                d={roundRect(
                  846 + c * 22 + (r % 2) * 10,
                  GROUND + 26 - r * 14,
                  20,
                  12,
                  2
                )}
                fill={pick(random(subSeed(seed, 20 + r * 4 + c)), blocks)}
                {...rim(p.glow, 1, dark ? 0.45 : 0.3)}
              />
            ))
          )}
          <path
            d={roundRect(840, GROUND + 38, 104, 6, 1)}
            fill={mix(p.warm, p.ink, 0.5)}
          />
        </g>
      </g>

      {/* A work light on its stand, throwing light up across the site. */}
      <g>
        <circle
          cx={800}
          cy={GROUND - 58}
          r={60}
          fill={ids.url('lamp')}
          className="bxs-pulse"
        />
        <path
          d={`M800 ${GROUND - 50}V${GROUND + 34}M800 ${GROUND + 34}L780 ${GROUND + 54}M800 ${GROUND + 34}L820 ${GROUND + 54}`}
          stroke={steelDeep}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <path
          d={roundRect(784, GROUND - 66, 32, 18, 4)}
          fill={steelDeep}
          {...rim(p.glow, 1, 0.5)}
        />
        <path d={roundRect(788, GROUND - 70, 24, 6, 2)} fill={p.warm} />
      </g>

      {/* Cones. */}
      {[596, 972, 1018].map((x, i) => (
        <g key={x}>
          <path
            d={`M${x - 11} ${GROUND + 44 - (i % 2) * 6}L${x - 3} ${GROUND + 16 - (i % 2) * 6}h6L${x + 11} ${GROUND + 44 - (i % 2) * 6}Z`}
            fill={mix(p.warm, '#e0603a', 0.5)}
          />
          <path
            d={`M${x - 7} ${GROUND + 32 - (i % 2) * 6}h14`}
            stroke={p.pale}
            strokeWidth={3}
          />
          <path
            d={roundRect(x - 14, GROUND + 43 - (i % 2) * 6, 28, 4, 1)}
            fill={mix(p.warm, p.ink, 0.5)}
          />
        </g>
      ))}
    </SceneFrame>
  );
}
