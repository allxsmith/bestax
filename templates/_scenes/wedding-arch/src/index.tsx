/**
 * Wedding arch: a ceremony set on a lawn by the water, seen from the back of
 * the aisle. A round arch hung with drapes and heaped with flowers stands at
 * the water's edge, and an aisle runner strewn with petals runs to it between
 * rows of chairs, each row's aisle chair tied with a posy. Beyond the arch the
 * water reaches a far shore under a soft glow. It draws no people, so it
 * suits any ceremony's page. A few petals drift down from the arch and the
 * water shimmers; it has no hero object or trick. The seed picks the
 * flowers, strews the petals and places the clouds or the stars.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  blob,
  mix,
  n,
  paletteFor,
  pick,
  polar,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
/** Where the water meets the far shore, which is where the aisle's lines meet too. */
const HORIZON = 300;
/** Where the lawn starts at the water's edge. */
const SHORE = 380;
/** The arch: its posts' feet, the centre and radius of its round top. */
const ARCH = { foot: 444, cx: 600, cy: 236, r: 92 };
/** How wide the aisle is at the frame's foot, half each side. */
const AISLE = 190;
/** Each row of chairs, by where its legs meet the lawn, from the back. */
const ROWS = [482, 516, 560, 616, 690];

/**
 * Petals drift down from the arch and fade, and the glitter on the water
 * shimmers. Each petal is placed by a group round it, so its fall, which
 * sets the inner group's transform, turns it about its own place.
 */
const MOTION = [
  '.bxs-wedding-arch .wedding-arch-fall{animation:wedding-arch-fall 7s ease-in infinite;',
  'transform-box:view-box;transform-origin:0 0}',
  '.bxs-wedding-arch .wedding-arch-shimmer{animation:wedding-arch-shimmer 5s ease-in-out infinite}',
  '@keyframes wedding-arch-fall{0%{opacity:0;transform:translate(0,-12px) rotate(0)}',
  '15%{opacity:1}100%{opacity:0;transform:translate(18px,70px) rotate(120deg)}}',
  '@keyframes wedding-arch-shimmer{0%,100%{opacity:1}50%{opacity:.4}}',
].join('');

/** How big a thing at `y` on the lawn is, against the frame's foot. */
const depth = (y: number): number => (y - HORIZON) / (H - HORIZON);

/** A blossom of five round petals round a centre, `r` its petal size. */
function Blossom({
  x,
  y,
  r,
  petal,
  middle,
  turn,
}: {
  x: number;
  y: number;
  r: number;
  petal: string;
  middle: string;
  turn: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse
          key={a}
          cx={0}
          cy={n(-r * 0.85)}
          rx={n(r * 0.68)}
          ry={n(r * 0.95)}
          transform={`rotate(${a})`}
          fill={petal}
          stroke={shade(petal, -0.2)}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      <circle r={n(r * 0.5)} fill={middle} />
    </g>
  );
}

/** A slim leaf from (0, 0) out to (0, -length). */
const leaf = (length: number, width: number): string =>
  `M0 0C${n(width * 0.6)} ${n(-length * 0.25)} ${n(width * 0.5)} ${n(-length * 0.75)} 0 ${n(-length)}` +
  `C${n(-width * 0.5)} ${n(-length * 0.75)} ${n(-width * 0.6)} ${n(-length * 0.25)} 0 0Z`;

