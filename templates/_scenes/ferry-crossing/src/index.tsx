/**
 * Ferry crossing: a small ferry carrying parcels across a harbor after dark,
 * for a docs site whose library moves work from one side to the other. It
 * sails from the pier on the left toward the pier on the right, a lantern on
 * a pole at its bow and three lit parcels stacked on its fore deck, and their
 * light trails down the water beneath it. A far shore with a few lit windows
 * closes the harbor. The scene sits behind a centered headline, so the sky
 * above the ferry stays calm, and everything sits in the middle band a wide
 * hero crops to. The ferry bobs, the lantern pulses and the lights on the
 * water twinkle. The seed sizes the parcels and scatters the stars, the far
 * windows and the ripples.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** The waterline. */
const SEA = 404;

/** Where the ferry floats, by the middle of its waterline. */
const FERRY = { x: 724, y: SEA + 4 };

/** The two piers: where each deck ends, and where its lamp stands. */
const PIERS = [
  { from: -10, to: 214, lamp: 178 },
  { from: 1012, to: W + 10, lamp: 1048 },
] as const;

/** The far shore's ridge, low across the harbor. */
const SHORE =
  `M0 ${SEA}V${SEA - 26}C120 ${SEA - 44} 220 ${SEA - 30} 330 ${SEA - 40}` +
  `C450 ${SEA - 52} 520 ${SEA - 22} 640 ${SEA - 28}C760 ${SEA - 34} 840 ${SEA - 54} 960 ${SEA - 42}` +
  `C1060 ${SEA - 32} 1130 ${SEA - 46} ${W} ${SEA - 36}V${SEA}Z`;

/** The hull, bow to the right, drawn about the middle of its waterline. */
const HULL = 'M-104 -22H86Q104 -22 112 -30L96 4Q92 14 78 14H-84Q-98 14 -100 2Z';

