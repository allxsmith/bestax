/**
 * Stepping stones: a path of round stones across a stream, for a changelog,
 * where each release is one more step. The stones start at the near bank in
 * the bottom left and cross to the far shore, each one smaller with distance
 * and glowing a little more than the last, and from the last a dotted
 * footpath climbs a hill to a small flag at the top, under the first stars.
 * The path is the hero and a mascot: the flag waves, the stones' light
 * shimmers on the water, and its trick, in a SceneButton, lights the stones
 * one after another, all the way to the flag. The seed scatters the stars,
 * the ripples and the reeds.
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
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** The far waterline. */
const SHORE = 404;

/** The stones, nearest first: the middle of each one's top, and its half width. */
const STONES = [
  { x: 196, y: 592, r: 64 },
  { x: 334, y: 540, r: 53 },
  { x: 456, y: 498, r: 44 },
  { x: 560, y: 464, r: 37 },
  { x: 648, y: 438, r: 31 },
  { x: 722, y: 418, r: 26 },
] as const;

/** The top of the flag's pole, and the foot of it on the hill. */
const FLAG = { x: 986, top: 218, foot: 296 };

/** The far shore, rising to the hill on the right. */
const LAND =
  `M-10 ${SHORE}V384C200 368 380 380 560 372C700 364 800 330 880 296` +
  `C930 274 1040 276 1090 300C1140 324 1180 346 1210 352V${SHORE}` +
  `C1000 ${SHORE + 14} 820 ${SHORE + 12} 700 ${SHORE + 4}C500 ${SHORE - 6} 200 ${SHORE + 6} -10 ${SHORE}Z`;

/** The near bank, where the path starts. */
const BANK = `M-10 566C40 556 104 580 124 624C134 648 128 664 130 ${H + 10}H-10Z`;

/** The footpath from the last stone up to the flag, as points along it. */
const CLIMB = [
  [770, 398],
  [806, 384],
  [840, 366],
  [872, 348],
  [904, 330],
  [936, 314],
  [964, 302],
] as const;

const MOTION = [
  '.bxs-stepping-stones .stepping-stones-wave{transform-box:fill-box;transform-origin:left center;animation:stepping-stones-wave 3.4s ease-in-out infinite}',
  '@keyframes stepping-stones-wave{0%,100%{transform:skewY(0deg)}50%{transform:skewY(-7deg)}}',
  // The last light, the flag's, starts at 0.84s, so the run ends inside the button's 1.4s.
  '[data-trick] .bxs-stepping-stones .stepping-stones-flash{animation:stepping-stones-flash .55s ease-out both}',
  '@keyframes stepping-stones-flash{0%{opacity:0}30%{opacity:1}100%{opacity:0}}',
].join('');

