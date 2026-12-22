/**
 * Home street: homes along a street that curves away to the right between
 * low hills. The nearest home has its door aglow and a sign with a key
 * hanging off its corner; a smaller home sits up the hill on each side, and
 * one far along the curve. Trees and street lamps line the way, on the grass
 * beside the street. Wide, two to one, for a picture shown at its own size,
 * as a listings page shows a home under its search. At rest the lamps glow and
 * the door's light breathes; its trick, in a SceneButton, lights the windows
 * still dark house by house along the street, and they stay lit until it
 * ends. The seed tints the walls, lights the windows on a dark palette and
 * places the clouds or the stars.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  TRICK_MS,
  between,
  blob,
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 600;

const MOTION = [
  '.bxs-home-street .home-street-breathe{animation:home-street-breathe 4s ease-in-out infinite}',
  '@keyframes home-street-breathe{0%,100%{opacity:.85}50%{opacity:.55}}',
  '[data-trick] .bxs-home-street .home-street-light{animation:home-street-light 1s ease-out both}',
  '@keyframes home-street-light{0%{opacity:0}25%,88%{opacity:1}100%{opacity:0}}',
].join('');

/**
 * A trick light's timing: it comes on `delay` seconds in and stays on until
 * the trick ends, with every window it lights.
 */
const lightTiming = (delay: number) => ({
  animationDelay: `${n(delay)}s`,
  animationDuration: `${n(TRICK_MS / 1000 - delay)}s`,
});

/** A home's walls are 300 wide and 200 tall in its own units; `side` is how far its side wall shows. */
interface Home {
  x: number;
  base: number;
  scale: number;
  side: number;
  wall: string;
  roof: string;
  door: string;
  hero?: boolean;
  /** Which of its four windows are lit on a dark palette. */
  lit: boolean[];
  /** When the trick reaches it. */
  turn: number;
}

