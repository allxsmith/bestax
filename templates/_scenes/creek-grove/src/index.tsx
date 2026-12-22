/**
 * Creek grove: a creek bending through a meadow someone is replanting. Young
 * trees stand in their guards along both banks, a footbridge crosses the
 * water, stepping stones and reeds sit in the near bend, a spade stands in
 * the turned earth beside a watering can, and birds fly over the hills. The
 * nearest sapling is the scene's hero: it carries the rim and its leaves
 * stir, as the water runs and the birds drift.
 *
 * Its default palette is `day`, and a page passes `dusk` on its dark side,
 * which brings out fireflies. The grass, the leaves and the water start from
 * colors of their own, nudged toward the palette. The seed shapes each
 * sapling's crown and places the reeds, the birds and the small lights.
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
const H = 600;

/** Where the meadow meets the hills. */
const HORIZON = 330;

/** The colors the meadow starts from, in every palette. */
const GRASS = '#7cc77f';
const LEAF = '#4fae6a';
const WATER = '#62b6e6';

/** The creek, from the far bend to the near bank. */
const CREEK =
  'M452 332C430 372 330 392 310 442C290 502 150 522 40 600H470C486 544 504 500 472 452C450 402 500 372 476 332Z';

/** The saplings: where each stands, and its size beside the nearest. */
const SAPLINGS = [
  { x: 236, y: 408, s: 0.5 },
  { x: 646, y: 392, s: 0.5 },
  { x: 150, y: 470, s: 0.72 },
  { x: 706, y: 452, s: 0.74 },
  { x: 560, y: 528, s: 1 },
] as const;

/** A sapling's crown: each puff's middle and its radius, from the stem's foot. */
const CROWN = [
  [-26, -134, 24],
  [24, -122, 22],
  [0, -150, 28],
  [-8, -124, 20],
] as const;

const MOTION = [
  '.bxs-creek-grove .creek-grove-sway{animation:creek-grove-sway 6s ease-in-out infinite;',
  'transform-box:fill-box;transform-origin:50% 100%}',
  '@keyframes creek-grove-sway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}',
  '.bxs-creek-grove .creek-grove-run{animation:creek-grove-run 4s linear infinite}',
  '@keyframes creek-grove-run{to{stroke-dashoffset:-72}}',
].join('');

/** A young tree at the origin, its foot at (0, 0): a stake, a guard, a stem and a small crown. */
function Sapling({
  crown,
  hero,
  p,
  leaf,
  delay,
}: {
  crown: readonly number[];
  hero: boolean;
  p: Palette;
  leaf: string;
  delay: number;
}) {
  const bark = mix(p.body[2], p.warm, 0.35);
  const guard = p.dark
    ? mix(p.pale, p.body[0], 0.45)
    : mix(p.pale, p.body[1], 0.25);
  return (
    <g>
      <ellipse cx={0} cy={2} rx={34} ry={6} fill={p.ink} opacity={0.18} />
      <rect
        x={16}
        y={-96}
        width={5}
        height={98}
        rx={2}
        fill={mix(p.warm, p.body[2], 0.4)}
      />
      <g className="creek-grove-sway" style={{ animationDelay: `${delay}s` }}>
        <path
          d="M0 0C-3 -50 3 -90 0 -132M0 -84C10 -96 18 -100 26 -112M0 -104C-10 -114 -16 -120 -24 -128"
          fill="none"
          stroke={bark}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {hero
          ? CROWN.map(([x, y, r], i) => (
              <circle
                key={i}
                cx={n(x + crown[i * 2])}
                cy={n(y + crown[i * 2 + 1])}
                r={r + 1}
                fill="none"
                {...rim(p.glow, 3, 0.7)}
              />
            ))
          : null}
        {CROWN.map(([x, y, r], i) => (
          <circle
            key={i}
            cx={n(x + crown[i * 2])}
            cy={n(y + crown[i * 2 + 1])}
            r={r}
            fill={i % 2 ? shade(leaf, -0.14) : leaf}
          />
        ))}
        <circle
          cx={n(-6 + crown[0])}
          cy={n(-156 + crown[1])}
          r={9}
          fill={shade(leaf, 0.25)}
          opacity={0.7}
        />
      </g>
      <path
        d="M-13 0V-70Q-13 -76 -7 -76H7Q13 -76 13 -70V0Z"
        fill={guard}
        fillOpacity={0.35}
        stroke={guard}
        strokeWidth={2}
      />
      <path
        d="M-13 -52H13M-13 -28H13M-4 -76V0M5 -76V0"
        stroke={guard}
        strokeOpacity={0.7}
        strokeWidth={1.5}
      />
      <path
        d="M13 -60H19M13 -20H19"
        stroke={mix(p.warm, p.body[2], 0.4)}
        strokeWidth={3}
      />
    </g>
  );
}

