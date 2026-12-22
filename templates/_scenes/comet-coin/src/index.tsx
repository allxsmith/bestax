/**
 * Comet coin: a coin crossing the sky like a comet, for an exchange's home
 * page. The coin carries a mark of its own, a small comet, and a ring round
 * it like a planet's, tipped over. A long tail streams away behind it to the
 * lower left, bright at the coin and thinning to nothing, with sparks strewn
 * along it, and curtains of light hang across the sky above. The coin is the
 * scene's hero and a mascot: it bobs, its halo swells, the curtains sway and
 * the sparks twinkle, and its trick, in a SceneButton, spins it once on its
 * edge with a flash. It sits right of the middle, the tail filling the left.
 * The seed hangs the curtains and scatters the stars and the sparks.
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

const W = 840;
const H = 600;

/** The coin: where it flies and how big it is. */
const COIN = { x: 520, y: 262, r: 96 };

/** Where the tail thins to nothing. */
const TIP: Point = [-40, 640];

const MOTION = [
  '.bxs-comet-coin .comet-coin-spin,.bxs-comet-coin .comet-coin-flash',
  '{transform-box:fill-box;transform-origin:center}',
  '.bxs-comet-coin .comet-coin-sway{animation:comet-coin-sway 11s ease-in-out infinite}',
  '@keyframes comet-coin-sway{0%,100%{transform:translateX(0)}50%{transform:translateX(18px)}}',
  '.bxs-comet-coin .comet-coin-stream{animation:comet-coin-stream 2.4s linear infinite}',
  '@keyframes comet-coin-stream{0%{stroke-dashoffset:120}100%{stroke-dashoffset:0}}',
  '[data-trick] .bxs-comet-coin .comet-coin-spin',
  '{animation:comet-coin-spin 1.4s cubic-bezier(.45,0,.25,1)}',
  '@keyframes comet-coin-spin{0%,100%{transform:scaleX(1)}25%{transform:scaleX(.06)}',
  '50%{transform:scaleX(1)}75%{transform:scaleX(.06)}}',
  '[data-trick] .bxs-comet-coin .comet-coin-flash{animation:comet-coin-flash 1.4s ease-out}',
  '@keyframes comet-coin-flash{0%{opacity:0;transform:scale(.4)}30%{opacity:1}',
  '100%{opacity:0;transform:scale(1.25)}}',
].join('');

/** How far (x, y) lies from the line the tail runs along, and how far down it. */
function alongTail(x: number, y: number) {
  const dx = TIP[0] - COIN.x;
  const dy = TIP[1] - COIN.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const px = x - COIN.x;
  const py = y - COIN.y;
  const along = (px * dx + py * dy) / length;
  const across = (px * dy - py * dx) / length;
  return { along: along / length, across: across < 0 ? -across : across };
}