function House({
  home,
  p,
  ids,
  windowFill,
}: {
  home: Home;
  p: Palette;
  ids: SceneIds;
  windowFill: string;
}) {
  const { wall, roof, side, hero } = home;
  const dark = p.dark;
  const s = home.scale;
  const wallShade = mix(wall, p.ink, dark ? 0.3 : 0.18);
  const roofLit = mix(roof, p.pale, dark ? 0.06 : 0.14);
  const windows = [
    [44, 30],
    [192, 30],
    [44, 112],
    [192, 112],
  ];
  const lit = (i: number) => dark && home.lit[i];
  return (
    <g
      transform={`translate(${n(home.x)} ${n(home.base - 200 * s)}) scale(${n(s)})`}
    >
      {/* Its shadow on the grass. */}
      <ellipse
        cx={170}
        cy={204}
        rx={200}
        ry={14}
        fill={p.ink}
        opacity={dark ? 0.3 : 0.12}
      />
      {/* The side wall and the roof's side, receding. */}
      {side > 0 ? (
        <g>
          <path
            d={`M300 0L${300 + side} ${-side * 0.3}V${200 - side * 0.12}L300 200Z`}
            fill={wallShade}
          />
          <path
            d={`M150 -132L${150 + side} ${-132 - side * 0.3}L${324 + side} ${-side * 0.3}L324 0Z`}
            fill={mix(roof, p.ink, 0.25)}
          />
        </g>
      ) : null}
      {/* The front wall. */}
      <path d={roundRect(0, 0, 300, 200, 3)} fill={wall} />
      <path d="M0 0H300" stroke={p.ink} strokeOpacity={0.15} strokeWidth={10} />
      {/* The gable, its round window, and a chimney. */}
      <path d={roundRect(234, -126, 30, 90, 2)} fill={mix(roof, wall, 0.4)} />
      <path d={roundRect(229, -134, 40, 11, 3)} fill={mix(roof, p.ink, 0.2)} />
      <path d="M-24 4L150 -132L324 4Z" fill={roof} />
      <path d="M-24 4L150 -132L162 -122L-6 8Z" fill={roofLit} />
      <path
        d="M0 0L150 -114L300 0Z"
        fill={mix(wall, p.pale, dark ? 0.02 : 0.1)}
      />
      <circle cx={150} cy={-48} r={20} fill={lit(0) ? p.warm : windowFill} />
      {lit(0) ? null : (
        <g
          className="home-street-light"
          style={lightTiming(home.turn)}
          opacity={0}
        >
          <circle cx={150} cy={-48} r={20} fill={p.warm} />
        </g>
      )}
      <circle
        cx={150}
        cy={-48}
        r={20}
        fill="none"
        stroke={p.pale}
        strokeOpacity={dark ? 0.4 : 0.9}
        strokeWidth={4}
      />
      <path
        d="M-24 4L150 -132L324 4"
        fill="none"
        {...rim(p.glow, 2.5, hero ? 0.6 : 0.4)}
      />
      {/* Windows: lit or glazed, with frames and sills. The trick's light sits under the frame. */}
      {windows.map(([wx, wy], i) => (
        <g key={i}>
          {lit(i) ? (
            <rect
              x={wx - 10}
              y={wy - 10}
              width={84}
              height={84}
              rx={10}
              fill={ids.url('window-glow')}
            />
          ) : null}
          <rect
            x={wx}
            y={wy}
            width={64}
            height={62}
            rx={4}
            fill={lit(i) ? p.warm : windowFill}
          />
          {lit(i) ? null : (
            <g
              className="home-street-light"
              style={lightTiming(home.turn + i * 0.05)}
              opacity={0}
            >
              <rect
                x={wx - 10}
                y={wy - 10}
                width={84}
                height={84}
                rx={10}
                fill={ids.url('window-glow')}
              />
              <rect x={wx} y={wy} width={64} height={62} rx={4} fill={p.warm} />
            </g>
          )}
          <path
            d={`M${wx + 32} ${wy}V${wy + 62}M${wx} ${wy + 31}H${wx + 64}`}
            stroke={p.pale}
            strokeOpacity={dark ? 0.35 : 0.9}
            strokeWidth={4}
          />
          <rect
            x={wx}
            y={wy}
            width={64}
            height={62}
            rx={4}
            fill="none"
            stroke={p.pale}
            strokeOpacity={dark ? 0.4 : 0.95}
            strokeWidth={5}
          />
          {!dark ? (
            <path
              d={`M${wx + 8} ${wy + 26}L${wx + 26} ${wy + 6}`}
              stroke={p.pale}
              strokeOpacity={0.7}
              strokeWidth={4}
              strokeLinecap="round"
            />
          ) : null}
          <path
            d={roundRect(wx - 6, wy + 62, 76, 7, 2)}
            fill={mix(wall, p.pale, 0.35)}
          />
        </g>
      ))}
      {/* The door: aglow on the hero home, with a lamp over it. */}
      {hero ? (
        <g>
          <ellipse
            cx={150}
            cy={150}
            rx={70}
            ry={80}
            fill={ids.url('door-glow')}
            className="home-street-breathe"
          />
          <path
            d="M122 200V138A28 28 0 0 1 178 138V200Z"
            fill={ids.url('door')}
          />
          <path
            d="M122 200V138A28 28 0 0 1 178 138V200"
            fill="none"
            {...rim(p.warm, 2.5, 0.8)}
          />
          <circle cx={168} cy={170} r={3.5} fill={p.ink} opacity={0.5} />
          <circle cx={150} cy={98} r={6} fill={p.warm} />
          <circle cx={150} cy={98} r={16} fill={ids.url('door-glow')} />
        </g>
      ) : (
        <g>
          <path d="M124 200V142A26 26 0 0 1 176 142V200Z" fill={home.door} />
          <circle cx={166} cy={172} r={3} fill={p.warm} />
        </g>
      )}
      {/* Steps. */}
      <path d={roundRect(108, 198, 84, 8, 2)} fill={mix(wall, p.pale, 0.4)} />
      <path d={roundRect(98, 205, 104, 8, 2)} fill={mix(wall, p.ink, 0.1)} />
      {/* The sign with a key, hanging from a bracket off the front corner. */}
      {hero ? (
        <g>
          <path
            d={roundRect(294, 50, 10, 24, 2)}
            fill={mix(p.ink, p.body[1], 0.3)}
          />
          <path
            d="M300 60H372M304 70L326 60"
            stroke={mix(p.ink, p.body[1], 0.3)}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <path
            d="M326 60V74M360 60V74"
            stroke={mix(p.ink, p.body[1], 0.3)}
            strokeWidth={2}
          />
          <path
            d={roundRect(316, 74, 54, 34, 5)}
            fill={ids.url('sign')}
            {...rim(p.glow, 1.5, 0.6)}
          />
          <circle
            cx={332}
            cy={91}
            r={7}
            fill="none"
            stroke={p.warm}
            strokeWidth={3.5}
          />
          <path
            d="M339 91H361M354 91V98M359 91V97"
            stroke={p.warm}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        </g>
      ) : null}
    </g>
  );
}