/** A chair seen from behind, its legs on the lawn at (x, y), `s` its size. */
function Chair({
  x,
  y,
  s,
  color,
  p,
}: {
  x: number;
  y: number;
  s: number;
  color: string;
  p: Palette;
}) {
  const w = 58 * s;
  const top = y - 122 * s;
  const seat = y - 54 * s;
  return (
    <g>
      <path
        d={`M${n(x - w / 2 + 4 * s)} ${n(seat)}V${y}M${n(x + w / 2 - 4 * s)} ${n(seat)}V${y}`}
        stroke={shade(color, -0.2)}
        strokeWidth={n(4 * s)}
        strokeLinecap="round"
      />
      <path
        d={roundRect(
          n(x - w / 2 - 3 * s),
          n(seat - 4 * s),
          n(w + 6 * s),
          n(8 * s),
          n(3 * s)
        )}
        fill={shade(color, -0.12)}
      />
      <path
        d={roundRect(n(x - w / 2), n(top), n(w), n(seat - top), n(12 * s))}
        fill="none"
        stroke={color}
        strokeWidth={n(5.5 * s)}
      />
      <path
        d={`M${n(x - 10 * s)} ${n(top + 6 * s)}V${n(seat)}M${n(x + 10 * s)} ${n(top + 6 * s)}V${n(seat)}M${n(x - w / 2)} ${n(top + 26 * s)}H${n(x + w / 2)}`}
        stroke={color}
        strokeWidth={n(3 * s)}
      />
      <path
        d={`M${n(x - w / 2 + 5 * s)} ${n(top + 6 * s)}Q${x} ${n(top - 4 * s)} ${n(x + w / 2 - 5 * s)} ${n(top + 6 * s)}`}
        fill="none"
        stroke={shade(color, 0.4)}
        strokeOpacity={p.dark ? 0.6 : 0.8}
        strokeWidth={n(2 * s)}
        strokeLinecap="round"
      />
    </g>
  );
}