export function SteppingStones(props: SceneProps) {
  const {
    seed = 1,
    label = 'A path of round stones across a stream, each one glowing a little more than the last, leading up to a small flag on a hill under the first stars.',
  } = props;
  const ids = useSceneIds('stepping-stones', props.idPrefix);
  const p = paletteFor(props, 'dusk');
  // Stars of the body color on a light sky, where pale ones would not show.
  const sky = p.dark ? p : { ...p, pale: p.body[0] };
  const land = mix(p.field[1], p.ink, p.dark ? 0.5 : 0.35);
  const rock = mix(p.body[2], p.ink, p.dark ? 0.35 : 0.2);
  // The trick's light and the flag's pole, which a light field would hide in the pale color.
  const flash = p.dark ? p.pale : p.warm;
  const pole = p.dark ? p.pale : mix(p.body[2], p.ink, 0.3);
  const lit = (i: number) => 0.2 + (0.8 * i) / (STONES.length - 1);

  const water = random(subSeed(seed, 1));
  const ripples = Array.from({ length: 30 }, () => ({
    x: n(between(water, 140, W - 60)),
    y: n(between(water, SHORE + 22, H - 16)),
    w: n(between(water, 18, 60)),
  }));
  const reed = random(subSeed(seed, 2));
  const reeds = Array.from({ length: 7 }, (_, i) => ({
    x: n(8 + i * 14 + between(reed, -4, 4)),
    tall: n(between(reed, 44, 86)),
    lean: n(between(reed, -8, 14)),
  }));

  return (
    <SceneFrame
      {...props}
      name="stepping-stones"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('water')}
          stops={[
            [0, mix(p.field[1], p.glow, 0.22)],
            [0.4, mix(p.field[1], p.glow, 0.06)],
            [1, mix(p.field[0], p.ink, p.dark ? 0.25 : 0)],
          ]}
        />
        <Linear
          id={ids.id('land')}
          stops={[
            [0, mix(land, p.glow, 0.18)],
            [1, land],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, 0.55],
            [0.5, p.glow, 0.16],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('beacon')}
          stops={[
            [0, p.warm, 0.5],
            [0.4, p.warm, 0.14],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} />
        <Glow id={ids.id('soft')} blur={2} strength={1.2} />
      </defs>

      <Stars
        seed={subSeed(seed, 3)}
        count={36}
        box={{ x: 0, y: 0, width: W, height: 300 }}
        palette={sky}
        options={{ r: [0.6, 1.6], spacing: 34 }}
      />
      <Sparkle
        x={1064}
        y={128}
        size={11}
        color={flash}
        className="bxs-twinkle"
      />

      {/* The far shore and its hill, with the flag's light on the top. */}
      <circle
        className="bxs-pulse"
        cx={FLAG.x}
        cy={FLAG.top + 20}
        r={150}
        fill={ids.url('beacon')}
      />
      <path d={LAND} fill={ids.url('land')} {...rim(p.glow, 1.5, 0.3)} />

      {/* The stream. */}
      <path
        d={`M-10 ${SHORE}C200 ${SHORE + 6} 500 ${SHORE - 6} 700 ${SHORE + 4}C820 ${SHORE + 12} 1000 ${SHORE + 14} 1210 ${SHORE}V${H + 10}H-10Z`}
        fill={ids.url('water')}
      />
      <g stroke={p.pale} strokeLinecap="round" strokeWidth={1.5}>
        {ripples.map((ripple, i) => (
          <path
            key={i}
            className={i % 3 ? undefined : 'bxs-twinkle'}
            style={i % 3 ? undefined : { animationDelay: `${n(i * 0.21)}s` }}
            d={`M${ripple.x} ${ripple.y}h${ripple.w}`}
            strokeOpacity={p.dark ? 0.16 : 0.5}
          />
        ))}
      </g>

      {/* The footpath up the hill, and the flag. */}
      <g filter={ids.url('soft')}>
        {CLIMB.map(([x, y], i) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r={n(4.4 - i * 0.3)}
            fill={mix(p.glow, p.pale, 0.3 + i * 0.08)}
          />
        ))}
      </g>
      {CLIMB.map(([x, y], i) => (
        <circle
          key={x}
          className="stepping-stones-flash"
          style={{ animationDelay: `${n(0.6 + i * 0.03)}s` }}
          cx={x}
          cy={y}
          r={n(8 - i * 0.4)}
          fill={flash}
          opacity={0}
        />
      ))}
      <rect
        x={FLAG.x - 2}
        y={FLAG.top}
        width={4}
        height={FLAG.foot - FLAG.top}
        rx={2}
        fill={pole}
      />
      <circle cx={FLAG.x} cy={FLAG.top - 2} r={4} fill={p.warm} />
      <path
        className="stepping-stones-wave"
        d={`M${FLAG.x + 2} ${FLAG.top + 4}Q${FLAG.x + 28} ${FLAG.top + 6} ${FLAG.x + 54} ${FLAG.top + 20}Q${FLAG.x + 28} ${FLAG.top + 26} ${FLAG.x + 2} ${FLAG.top + 38}Z`}
        fill={p.warm}
        {...rim(p.pale, 1.5, 0.7)}
      />
      <g
        className="stepping-stones-flash"
        style={{ animationDelay: '0.84s' }}
        opacity={0}
      >
        <circle
          cx={FLAG.x + 20}
          cy={FLAG.top + 20}
          r={60}
          fill={ids.url('beacon')}
        />
        <Sparkle x={FLAG.x + 62} y={FLAG.top - 12} size={12} color={flash} />
        <Sparkle x={FLAG.x - 30} y={FLAG.top + 6} size={9} color={p.warm} />
        <Sparkle x={FLAG.x + 40} y={FLAG.top + 56} size={8} color={flash} />
      </g>

      {/* The near bank, with its reeds. */}
      <g stroke={mix(land, p.glow, 0.3)} strokeWidth={3} strokeLinecap="round">
        {reeds.map((r, i) => (
          <path
            key={i}
            d={`M${r.x} 600Q${r.x} ${n(600 - r.tall / 2)} ${n(r.x + r.lean)} ${n(600 - r.tall)}`}
            fill="none"
          />
        ))}
      </g>
      <path d={BANK} fill={shade(land, -0.15)} {...rim(p.glow, 1.5, 0.3)} />

      {/* The stones, far to near, each with its light on the water. */}
      {STONES.map((stone, index) => index)
        .reverse()
        .map(i => {
          const stone = STONES[i];
          const ry = n(stone.r * 0.36);
          const deep = n(stone.r * 0.2);
          const top = mix(rock, p.glow, n(lit(i) * 0.7));
          return (
            <g key={i}>
              <ellipse
                className="bxs-twinkle"
                style={{ animationDelay: `${n(i * 0.6)}s` }}
                cx={stone.x}
                cy={n(stone.y + deep + ry * 0.6)}
                rx={n(stone.r * 1.7)}
                ry={n(ry * 1.7)}
                fill={ids.url('halo')}
                fillOpacity={n(lit(i))}
              />
              <ellipse
                cx={stone.x}
                cy={n(stone.y + deep + 2)}
                rx={n(stone.r * 1.16)}
                ry={n(ry * 1.2)}
                fill="none"
                stroke={p.pale}
                strokeOpacity={n(0.12 + lit(i) * 0.22)}
                strokeWidth={1.5}
              />
              <path
                d={`M${stone.x - stone.r} ${stone.y}v${deep}a${stone.r} ${ry} 0 0 0 ${stone.r * 2} 0v${-deep}Z`}
                fill={shade(rock, -0.25)}
              />
              <ellipse
                cx={stone.x}
                cy={stone.y}
                rx={stone.r}
                ry={ry}
                fill={top}
                {...rim(p.glow, 2, n(0.3 + lit(i) * 0.6))}
              />
              <ellipse
                cx={n(stone.x - stone.r * 0.16)}
                cy={n(stone.y - ry * 0.2)}
                rx={n(stone.r * 0.52)}
                ry={n(ry * 0.46)}
                fill={p.pale}
                opacity={n(lit(i) * 0.5)}
              />
              <ellipse
                className="stepping-stones-flash"
                style={{ animationDelay: `${n(i * 0.1)}s` }}
                cx={stone.x}
                cy={stone.y}
                rx={n(stone.r * 1.2)}
                ry={n(ry * 1.3)}
                fill={flash}
                opacity={0}
                filter={ids.url('glow')}
              />
            </g>
          );
        })}
    </SceneFrame>
  );
}