function Tree({
  x,
  base,
  scale,
  leaf,
  trunk,
  edge,
  seed,
}: {
  x: number;
  base: number;
  scale: number;
  leaf: string;
  trunk: string;
  edge: string;
  seed: number;
}) {
  const next = random(seed);
  const s = scale;
  const bumps = () =>
    [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(next, -0.08, 0.14)));
  const top = base - 92 * s;
  return (
    <g>
      <ellipse
        cx={n(x)}
        cy={n(base + 2)}
        rx={n(34 * s)}
        ry={n(6 * s)}
        fill={trunk}
        opacity={0.14}
      />
      <path
        d={roundRect(x - 5 * s, base - 50 * s, 10 * s, 52 * s, 4 * s)}
        fill={trunk}
      />
      <path d={blob(n(x), n(top), n(40 * s), n(46 * s), bumps())} fill={leaf} />
      <path
        d={blob(n(x - 10 * s), n(top - 10 * s), n(26 * s), n(28 * s), bumps())}
        fill={mix(leaf, edge, 0.18)}
        opacity={0.6}
      />
      <path
        d={`M${n(x - 30 * s)} ${n(top - 22 * s)}Q${n(x)} ${n(top - 52 * s)} ${n(x + 28 * s)} ${n(top - 26 * s)}`}
        fill="none"
        {...rim(edge, 1.5, 0.4)}
      />
    </g>
  );
}

function Bush({
  x,
  base,
  r,
  fill,
  edge,
  seed,
}: {
  x: number;
  base: number;
  r: number;
  fill: string;
  edge: string;
  seed: number;
}) {
  const next = random(seed);
  const bumps = [0, 1, 2, 3, 4, 5, 6, 7].map(() =>
    n(between(next, -0.06, 0.12))
  );
  return (
    <g>
      <path d={blob(x, n(base - r * 0.6), r, n(r * 0.72), bumps)} fill={fill} />
      <path
        d={`M${n(x - r * 0.6)} ${n(base - r * 1.02)}Q${x} ${n(base - r * 1.42)} ${n(x + r * 0.6)} ${n(base - r * 1.02)}`}
        fill="none"
        {...rim(edge, 1.2, 0.35)}
      />
    </g>
  );
}