export function WeddingArch(props: SceneProps) {
  const {
    seed = 1,
    label = 'A flowered arch hung with drapes at the end of an aisle strewn with petals, between rows of chairs on a lawn by the water.',
  } = props;
  const ids = useSceneIds('wedding-arch', props.idPrefix);
  const p = paletteFor(props, 'day');

  const shore = p.dark
    ? mix(p.field[1], p.ink, 0.6)
    : mix(p.body[1], p.field[2], 0.4);
  const lawn = p.dark
    ? mix('#2f6b45', p.field[2], 0.4)
    : mix('#8cc98a', p.glow, 0.1);
  const leafGreen = p.dark
    ? mix('#5f9e6e', p.glow, 0.15)
    : mix('#5d9f6a', p.glow, 0.1);
  const runner = p.dark ? mix(p.pale, p.body[0], 0.12) : p.pale;
  const frame = p.dark ? mix(p.pale, p.body[0], 0.2) : p.pale;
  // Gold chairs on a dark lawn, white ones on a light lawn, so they part
  // from the grass by lightness and not by hue alone.
  const chair = p.dark
    ? mix(p.warm, p.body[2], 0.3)
    : mix(p.pale, p.body[0], 0.08);
  const ribbon = p.dark ? p.pale : p.glow;
  const line = p.dark ? p.glow : p.ink;
  const sheer = mix(p.pale, p.glow, p.dark ? 0.1 : 0.35);
  const petals = [
    mix(p.glow, p.pale, 0.35),
    p.pale,
    mix(p.body[0], p.pale, 0.35),
    mix(p.warm, p.pale, 0.4),
    p.glow,
  ];
  // Loose petals lie on the pale runner or float over the sky, so they take
  // the palette's deeper colors, never its whites.
  const loose = [
    mix(p.glow, p.body[1], 0.35),
    p.body[0],
    shade(p.warm, -0.2),
    mix(p.body[0], p.glow, 0.5),
  ];

  // The arch's flowers: heaped over its top and left shoulder, and trailing
  // down its right post.
  const bloom = random(subSeed(seed, 1));
  const onArc = [196, 212, 226, 240, 252, 264, 276, 288, 300, 314, 330].map(
    (a, i) => {
      const [x, y] = polar(ARCH.cx, ARCH.cy, ARCH.r, a);
      return { x: n(x), y: n(y), r: i % 3 === 1 ? 13 : 10 };
    }
  );
  const onPost = [250, 280, 308, 340, 372, 404].map((y, i) => ({
    x: ARCH.cx + ARCH.r + (i % 2 === 0 ? -4 : 6),
    y,
    r: 11 - i,
  }));
  const archBlossoms = [...onArc, ...onPost].map(b => ({
    ...b,
    petal: pick(bloom, petals),
    turn: n(between(bloom, 0, 72)),
  }));
  const archLeaves = [...onArc, ...onPost].flatMap((b, i) => [
    { x: b.x, y: b.y, a: n(between(bloom, -180, 180)), l: 22 + (i % 3) * 4 },
    { x: b.x, y: b.y, a: n(between(bloom, -180, 180)), l: 18 },
  ]);

  // The chairs, row by row from the back, out from the aisle on each side.
  const rows = ROWS.map(y => {
    const s = depth(y);
    const half = AISLE * s;
    const step = 72 * s;
    const seats = [0, 1, 2, 3]
      .map(k => n(half + 18 * s + 29 * s + k * step))
      .filter(dx => dx - 29 * s < 600);
    return { y, s, seats };
  });

  // Petals strewn along the runner, smaller further off.
  const strew = random(subSeed(seed, 2));
  const strewn = Array.from({ length: 46 }, () => {
    const y = between(strew, ARCH.foot + 6, H);
    const s = depth(y);
    const x = 600 + between(strew, -0.9, 0.9) * AISLE * s;
    return {
      x: n(x),
      y: n(y),
      r: n(3.2 * s + 1),
      a: n(between(strew, 0, 180)),
      color: pick(strew, loose),
    };
  });

  // Petals drifting from the arch, each on its own beat.
  const drift = random(subSeed(seed, 3));
  const falling = [520, 556, 610, 648, 684].map((x, i) => ({
    x: n(x + between(drift, -8, 8)),
    y: n(between(drift, 210, 300)),
    delay: n(i * 1.3 + between(drift, 0, 0.8)),
    color: pick(drift, loose),
  }));

  // Glitter on the water beyond the arch.
  const glint = random(subSeed(seed, 4));
  const glitter: string[] = [];
  for (let k = 0; k < 8; k++) {
    const y = HORIZON + 8 + k * 9;
    const spread = 60 + k * 40;
    for (let j = 0; j < 3; j++) {
      const x = 600 + between(glint, -spread, spread);
      const half = between(glint, 6, 12 + k * 3);
      glitter.push(`M${n(x - half)} ${y}H${n(x + half)}`);
    }
  }

  const clouds = random(subSeed(seed, 5));
  const puffs = [
    { x: 170, y: 92 },
    { x: 980, y: 70 },
    { x: 1110, y: 168 },
  ].map(c => ({
    x: n(c.x + between(clouds, -30, 30)),
    y: n(c.y + between(clouds, -12, 12)),
    w: n(between(clouds, 70, 110)),
    bumps: [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(clouds, -0.08, 0.14))),
  }));

  // Stars keep clear of the far shore and of the arch's flowers.
  const keepClear = (x: number, y: number) => {
    const dx = x - ARCH.cx;
    const dy = y - ARCH.cy;
    return y > HORIZON - 50 || dx * dx + dy * dy < 170 * 170;
  };

  const posts = `M${ARCH.cx - ARCH.r} ${ARCH.foot}V${ARCH.cy}A${ARCH.r} ${ARCH.r} 0 0 1 ${ARCH.cx + ARCH.r} ${ARCH.cy}V${ARCH.foot}`;
  const inner = `M${ARCH.cx - ARCH.r + 14} ${ARCH.foot}V${ARCH.cy}A${ARCH.r - 14} ${ARCH.r - 14} 0 0 1 ${ARCH.cx + ARCH.r - 14} ${ARCH.cy}V${ARCH.foot}`;

  return (
    <SceneFrame
      {...props}
      name="wedding-arch"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('glow')}
          stops={[
            [0, p.glow, p.dark ? 0.45 : 0.32],
            [0.5, p.glow, p.dark ? 0.14 : 0.1],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('water')}
          stops={[
            [
              0,
              p.dark
                ? mix(p.field[2], p.glow, 0.18)
                : mix(p.field[1], p.glow, 0.18),
            ],
            [
              1,
              p.dark
                ? mix(p.field[1], p.ink, 0.45)
                : mix(p.body[0], p.field[1], 0.45),
            ],
          ]}
        />
        <Linear
          id={ids.id('lawn')}
          stops={[
            [0, shade(lawn, p.dark ? -0.1 : -0.06)],
            [1, shade(lawn, p.dark ? -0.45 : -0.22)],
          ]}
        />
        <Linear
          id={ids.id('runner')}
          stops={[
            [0, shade(runner, -0.08)],
            [1, runner],
          ]}
        />
        <Linear
          id={ids.id('drape')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, sheer, 0.45],
            [0.5, sheer, 0.85],
            [1, sheer, 0.45],
          ]}
        />
        <Glow id={ids.id('soft')} blur={2.2} />
      </defs>

      {p.dark ? (
        <Stars
          seed={subSeed(seed, 6)}
          count={60}
          box={{ x: 0, y: 0, width: W, height: HORIZON }}
          palette={p}
          options={{ r: [0.5, 1.7], avoid: keepClear, spacing: 22 }}
        />
      ) : (
        puffs.map(c => (
          <path
            key={c.x}
            d={blob(c.x, c.y, c.w, n(c.w * 0.32), c.bumps)}
            fill={p.pale}
            opacity={0.75}
          />
        ))
      )}

      {/* The glow behind the arch, the far shore and the water. */}
      <ellipse cx={600} cy={HORIZON} rx={620} ry={230} fill={ids.url('glow')} />
      <path
        d={`M0 ${HORIZON}V${HORIZON - 30}Q120 ${HORIZON - 56} 250 ${HORIZON - 34}T470 ${HORIZON - 14}H760Q860 ${HORIZON - 18} 960 ${HORIZON - 40}T${W} ${HORIZON - 36}V${HORIZON}Z`}
        fill={shore}
      />
      <rect
        y={HORIZON}
        width={W}
        height={SHORE - HORIZON + 10}
        fill={ids.url('water')}
      />
      <line
        x1={0}
        y1={HORIZON}
        x2={W}
        y2={HORIZON}
        stroke={p.glow}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      <g opacity={p.dark ? 0.55 : 0.8}>
        <path
          className="wedding-arch-shimmer"
          d={glitter.join('')}
          stroke={
            p.dark ? mix(p.pale, p.glow, 0.4) : mix(p.glow, p.body[1], 0.3)
          }
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>

      {/* The lawn, and the aisle's runner on it. */}
      <path
        d={`M0 ${SHORE + 6}Q300 ${SHORE - 8} 600 ${SHORE}T${W} ${SHORE + 4}V${H}H0Z`}
        fill={ids.url('lawn')}
      />
      <path
        d={`M${n(600 - AISLE * depth(ARCH.foot))} ${ARCH.foot}H${n(600 + AISLE * depth(ARCH.foot))}L${600 + AISLE} ${H}H${600 - AISLE}Z`}
        fill={ids.url('runner')}
        {...rim(line, 1.2, p.dark ? 0.3 : 0.15)}
      />
      {strewn.map((f, i) => (
        <ellipse
          key={i}
          cx={f.x}
          cy={f.y}
          rx={f.r}
          ry={n(f.r * 0.55)}
          transform={`rotate(${f.a} ${f.x} ${f.y})`}
          fill={f.color}
          stroke={shade(f.color, -0.3)}
          strokeOpacity={0.6}
          strokeWidth={0.6}
        />
      ))}

      {/* The arch: its frame, its drapes and its flowers. */}
      <ellipse
        cx={600}
        cy={ARCH.foot + 4}
        rx={150}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.35 : 0.14}
      />
      <path
        d={posts}
        fill="none"
        stroke={p.dark ? shade(frame, -0.2) : mix(frame, p.ink, 0.3)}
        strokeWidth={14}
        strokeLinejoin="round"
      />
      <path
        d={posts}
        fill="none"
        stroke={frame}
        strokeWidth={9}
        strokeLinejoin="round"
      />
      <path
        d={inner}
        fill="none"
        stroke={frame}
        strokeWidth={3.5}
        strokeOpacity={0.85}
      />
      <path
        d={`M${ARCH.cx - ARCH.r + 6} ${ARCH.cy - 30}Q${ARCH.cx - ARCH.r - 40} ${ARCH.cy + 90} ${ARCH.cx - ARCH.r - 14} ${ARCH.foot}H${ARCH.cx - ARCH.r + 10}Q${ARCH.cx - ARCH.r - 4} ${ARCH.cy + 90} ${ARCH.cx - ARCH.r + 22} ${ARCH.cy - 20}Z`}
        fill={ids.url('drape')}
        {...rim(line, 1, p.dark ? 0.25 : 0.35)}
      />
      <path
        d={`M${ARCH.cx + ARCH.r - 6} ${ARCH.cy - 30}Q${ARCH.cx + ARCH.r + 40} ${ARCH.cy + 90} ${ARCH.cx + ARCH.r + 14} ${ARCH.foot}H${ARCH.cx + ARCH.r - 10}Q${ARCH.cx + ARCH.r + 4} ${ARCH.cy + 90} ${ARCH.cx + ARCH.r - 22} ${ARCH.cy - 20}Z`}
        fill={ids.url('drape')}
        {...rim(line, 1, p.dark ? 0.25 : 0.35)}
      />
      {[ARCH.cx - ARCH.r, ARCH.cx + ARCH.r].map(x => (
        <path
          key={x}
          d={roundRect(x - 13, ARCH.foot - 12, 26, 14, 3)}
          fill={shade(frame, p.dark ? -0.1 : -0.04)}
          {...rim(
            p.dark ? shade(frame, -0.3) : mix(frame, p.ink, 0.3),
            1.2,
            0.8
          )}
        />
      ))}
      {archLeaves.map((l, i) => (
        <path
          key={i}
          d={leaf(l.l, 11)}
          transform={`translate(${l.x} ${l.y}) rotate(${l.a})`}
          fill={leafGreen}
          stroke={shade(leafGreen, -0.3)}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      {archBlossoms.map((b, i) => (
        <Blossom
          key={i}
          x={b.x}
          y={b.y}
          r={b.r}
          petal={b.petal}
          middle={p.warm}
          turn={b.turn}
        />
      ))}

      {/* The rows of chairs, the back row first, a posy on each aisle chair. */}
      {rows.map(row => (
        <g key={row.y}>
          {row.seats.flatMap(dx =>
            [-1, 1].map(side => (
              <Chair
                key={`${side}-${dx}`}
                x={n(600 + side * dx)}
                y={row.y}
                s={row.s}
                color={chair}
                p={p}
              />
            ))
          )}
          {[-1, 1].map(side => {
            const x = n(600 + side * (row.seats[0] - 26 * row.s));
            const y = n(row.y - 112 * row.s);
            return (
              <g key={side}>
                <path
                  d={`M${x} ${y}l${n(-4 * row.s)} ${n(26 * row.s)}M${x} ${y}l${n(5 * row.s)} ${n(24 * row.s)}`}
                  stroke={ribbon}
                  strokeWidth={n(2 * row.s)}
                  strokeLinecap="round"
                />
                <path
                  d={leaf(n(18 * row.s), n(9 * row.s))}
                  transform={`translate(${x} ${y}) rotate(${side * 50})`}
                  fill={leafGreen}
                />
                <path
                  d={leaf(n(16 * row.s), n(8 * row.s))}
                  transform={`translate(${x} ${y}) rotate(${side * -40})`}
                  fill={leafGreen}
                />
                <Blossom
                  x={x}
                  y={n(y - 4 * row.s)}
                  r={n(8 * row.s)}
                  petal={petals[0]}
                  middle={p.warm}
                  turn={0}
                />
                <Blossom
                  x={n(x + side * 9 * row.s)}
                  y={n(y + 6 * row.s)}
                  r={n(6 * row.s)}
                  petal={p.pale}
                  middle={p.warm}
                  turn={36}
                />
              </g>
            );
          })}
        </g>
      ))}

      {/* Petals drifting down from the arch. */}
      <g filter={ids.url('soft')}>
        {falling.map((f, i) => (
          <g key={i} transform={`translate(${f.x} ${f.y})`}>
            <g
              className="wedding-arch-fall"
              style={{ animationDelay: `-${f.delay}s` }}
            >
              <ellipse
                rx={4.5}
                ry={2.6}
                transform="rotate(30)"
                fill={f.color}
                stroke={shade(f.color, -0.25)}
                strokeOpacity={0.5}
                strokeWidth={0.6}
              />
            </g>
          </g>
        ))}
      </g>
    </SceneFrame>
  );
}