export function CometCoin(props: SceneProps) {
  const {
    seed = 1,
    label = 'A glowing coin with a ring round it like a planet, trailing a long tail of sparks across a sky hung with curtains of light.',
  } = props;
  const ids = useSceneIds('comet-coin', props.idPrefix);
  const p = paletteFor(props, 'aurora');
  const sky = p.dark ? p : { ...p, pale: p.body[0], warm: p.body[1] };
  const metal = mix(p.warm, '#f2a93b', 0.35);
  const mark = mix(shade(metal, -0.45), p.ink, 0.15);

  // Curtains of light: wavy bands hung from the top of the sky.
  const hang = random(subSeed(seed, 1));
  const curtains = [0, 1, 2, 3].map(i => {
    const x = 60 + i * 215 + between(hang, -40, 40);
    const depth = between(hang, 250, 380);
    const lean = between(hang, -50, 50);
    const wide = between(hang, 70, 120);
    const side = (offset: number): Point[] =>
      [0, 1, 2, 3, 4].map(k => [
        x + offset + (lean * k) / 4 + (k % 2 ? 16 : -12),
        -30 + (depth * k) / 4,
      ]);
    const down = side(0);
    const up = side(wide).reverse();
    return {
      d: `${smooth(down)}L${n(up[0][0])} ${n(up[0][1])}${smooth(up).replace(/^M[^C]*/, '')}Z`,
      tint: i % 2,
    };
  });

  // Sparks strewn along the tail, nearer its middle the further down it they lie.
  const sparks = scatter(
    subSeed(seed, 2),
    70,
    { x: 0, y: 200, width: 520, height: 400 },
    {
      r: [1.2, 3.6],
      spacing: 22,
      avoid: (x, y) => {
        const t = alongTail(x, y);
        return (
          t.along < 0.16 || t.along > 0.96 || t.across > 96 * (1 - t.along)
        );
      },
    }
  );

  const awayFromCoin = (x: number, y: number) => {
    const dx = x - COIN.x;
    const dy = y - COIN.y;
    return dx * dx + dy * dy < 210 * 210 || alongTail(x, y).across < 60;
  };

  // The tail: a round head behind the coin, which its spin uncovers, and a
  // point at its tip.
  const tail = (half: number) =>
    `M${n(COIN.x - half * 0.74)} ${n(COIN.y - half * 0.67)}` +
    `Q${n(COIN.x - 260)} ${n(COIN.y + 120)} ${TIP[0]} ${TIP[1]}` +
    `Q${n(COIN.x - 150)} ${n(COIN.y + 250)} ${n(COIN.x + half * 0.74)} ${n(COIN.y + half * 0.67)}` +
    `A${n(half)} ${n(half)} 0 0 0 ${n(COIN.x - half * 0.74)} ${n(COIN.y - half * 0.67)}Z`;

  return (
    <SceneFrame
      {...props}
      name="comet-coin"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('curtain-a')}
          stops={[
            [0, p.glow, 0],
            [0.45, p.glow, p.dark ? 0.34 : 0.3],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('curtain-b')}
          stops={[
            [0, p.body[0], 0],
            [0.5, p.body[0], p.dark ? 0.42 : 0.26],
            [1, p.body[0], 0],
          ]}
        />
        <Linear
          id={ids.id('tail')}
          from={[1, 0]}
          to={[0, 1]}
          stops={[
            [0, p.glow, p.dark ? 0.6 : 0.55],
            [0.5, p.glow, 0.2],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('core')}
          from={[1, 0]}
          to={[0, 1]}
          stops={[
            [0, p.dark ? p.pale : p.warm, 0.7],
            [0.55, p.warm, 0.2],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.warm, 0.55],
            [0.5, p.glow, 0.2],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('face')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, shade(metal, 0.45)],
            [0.5, metal],
            [1, shade(metal, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('edge')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, shade(metal, -0.15)],
            [1, shade(metal, -0.55)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} />
        <Glow id={ids.id('soft')} blur={2} strength={1.2} />
        <filter
          id={ids.id('blur')}
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation={14} />
        </filter>
        <filter
          id={ids.id('haze')}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feGaussianBlur stdDeviation={9} />
        </filter>
        <clipPath id={ids.id('front')}>
          <rect x={-220} y={0} width={440} height={90} />
        </clipPath>
      </defs>

      {/* Curtains of light across the sky. */}
      <g filter={ids.url('blur')}>
        {curtains.map((c, i) => (
          <path
            key={i}
            className="comet-coin-sway"
            style={{ animationDelay: `${n(-i * 2.6)}s` }}
            d={c.d}
            fill={ids.url(c.tint ? 'curtain-b' : 'curtain-a')}
          />
        ))}
      </g>

      <Stars
        seed={subSeed(seed, 3)}
        count={70}
        box={{ x: 0, y: 0, width: W, height: H }}
        palette={sky}
        options={{ r: [0.6, 1.9], spacing: 26, avoid: awayFromCoin }}
      />

      {/* The tail, its bright core and the sparks along it. */}
      <path
        d={tail(COIN.r * 0.98)}
        fill={ids.url('tail')}
        filter={ids.url('soft')}
      />
      <path
        d={tail(COIN.r * 0.5)}
        fill={ids.url('core')}
        filter={ids.url('haze')}
      />
      <g
        fill="none"
        stroke={p.pale}
        strokeLinecap="round"
        strokeDasharray="34 86"
        opacity={p.dark ? 0.5 : 0.8}
      >
        {[-0.55, 0.1, 0.6].map((k, i) => (
          <path
            key={k}
            className="comet-coin-stream"
            style={{ animationDelay: `${n(-i * 0.8)}s` }}
            d={`M${n(COIN.x - 60 - k * 50)} ${n(COIN.y + 60 - k * 56)}Q${n(COIN.x - 250 - k * 30)} ${n(COIN.y + 190 - k * 40)} ${n(TIP[0] + 90)} ${n(TIP[1] - 70)}`}
            strokeWidth={n(2.4 - i * 0.4)}
          />
        ))}
      </g>
      <g>
        {sparks.map((s, i) =>
          s.r > 2.9 ? (
            <Sparkle
              key={i}
              x={s.x}
              y={s.y}
              size={s.r * 2.6}
              color={s.tint > 0.5 ? p.warm : p.dark ? p.pale : p.glow}
              className="bxs-twinkle"
              delay={s.delay}
            />
          ) : (
            <circle
              key={i}
              className={i % 2 ? 'bxs-twinkle' : undefined}
              style={i % 2 ? { animationDelay: `${s.delay}s` } : undefined}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={s.tint > 0.5 ? p.warm : p.glow}
              fillOpacity={n(0.55 + s.tint * 0.45)}
            />
          )
        )}
      </g>

      {/* The coin, with its halo and its ring. */}
      <circle
        className="bxs-pulse"
        cx={COIN.x}
        cy={COIN.y}
        r={210}
        fill={ids.url('halo')}
      />
      <g className="comet-coin-flash" opacity={0}>
        <circle
          cx={COIN.x}
          cy={COIN.y}
          r={190}
          fill="none"
          stroke={p.dark ? p.pale : p.glow}
          strokeWidth={5}
          filter={ids.url('glow')}
        />
      </g>
      <g className="bxs-bob">
        <g transform={`translate(${COIN.x} ${COIN.y}) rotate(-20)`}>
          <g fill="none" stroke={p.glow} filter={ids.url('soft')}>
            <ellipse rx={176} ry={46} strokeWidth={7} strokeOpacity={0.85} />
            <ellipse rx={148} ry={36} strokeWidth={2} strokeOpacity={0.55} />
          </g>
        </g>
        <g className="comet-coin-spin">
          <circle
            cx={COIN.x + 5}
            cy={COIN.y + 7}
            r={COIN.r}
            fill={ids.url('edge')}
          />
          <circle
            cx={COIN.x}
            cy={COIN.y}
            r={COIN.r}
            fill={ids.url('face')}
            {...rim(p.pale, 2.5, 0.8)}
          />
          <circle
            cx={COIN.x}
            cy={COIN.y}
            r={COIN.r - 14}
            fill="none"
            stroke={mark}
            strokeOpacity={0.45}
            strokeWidth={3}
            strokeDasharray="2 9"
            strokeLinecap="round"
          />
          {/* Its mark: a small comet, a head and three streaks behind it. */}
          <g
            transform={`translate(${COIN.x} ${COIN.y})`}
            fill="none"
            stroke={mark}
            strokeLinecap="round"
          >
            <circle cx={20} cy={-18} r={19} fill={mark} stroke="none" />
            <path d="M-2 -6L-44 32" strokeWidth={9} />
            <path d="M14 10L-18 44" strokeWidth={7} />
            <path d="M-12 -24L-44 4" strokeWidth={7} />
          </g>
          <path
            d={`M${COIN.x - 70} ${COIN.y - 28}A76 76 0 0 1 ${COIN.x - 16} ${COIN.y - 74}`}
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.75}
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>
        <g transform={`translate(${COIN.x} ${COIN.y}) rotate(-20)`}>
          <g
            clipPath={ids.url('front')}
            fill="none"
            stroke={p.glow}
            filter={ids.url('soft')}
          >
            <ellipse rx={176} ry={46} strokeWidth={7} />
            <ellipse rx={148} ry={36} strokeWidth={2} strokeOpacity={0.8} />
          </g>
        </g>
      </g>
    </SceneFrame>
  );
}