function Lamp({
  x,
  base,
  height,
  p,
  ids,
}: {
  x: number;
  base: number;
  height: number;
  p: Palette;
  ids: SceneIds;
}) {
  return (
    <g>
      <circle
        cx={x}
        cy={base - height}
        r={p.dark ? 46 : 24}
        fill={ids.url('lamp')}
        className="home-street-breathe"
      />
      <path
        d={`M${x} ${base}V${base - height + 8}`}
        stroke={mix(p.ink, p.body[1], 0.35)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={roundRect(x - 9, base - height - 6, 18, 16, 5)}
        fill={p.warm}
        {...rim(p.pale, 1, 0.5)}
      />
      <path
        d={`M${x - 12} ${base - height - 8}h24`}
        stroke={mix(p.ink, p.body[1], 0.35)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </g>
  );
}

export function HomeStreet(props: SceneProps) {
  const {
    seed = 1,
    label = 'Homes along a street that curves away between low hills, the nearest one with its door aglow and a key sign hanging by it, among trees and street lamps.',
  } = props;
  const ids = useSceneIds('home-street', props.idPrefix);
  const p: Palette = paletteFor(props, 'day');
  const dark = p.dark;

  // Grass and leaves start from greens of their own, nudged toward the palette.
  const grass = dark
    ? mix(mix('#7fbf72', p.glow, 0.2), p.ink, 0.62)
    : mix('#a6d68c', p.glow, 0.12);
  const grassDeep = dark
    ? mix(grass, p.ink, 0.3)
    : mix('#7fbd6f', p.glow, 0.12);
  const hillFar = dark
    ? mix(p.field[2], p.body[2], 0.5)
    : mix(p.field[2], mix('#9fcbbd', p.glow, 0.2), 0.7);
  const hillMid = dark
    ? mix(p.body[2], p.ink, 0.35)
    : mix('#9cc9b0', p.glow, 0.15);
  const leaf = dark
    ? mix(mix('#5fae64', p.glow, 0.15), p.ink, 0.55)
    : mix('#66b363', p.glow, 0.12);
  const trunk = dark ? mix(p.ink, p.body[2], 0.3) : mix(p.warm, p.ink, 0.6);
  const street = dark
    ? mix(p.body[2], p.field[1], 0.4)
    : mix(p.field[2], p.warm, 0.22);
  const windowFill = dark
    ? mix(p.ink, p.body[1], 0.4)
    : mix(p.body[0], p.pale, 0.62);

  // Walls and roofs, tinted from the palette and picked by the seed.
  const next = random(subSeed(seed, 1));
  const walls = [
    mix(p.body[0], p.pale, dark ? 0.15 : 0.5),
    mix(p.glow, p.pale, dark ? 0.1 : 0.62),
    mix(p.warm, p.pale, dark ? 0.1 : 0.45),
    mix(p.warm, p.body[2], dark ? 0.35 : 0.2),
  ].map(c => (dark ? mix(c, p.field[0], 0.55) : c));
  const roofs = [
    mix(p.body[2], p.ink, 0.25),
    mix(p.warm, p.ink, 0.5),
    mix(p.glow, p.ink, 0.55),
  ];
  const litNext = random(subSeed(seed, 2));
  const lights = () => [0, 1, 2, 3].map(() => litNext() < 0.55);
  // A seeded shuffle, so no two homes share a wall.
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const [wallA, wallB, wallC, wallD] = order.map(i => walls[i]);
  const roofPick = pick(next, [0, 1, 2]);
  const homes: Home[] = [
    {
      x: 1052,
      base: 300,
      scale: 0.3,
      side: 26,
      wall: wallD,
      roof: roofs[1],
      door: roofs[0],
      lit: lights(),
      turn: 0.45,
    },
    {
      x: 70,
      base: 360,
      scale: 0.55,
      side: 0,
      wall: wallA,
      roof: roofs[0],
      door: roofs[2],
      lit: lights(),
      turn: 0,
    },
    {
      x: 808,
      base: 368,
      scale: 0.6,
      side: 34,
      wall: wallC,
      roof: roofs[1],
      door: roofs[0],
      lit: lights(),
      turn: 0.3,
    },
    {
      x: 390,
      base: 430,
      scale: 0.96,
      side: 30,
      wall: wallB,
      roof: roofs[roofPick],
      door: roofs[0],
      hero: true,
      lit: lights(),
      turn: 0.15,
    },
  ];

  const sky = dark ? { x: 960, y: 110, r: 24 } : { x: 950, y: 120, r: 36 };
  const cloudNext = random(subSeed(seed, 3));
  const bumps = () =>
    [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(cloudNext, -0.12, 0.18)));

  return (
    <SceneFrame
      {...props}
      name="home-street"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sky-glow')}
          stops={[
            [0, dark ? p.pale : p.warm, dark ? 0.28 : 0.5],
            [0.4, p.warm, dark ? 0.08 : 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('orb')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={
            dark
              ? [
                  [0, p.pale],
                  [1, mix(p.pale, p.warm, 0.4)],
                ]
              : [
                  [0, mix(p.warm, p.pale, 0.75)],
                  [1, mix(p.warm, p.pale, 0.35)],
                ]
          }
        />
        <Linear
          id={ids.id('hill-far')}
          stops={[
            [0, hillFar],
            [1, mix(hillFar, grass, 0.4)],
          ]}
        />
        <Linear
          id={ids.id('hill-mid')}
          stops={[
            [0, hillMid],
            [1, mix(hillMid, grassDeep, 0.5)],
          ]}
        />
        <Linear
          id={ids.id('grass')}
          stops={[
            [0, grass],
            [1, grassDeep],
          ]}
        />
        <Linear
          id={ids.id('street')}
          stops={[
            [0, mix(street, p.pale, 0.15)],
            [1, street],
          ]}
        />
        <Radial
          id={ids.id('door-glow')}
          stops={[
            [0, p.warm, dark ? 0.75 : 0.5],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('window-glow')}
          stops={[
            [0, p.warm, 0.4],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, dark ? 0.6 : 0.35],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('door')}
          stops={[
            [0, mix(p.warm, p.pale, 0.45)],
            [1, p.warm],
          ]}
        />
        <Linear
          id={ids.id('sign')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, mix(p.body[0], p.pale, 0.1)],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('cloud')}
          stops={[
            [0, p.pale, 0.95],
            [1, mix(p.pale, p.body[0], 0.15), 0.85],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} />
        <Glow id={ids.id('soft')} blur={6} strength={1} />
      </defs>

      {dark ? (
        <Stars
          seed={subSeed(seed, 4)}
          count={70}
          box={{ x: 0, y: 0, width: W, height: 250 }}
          palette={p}
          options={{
            r: [0.5, 1.6],
            spacing: 16,
            avoid: (x, y) =>
              (x - sky.x) * (x - sky.x) + (y - sky.y) * (y - sky.y) < 70 * 70,
          }}
        />
      ) : (
        <g>
          {[
            [250, 92, 1],
            [640, 56, 0.6],
          ].map(([x, y, s], i) => (
            <g
              key={i}
              className="bxs-drift"
              style={{ animationDelay: `${i * -7}s` }}
            >
              <path
                d={blob(
                  n(x + between(cloudNext, -30, 30)),
                  y,
                  n(90 * s),
                  n(22 * s),
                  bumps()
                )}
                fill={ids.url('cloud')}
                filter={ids.url('soft')}
              />
            </g>
          ))}
          <path
            d="M872 98q9 -8 18 0q9 -8 18 0M912 76q7 -6 14 0q7 -6 14 0M946 112q6 -5 12 0q6 -5 12 0"
            fill="none"
            stroke={mix(p.ink, p.body[1], 0.4)}
            strokeOpacity={0.6}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </g>
      )}
      <circle
        cx={sky.x}
        cy={sky.y}
        r={dark ? 110 : 190}
        fill={ids.url('sky-glow')}
      />
      <g filter={ids.url('glow')}>
        <circle
          cx={sky.x}
          cy={sky.y}
          r={sky.r}
          fill={ids.url('orb')}
          {...rim(dark ? p.pale : p.warm, 2, 0.4)}
        />
      </g>

      {/* Hills behind, the far homes on them. */}
      <path
        d={
          smooth([
            [-20, 300],
            [220, 262],
            [500, 286],
            [760, 250],
            [1000, 268],
            [1220, 246],
          ]) + 'V600H-20Z'
        }
        fill={ids.url('hill-far')}
        opacity={0.85}
      />
      <path
        d={
          smooth([
            [-20, 352],
            [260, 322],
            [560, 340],
            [860, 306],
            [1220, 330],
          ]) + 'V600H-20Z'
        }
        fill={ids.url('hill-mid')}
      />
      {homes.slice(0, 3).map((h, i) => (
        <House key={i} home={h} p={p} ids={ids} windowFill={windowFill} />
      ))}
      {/* The near lawn. */}
      <path
        d={
          smooth([
            [-20, 420],
            [300, 392],
            [640, 408],
            [960, 380],
            [1220, 392],
          ]) + 'V600H-20Z'
        }
        fill={ids.url('grass')}
      />

      {/* The street, curving from the front up and away to the right. */}
      <path
        d="M-20 600C180 540 380 492 640 466S1020 418 1220 402L1220 420C1030 436 840 474 660 502S300 600 220 640Z"
        fill={ids.url('street')}
      />
      <path
        d="M-20 600C180 540 380 492 640 466S1020 418 1220 402"
        fill="none"
        stroke={p.pale}
        strokeOpacity={dark ? 0.2 : 0.7}
        strokeWidth={3}
      />
      <path
        d="M120 590C320 530 500 502 660 486S1000 432 1220 412"
        fill="none"
        stroke={p.pale}
        strokeOpacity={dark ? 0.18 : 0.6}
        strokeWidth={3}
        strokeDasharray="22 18"
      />

      <Tree
        x={1150}
        base={392}
        scale={0.8}
        leaf={leaf}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 5)}
      />
      <Tree
        x={330}
        base={448}
        scale={1.05}
        leaf={leaf}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 6)}
      />
      <Lamp x={1010} base={418} height={70} p={p} ids={ids} />
      <Tree
        x={830}
        base={440}
        scale={1.05}
        leaf={leaf}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 8)}
      />

      {/* The nearest home, in front of the lawn, and a lamp clear of its shadow. */}
      <House home={homes[3]} p={p} ids={ids} windowFill={windowFill} />
      <Lamp x={765} base={446} height={92} p={p} ids={ids} />

      <Tree
        x={250}
        base={484}
        scale={1.35}
        leaf={leaf}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 7)}
      />
      {/* Low bushes either side of the front steps. */}
      {[
        [404, 18, 9],
        [440, 22, 10],
        [474, 15, 11],
        [598, 16, 12],
        [632, 22, 13],
        [668, 18, 14],
      ].map(([x, r, part]) => (
        <Bush
          key={part}
          x={x}
          base={454}
          r={r}
          fill={mix(leaf, p.ink, 0.15)}
          edge={p.glow}
          seed={subSeed(seed, part)}
        />
      ))}
    </SceneFrame>
  );
}