export function FerryCrossing(props: SceneProps) {
  const {
    seed = 1,
    label = 'A small ferry crossing a harbor between two piers, a lantern at its bow and glowing parcels stacked on deck, their light trailing on the water.',
  } = props;
  const ids = useSceneIds('ferry-crossing', props.idPrefix);
  const p = paletteFor(props, 'night');
  // Stars of the body color on a light sky, where pale ones would not show.
  const sky = p.dark ? p : { ...p, pale: p.body[0] };
  const timber = mix(p.body[2], p.ink, p.dark ? 0.55 : 0.3);
  const hull = mix(p.body[1], p.ink, p.dark ? 0.2 : 0.1);
  const far = mix(p.field[2], p.body[1], p.dark ? 0.3 : 0.45);

  // Three parcels on the fore deck: two side by side and one on top.
  const size = random(subSeed(seed, 1));
  const left = n(between(size, 24, 30));
  const right = n(between(size, 22, 28));
  const top = n(between(size, 18, 24));
  const parcels = [
    { x: 14, y: n(-22 - left), s: left, color: p.warm },
    { x: n(16 + left), y: n(-22 - right), s: right, color: p.glow },
    {
      x: n(14 + left - top / 2),
      y: n(-22 - Math.max(left, right) - top),
      s: top,
      color: mix(p.warm, p.pale, 0.4),
    },
  ];

  // Lit windows on the far shore, and ripples on the water.
  const windows = random(subSeed(seed, 2));
  const shoreLights = Array.from({ length: 16 }, (_, i) => ({
    x: n(260 + i * 46 + between(windows, -14, 14)),
    y: n(SEA - between(windows, 8, 22)),
    warm: windows() > 0.4,
  }));
  const water = random(subSeed(seed, 3));
  const ripples = Array.from({ length: 34 }, () => ({
    x: n(between(water, 20, W - 80)),
    y: n(between(water, SEA + 14, H - 20)),
    w: n(between(water, 16, 54)),
  }));

  // The light trailing down the water under each lit thing aboard.
  const trails = [
    { x: 100, color: p.warm, long: 150, wide: 9 },
    { x: 30, color: p.warm, long: 110, wide: 12 },
    { x: 56, color: p.glow, long: 96, wide: 10 },
    { x: -52, color: p.pale, long: 60, wide: 16 },
  ];

  return (
    <SceneFrame
      {...props}
      name="ferry-crossing"
      width={W}
      height={H}
      label={label}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('sea')}
          stops={[
            [0, mix(p.field[1], p.glow, 0.14)],
            [0.5, p.field[1]],
            [1, mix(p.field[0], p.ink, p.dark ? 0.3 : 0)],
          ]}
        />
        <Linear
          id={ids.id('hull')}
          stops={[
            [0, shade(hull, 0.2)],
            [1, shade(hull, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('trail')}
          stops={[
            [0, '#ffffff', 0.85],
            [1, '#ffffff', 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.6],
            [0.35, p.warm, 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('soft')} blur={2} strength={1.2} />
        <filter
          id={ids.id('haze')}
          x="-200%"
          y="-20%"
          width="500%"
          height="140%"
        >
          <feGaussianBlur stdDeviation="3 1" />
        </filter>
        {/* As wide as the haze, which the mask would cut back to the shape. */}
        <mask
          id={ids.id('fade')}
          x="-200%"
          y="0%"
          width="500%"
          height="100%"
          maskContentUnits="objectBoundingBox"
        >
          <rect x={-2} width={5} height={1} fill={ids.url('trail')} />
        </mask>
      </defs>

      <Stars
        seed={subSeed(seed, 4)}
        count={70}
        box={{ x: 0, y: 0, width: W, height: SEA - 70 }}
        palette={sky}
        options={{ r: [0.5, 1.5], spacing: 22 }}
      />

      {/* The far shore, with a few windows lit. */}
      <path d={SHORE} fill={far} />
      {shoreLights.map((light, i) => (
        <circle
          key={i}
          className="bxs-twinkle"
          style={{ animationDelay: `${n(i * 0.41)}s` }}
          cx={light.x}
          cy={light.y}
          r={1.6}
          fill={light.warm ? p.warm : p.pale}
          fillOpacity={0.8}
        />
      ))}

      {/* The water. */}
      <rect y={SEA} width={W} height={H - SEA} fill={ids.url('sea')} />
      <g stroke={p.pale} strokeLinecap="round" strokeWidth={1.5}>
        {ripples.map((ripple, i) => (
          <path
            key={i}
            className={i % 3 ? undefined : 'bxs-twinkle'}
            style={i % 3 ? undefined : { animationDelay: `${n(i * 0.23)}s` }}
            d={`M${ripple.x} ${ripple.y}h${ripple.w}`}
            strokeOpacity={p.dark ? 0.14 : 0.5}
          />
        ))}
      </g>

      {/* The crossing, marked pier to pier. */}
      <path
        d={`M${PIERS[0].to + 16} ${SEA + 30}Q${W / 2} ${SEA + 58} ${PIERS[1].from - 16} ${SEA + 30}`}
        fill="none"
        stroke={p.glow}
        strokeOpacity={0.35}
        strokeWidth={2}
        strokeDasharray="2 12"
        strokeLinecap="round"
      />

      {/* The two piers, each with a lamp. */}
      {PIERS.map(pier => (
        <g key={pier.lamp}>
          {[0, 1, 2, 3].map(i => {
            const x = n(pier.from + 30 + ((pier.to - pier.from - 60) * i) / 3);
            return (
              <rect
                key={i}
                x={n(x - 5)}
                y={SEA - 12}
                width={10}
                height={62}
                fill={shade(timber, -0.25)}
              />
            );
          })}
          <path
            d={roundRect(pier.from, SEA - 22, pier.to - pier.from, 13, 3)}
            fill={timber}
            {...rim(p.glow, 1.5, 0.45)}
          />
          <rect
            x={pier.lamp - 2}
            y={SEA - 84}
            width={4}
            height={62}
            fill={shade(timber, 0.2)}
          />
          <circle
            className="bxs-pulse"
            cx={pier.lamp}
            cy={SEA - 88}
            r={46}
            fill={ids.url('lamp')}
          />
          <circle
            cx={pier.lamp}
            cy={SEA - 88}
            r={6}
            fill={mix(p.warm, p.pale, 0.5)}
            filter={ids.url('soft')}
          />
          <rect
            x={pier.lamp - 5}
            y={SEA + 6}
            width={10}
            height={84}
            fill={p.warm}
            opacity={0.3}
            mask={ids.url('fade')}
            filter={ids.url('haze')}
          />
        </g>
      ))}

      {/* The ferry's lights, trailing on the water. */}
      <g transform={`translate(${FERRY.x} ${FERRY.y})`}>
        {trails.map((trail, i) => (
          <rect
            key={i}
            className="bxs-twinkle"
            style={{ animationDelay: `${n(i * 0.7)}s` }}
            x={n(trail.x - trail.wide / 2)}
            y={14}
            width={trail.wide}
            height={trail.long}
            fill={trail.color}
            fillOpacity={0.55}
            mask={ids.url('fade')}
            filter={ids.url('haze')}
          />
        ))}
        <path
          d="M-112 10h-60M-126 22h-80M-108 34h-46"
          stroke={p.pale}
          strokeOpacity={p.dark ? 0.35 : 0.7}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </g>

      {/* The ferry. */}
      <g transform={`translate(${FERRY.x} ${FERRY.y})`}>
        <g className="bxs-bob">
          {/* The cabin and its funnel. */}
          <rect
            x={-58}
            y={-84}
            width={16}
            height={26}
            fill={shade(hull, -0.2)}
          />
          <rect x={-60} y={-88} width={20} height={7} rx={2} fill={p.warm} />
          <path
            d={roundRect(-86, -62, 84, 40, 7)}
            fill={shade(hull, 0.28)}
            {...rim(p.glow, 1.5, 0.6)}
          />
          {[-74, -52, -30].map(x => (
            <rect
              key={x}
              x={x}
              y={-52}
              width={15}
              height={15}
              rx={3}
              fill={mix(p.warm, p.pale, 0.55)}
              filter={ids.url('soft')}
            />
          ))}
          {/* The parcels on the fore deck. */}
          {parcels.map((parcel, i) => (
            <g key={i} filter={ids.url('soft')}>
              <rect
                x={parcel.x}
                y={parcel.y}
                width={parcel.s}
                height={parcel.s}
                rx={3}
                fill={mix(parcel.color, p.pale, 0.2)}
              />
              <path
                d={`M${n(parcel.x + parcel.s / 2)} ${parcel.y}v${parcel.s}M${parcel.x} ${n(parcel.y + parcel.s / 2)}h${parcel.s}`}
                stroke={shade(parcel.color, -0.35)}
                strokeOpacity={0.6}
                strokeWidth={2}
              />
            </g>
          ))}
          {/* The hull, with the lantern's pole behind it, and the rail along it. */}
          <rect x={98} y={-70} width={3} height={52} fill={shade(hull, 0.3)} />
          <path d={HULL} fill={ids.url('hull')} {...rim(p.glow, 2, 0.75)} />
          <path
            d="M-96 -8H92"
            stroke={p.pale}
            strokeOpacity={0.5}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* The lantern at the bow. */}
          <circle
            className="bxs-pulse"
            cx={100}
            cy={-76}
            r={40}
            fill={ids.url('lamp')}
          />
          <path
            d={roundRect(93, -86, 14, 18, 4)}
            fill={mix(p.warm, p.pale, 0.45)}
            filter={ids.url('soft')}
          />
          <path
            d="M91 -86h18M91 -68h18"
            stroke={shade(hull, -0.3)}
            strokeWidth={3}
          />
        </g>
      </g>
    </SceneFrame>
  );
}