export function CreekGrove(props: SceneProps) {
  const p = paletteFor(props, 'day');
  const ids = useSceneIds('creek-grove', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'A creek bending between banks planted with young trees in guards, under a footbridge and past stepping stones and reeds, with a spade, a watering can and birds.';

  /** One of the scene's own colors in this palette: deep under a dark one. */
  const tone = (color: string) =>
    p.dark
      ? mix(mix(color, p.field[2], 0.25), p.ink, 0.42)
      : mix(color, p.glow, 0.08);
  const grass = tone(GRASS);
  const leaf = p.dark
    ? mix(mix(LEAF, p.field[2], 0.3), p.glow, 0.12)
    : mix(LEAF, p.glow, 0.1);
  const water = p.dark
    ? mix(mix(WATER, p.field[1], 0.45), p.glow, 0.15)
    : mix(WATER, p.pale, 0.15);
  const wood = mix(p.warm, p.body[2], p.dark ? 0.6 : 0.4);
  const stone = p.dark
    ? mix(p.pale, p.field[2], 0.55)
    : mix(p.pale, p.ink, 0.18);
  const tin = p.dark ? p.body[0] : p.body[1];
  const earth = mix(mix(p.warm, p.ink, 0.55), grass, 0.25);

  const crownNext = random(subSeed(seed, 1));
  const crowns = SAPLINGS.map(() =>
    [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(crownNext, -5, 5)))
  );
  const reedNext = random(subSeed(seed, 2));
  const reeds = [
    [58, 574],
    [96, 590],
    [486, 560],
    [506, 586],
  ].map(([x, y]) => ({
    x,
    y,
    blades: [0, 1, 2, 3, 4].map(k => ({
      lean: n(between(reedNext, -16, 16) + (k - 2) * 7),
      h: Math.round(between(reedNext, 46, 86)),
      head: reedNext() > 0.45,
    })),
  }));
  const birdNext = random(subSeed(seed, 3));
  const birds = [0, 1, 2].map(i => ({
    x: n(470 + i * 62 + between(birdNext, -14, 14)),
    y: n(120 + (i % 2) * 34 + between(birdNext, -12, 12)),
    s: n(between(birdNext, 0.8, 1.25)),
  }));
  const cloudNext = random(subSeed(seed, 6));
  const clouds = [0, 1, 2].map(i => ({
    x: n(120 + i * 170 + between(cloudNext, -30, 30)),
    y: n(90 + (i % 2) * 80 + between(cloudNext, -20, 20)),
    rx: n(between(cloudNext, 56, 84)),
    bumps: [0, 1, 2, 3, 4, 5, 6].map(() => n(between(cloudNext, -0.1, 0.24))),
  }));
  const lights = scatter(
    subSeed(seed, 4),
    p.dark ? 16 : 8,
    { x: 30, y: 300, width: 740, height: 250 },
    { r: [2.5, 5], spacing: 60 }
  );

  return (
    <SceneFrame
      {...props}
      name="creek-grove"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, p.dark ? 0.55 : 0.75],
            [0.4, p.warm, 0.2],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('meadow')}
          stops={[
            [0, shade(grass, p.dark ? 0.06 : 0.12)],
            [1, shade(grass, -0.16)],
          ]}
        />
        <Linear
          id={ids.id('water')}
          stops={[
            [0, shade(water, p.dark ? 0.15 : 0.3)],
            [1, shade(water, -0.12)],
          ]}
        />
        <Linear
          id={ids.id('tin')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(tin, 0.2)],
            [1, shade(tin, -0.2)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} strength={1.4} />
        <clipPath id={ids.id('creek')}>
          <path d={CREEK} />
        </clipPath>
      </defs>

      {/* The sky: stars or clouds, the sun, the birds and the hills. */}
      {p.dark ? (
        <Stars
          seed={subSeed(seed, 5)}
          count={54}
          box={{ x: 0, y: 0, width: W, height: 250 }}
          palette={p}
          options={{
            r: [0.7, 2],
            spacing: 18,
            avoid: (x, y) =>
              (x - 640) * (x - 640) + (y - 130) * (y - 130) < 70 * 70,
          }}
        />
      ) : (
        clouds.map((c, i) => (
          <g
            key={i}
            className="bxs-drift"
            style={{ animationDelay: `${i * -7}s` }}
          >
            <path
              d={blob(c.x, c.y, c.rx, n(c.rx * 0.3), c.bumps)}
              fill={p.pale}
              opacity={0.85}
            />
          </g>
        ))
      )}
      <circle
        cx={640}
        cy={130}
        r={190}
        fill={ids.url('sun')}
        className="bxs-pulse"
      />
      <circle cx={640} cy={130} r={40} fill={mix(p.warm, p.pale, 0.4)} />
      {birds.map((b, i) => (
        <g
          key={i}
          className="bxs-drift"
          style={{ animationDelay: `${i * -5}s` }}
        >
          <path
            d={`M${n(b.x - 13 * b.s)} ${b.y}Q${n(b.x - 6 * b.s)} ${n(b.y - 9 * b.s)} ${b.x} ${b.y}Q${n(b.x + 6 * b.s)} ${n(b.y - 9 * b.s)} ${n(b.x + 13 * b.s)} ${b.y}`}
            fill="none"
            stroke={p.dark ? p.pale : p.ink}
            strokeOpacity={p.dark ? 0.6 : 0.5}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      <path
        d={`M0 ${HORIZON - 30}C120 ${HORIZON - 96} 240 ${HORIZON - 70} 360 ${HORIZON - 34}S620 ${HORIZON - 100} 800 ${HORIZON - 40}V${HORIZON + 20}H0Z`}
        fill={mix(tone(GRASS), p.field[1], 0.5)}
      />
      <path
        d={`M0 ${HORIZON}C160 ${HORIZON - 44} 300 ${HORIZON - 10} 440 ${HORIZON - 4}S700 ${HORIZON - 50} 800 ${HORIZON - 8}V${HORIZON + 30}H0Z`}
        fill={mix(tone(GRASS), p.field[1], 0.22)}
      />

      {/* The meadow and the creek. */}
      <rect
        y={HORIZON}
        width={W}
        height={H - HORIZON}
        fill={ids.url('meadow')}
      />
      <path d={CREEK} fill={ids.url('water')} />
      <g clipPath={ids.url('creek')}>
        {[
          'M440 350C420 384 356 396 340 436',
          'M330 470C300 512 220 530 150 566',
          'M448 468C470 500 462 540 440 596',
          'M380 420C372 470 300 540 236 596',
        ].map((d, i) => (
          <path
            key={i}
            className="creek-grove-run"
            style={{ animationDelay: `${n(i * -1.1)}s` }}
            d={d}
            fill="none"
            stroke={p.pale}
            strokeOpacity={p.dark ? 0.3 : 0.6}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="26 46"
          />
        ))}
      </g>
      <path
        d={CREEK}
        fill="none"
        stroke={shade(grass, -0.3)}
        strokeOpacity={0.5}
        strokeWidth={3}
      />

      {/* Stepping stones. */}
      {[
        [208, 548, 28],
        [272, 534, 24],
        [338, 546, 27],
        [404, 530, 24],
      ].map(([x, y, r]) => (
        <g key={x}>
          <ellipse
            cx={x}
            cy={y + 4}
            rx={r + 4}
            ry={n(r * 0.36)}
            fill={shade(water, -0.3)}
            opacity={0.5}
          />
          <ellipse cx={x} cy={y} rx={r} ry={n(r * 0.36)} fill={stone} />
          <ellipse
            cx={x - 5}
            cy={y - 2}
            rx={n(r * 0.5)}
            ry={n(r * 0.14)}
            fill={p.pale}
            opacity={0.35}
          />
        </g>
      ))}

      {/* The far saplings, behind the bridge. */}
      {SAPLINGS.slice(0, 2).map((t, i) => (
        <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
          <Sapling
            crown={crowns[i]}
            hero={false}
            p={p}
            leaf={leaf}
            delay={n(i * -1.7)}
          />
        </g>
      ))}

      {/* The footbridge. */}
      <path
        d="M282 440Q388 398 496 430"
        fill="none"
        stroke={shade(wood, -0.3)}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <path
        d="M282 436Q388 394 496 426"
        fill="none"
        stroke={wood}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d="M300 428V396M344 414V382M388 409V377M432 411V379M476 420V388"
        stroke={shade(wood, -0.15)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d="M294 398Q388 360 482 390"
        fill="none"
        stroke={shade(wood, 0.12)}
        strokeWidth={6}
        strokeLinecap="round"
      />

      {/* The reeds. */}
      {reeds.map((reed, i) => (
        <g
          key={i}
          className="creek-grove-sway"
          style={{ animationDelay: `${n(i * -1.3)}s` }}
        >
          {reed.blades.map((b, k) => {
            const tx = n(reed.x + (k - 2) * 7 + b.lean);
            const ty = reed.y - b.h;
            return (
              <g key={k}>
                <path
                  d={`M${reed.x + (k - 2) * 7} ${reed.y}Q${reed.x + (k - 2) * 7} ${n(reed.y - b.h * 0.6)} ${tx} ${ty}`}
                  fill="none"
                  stroke={k % 2 ? shade(leaf, -0.2) : leaf}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                {b.head ? (
                  <ellipse
                    cx={tx}
                    cy={ty + 6}
                    rx={4}
                    ry={11}
                    fill={mix(wood, p.ink, 0.25)}
                  />
                ) : null}
              </g>
            );
          })}
        </g>
      ))}

      {/* The nearer saplings, the nearest last. */}
      {SAPLINGS.slice(2).map((t, i) => (
        <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
          <Sapling
            crown={crowns[i + 2]}
            hero={t.s === 1}
            p={p}
            leaf={leaf}
            delay={n(i * -2.1)}
          />
        </g>
      ))}

      {/* The spade in the turned earth, and the watering can. */}
      <g transform="translate(44 0)">
        <ellipse cx={690} cy={556} rx={62} ry={12} fill={earth} />
        <path
          d="M700 548V458"
          stroke={wood}
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path
          d="M688 458H712L708 440Q700 432 692 440Z"
          fill="none"
          stroke={wood}
          strokeWidth={6}
          strokeLinejoin="round"
        />
        <path
          d="M686 520H714V548Q700 560 686 548Z"
          fill={mix(p.pale, tin, 0.5)}
          {...rim(p.pale, 1, 0.4)}
        />
        <ellipse cx={704} cy={560} rx={30} ry={9} fill={shade(earth, -0.15)} />
        <ellipse cx={640} cy={574} rx={52} ry={7} fill={p.ink} opacity={0.18} />
        <path
          d="M660 528C690 520 692 556 662 560"
          fill="none"
          stroke={shade(tin, -0.1)}
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path d="M618 540L588 512L580 520L614 556Z" fill={shade(tin, -0.05)} />
        <path d="M576 508L592 524L584 529L571 515Z" fill={shade(tin, 0.2)} />
        <path
          d="M614 520H666V564Q666 574 656 574H624Q614 574 614 564Z"
          fill={ids.url('tin')}
          {...rim(p.pale, 1.5, 0.35)}
        />
        <rect
          x={610}
          y={515}
          width={60}
          height={9}
          rx={4}
          fill={shade(tin, 0.28)}
        />
      </g>

      {/* Small lights over the meadow. */}
      <g filter={p.dark ? ids.url('glow') : undefined}>
        {lights.map((s, i) => (
          <g
            key={i}
            className={i % 2 ? 'bxs-bob' : 'bxs-twinkle'}
            style={{ animationDelay: `${n(-s.delay)}s` }}
          >
            <Sparkle
              x={s.x}
              y={s.y}
              size={s.r}
              color={p.dark ? (s.tint > 0.4 ? p.warm : p.glow) : p.pale}
            />
          </g>
        ))}
      </g>
    </SceneFrame>
  );
}
