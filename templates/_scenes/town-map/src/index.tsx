/**
 * Town map: a map of an invented town, seen from above. Streets cut the land
 * into blocks, set at a slant of their own on each side of a river that
 * winds down from the top edge to the shore at the bottom left, where piers
 * reach into the sea and boats ride at anchor. A park with trees and a loop
 * of path sits west of the river and a smaller green east of it, and two
 * main roads cross the river on bridges. Three to two, and alike across the
 * frame, so any crop at fit="cover" reads as the map, from a wide band under
 * a heading to a tall panel beside a list. It draws no pins or labels: a
 * page puts its own on top. At rest the boats bob and, on a dark palette,
 * the town's lights twinkle. The seed tints the blocks and places the trees,
 * the boats, the lights and the town squares among them.
 */
import {
  Glow,
  SceneFrame,
  between,
  cos,
  mix,
  n,
  paletteFor,
  rad,
  random,
  rim,
  roundRect,
  scatter,
  sin,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 800;
const LEAF = '#7fbf72';
const WATER = '#5aa9dd';

/** The river's middle, from the top edge to the sea. */
const RIVER: Point[] = [
  [700, -40],
  [668, 90],
  [726, 230],
  [652, 380],
  [604, 510],
  [592, 620],
  [540, 700],
  [460, 760],
  [400, 800],
];
/** The shore: land above and right of it, sea below and left. */
const SHORE: Point[] = [
  [-40, 560],
  [140, 590],
  [300, 650],
  [430, 730],
  [520, 860],
];
/** The two main roads. */
const ROAD_A: Point[] = [
  [-40, 330],
  [260, 300],
  [520, 318],
  [800, 290],
  [1240, 312],
];
const ROAD_B: Point[] = [
  [-40, 486],
  [220, 470],
  [420, 530],
  [640, 500],
  [900, 524],
  [1240, 600],
];
/** Where each main road crosses the river: the middle, the road's angle and the deck's length. */
const BRIDGES = [
  [701.4, 296.4, -6.8, 130],
  [605.8, 502.3, -6.7, 114],
];
const ROADS = [ROAD_A, ROAD_B];
/** The park and the green: centre, radii and turn, in degrees. */
const PARK = { x: 330, y: 194, rx: 134, ry: 80, turn: -7 };
const GREEN = { x: 990, y: 170, rx: 70, ry: 48, turn: 9 };

/** How far (x, y) lies from the segment a to b. */
function segmentDistance(a: Point, b: Point, x: number, y: number): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))
  );
  const ex = a[0] + t * dx - x;
  const ey = a[1] + t * dy - y;
  return Math.sqrt(ex * ex + ey * ey);
}

/** Whether (x, y) is on the river, its banks included, or out at sea. */
const onWater = (x: number, y: number) =>
  RIVER.some(
    (point, i) => i > 0 && segmentDistance(RIVER[i - 1], point, x, y) < 54
  ) ||
  SHORE.some(
    (point, i) =>
      i > 0 &&
      x < point[0] &&
      y >
        SHORE[i - 1][1] +
          ((point[1] - SHORE[i - 1][1]) * (x - SHORE[i - 1][0])) /
            (point[0] - SHORE[i - 1][0]) -
          14 &&
      x >= SHORE[i - 1][0]
  );

/** Whether (x, y) lies east of the river: which side of its nearest stretch it is on. */
function eastOfRiver(x: number, y: number): boolean {
  let nearest = 1;
  for (let i = 2; i < RIVER.length; i++) {
    if (
      segmentDistance(RIVER[i - 1], RIVER[i], x, y) <
      segmentDistance(RIVER[nearest - 1], RIVER[nearest], x, y)
    ) {
      nearest = i;
    }
  }
  const [ax, ay] = RIVER[nearest - 1];
  const [bx, by] = RIVER[nearest];
  return (bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0;
}

/** Whether (x, y) is in the park or the green. */
function inPark(x: number, y: number): boolean {
  return within(PARK, x, y, 6) < 1 || within(GREEN, x, y, 6) < 1;
}

/**
 * Where (x, y) falls against an ellipse grown by `margin`, in its own turned
 * frame: under 1 inside, over 1 outside.
 */
function within(
  e: { x: number; y: number; rx: number; ry: number; turn: number },
  x: number,
  y: number,
  margin: number
): number {
  const c = cos(rad(e.turn));
  const s = sin(rad(e.turn));
  const u = ((x - e.x) * c + (y - e.y) * s) / (e.rx + margin);
  const v = (-(x - e.x) * s + (y - e.y) * c) / (e.ry + margin);
  return u * u + v * v;
}

/**
 * A district's blocks: rounded tiles `gap` apart, turned `angle` degrees
 * about (cx, cy), across the box from (x0, y0) to (x1, y1) before the turn,
 * so the streets between them show the land. The seed tints each block and
 * paves two of them over as town squares, each with a fountain, on blocks
 * whose middle is on land on the district's own side of the river, where its
 * grid shows, clear of the parks and inside the frame.
 */
function Blocks({
  cx,
  cy,
  angle,
  gap,
  box,
  tints,
  square,
  fountain,
  seed,
  east,
}: {
  cx: number;
  cy: number;
  angle: number;
  gap: number;
  box: [number, number, number, number];
  tints: string[];
  square: string;
  fountain: string;
  seed: number;
  /** Whether the district lies east of the river, or west of it. */
  east: boolean;
}) {
  const next = random(seed);
  const c = cos(rad(angle));
  const s = sin(rad(angle));
  const tiles: { x: number; y: number; fill: string; open: boolean }[] = [];
  for (let y = box[1]; y < box[3]; y += gap) {
    for (let x = box[0]; x < box[2]; x += gap) {
      // The block's middle, turned as the district is.
      const mx = x + gap / 2 - cx;
      const my = y + gap / 2 - cy;
      const tx = cx + mx * c - my * s;
      const ty = cy + mx * s + my * c;
      const open =
        tx > gap &&
        tx < W - gap &&
        ty > gap &&
        ty < H - gap &&
        !onWater(tx, ty) &&
        eastOfRiver(tx, ty) === east &&
        !inPark(tx, ty) &&
        !ROADS.some(road =>
          road.some(
            (point, i) =>
              i > 0 && segmentDistance(road[i - 1], point, tx, ty) < gap * 0.9
          )
        );
      tiles.push({
        x,
        y,
        fill: tints[Math.floor(next() * tints.length)],
        open,
      });
    }
  }
  const open = tiles.filter(tile => tile.open);
  // The second square is picked from the blocks the first one left, so the two never share one.
  const first = Math.floor(next() * open.length);
  const second =
    (first + 1 + Math.floor(next() * (open.length - 1))) % open.length;
  const squares = [open[first], open[second]];
  return (
    <g transform={`rotate(${angle} ${cx} ${cy})`}>
      {tiles.map(tile => (
        <path
          key={`${tile.x}-${tile.y}`}
          d={roundRect(tile.x + 5, tile.y + 5, gap - 10, gap - 10, 7)}
          fill={squares.includes(tile) ? square : tile.fill}
        />
      ))}
      {squares.map(({ x, y }) => (
        <circle
          key={`${x}-${y}`}
          cx={x + gap / 2}
          cy={y + gap / 2}
          r={9}
          fill="none"
          stroke={fountain}
          strokeWidth={4}
        />
      ))}
    </g>
  );
}

export function TownMap(props: SceneProps) {
  const {
    seed = 1,
    label = 'A map of a town: streets in blocks either side of a river that winds to the shore, piers and boats, a park and main roads crossing on bridges.',
  } = props;
  const ids = useSceneIds('town-map', props.idPrefix);
  const p: Palette = paletteFor(props, 'day');
  const dark = p.dark;

  // The land shows as the streets between the blocks.
  const land = dark
    ? mix(p.field[1], p.body[2], 0.5)
    : mix(p.pale, p.field[2], 0.5);
  const block = dark
    ? mix(p.field[0], p.body[2], 0.3)
    : mix(p.field[2], p.warm, 0.2);
  const blocks = [
    block,
    mix(block, dark ? p.pale : p.warm, dark ? 0.05 : 0.08),
    mix(block, dark ? p.ink : p.pale, 0.12),
  ];
  const street = dark ? mix(land, p.pale, 0.2) : p.pale;
  const square = dark ? mix(block, p.warm, 0.1) : mix(p.pale, p.warm, 0.18);
  const fountain = dark ? mix(WATER, p.field[0], 0.4) : mix(WATER, p.pale, 0.2);
  const green = dark
    ? mix(mix(LEAF, p.glow, 0.15), p.ink, 0.58)
    : mix(mix(LEAF, p.glow, 0.12), p.pale, 0.35);
  const tree = dark
    ? mix(mix(LEAF, p.glow, 0.15), p.ink, 0.4)
    : mix(LEAF, p.glow, 0.15);
  // Water starts from blues of its own, nudged toward the palette.
  const water = dark
    ? mix(mix(WATER, p.glow, 0.12), p.field[0], 0.62)
    : mix(mix(WATER, p.glow, 0.12), p.pale, 0.35);
  const waterDeep = dark
    ? mix(mix(WATER, p.body[1], 0.3), p.field[0], 0.55)
    : mix(WATER, p.glow, 0.18);
  const sand = dark ? mix(land, p.warm, 0.18) : mix(p.warm, p.pale, 0.62);
  const road = dark ? mix(p.warm, p.field[1], 0.25) : mix(p.warm, p.pale, 0.42);
  const roadEdge = dark ? p.warm : mix(p.warm, p.ink, 0.25);

  const river = smooth(RIVER);
  const shore = smooth(SHORE);
  const sea = `${shore}L-40 860Z`;
  const land_ = `${shore}L1240 860V-40H-40Z`;
  // The land west of the river, for the west grid, and east of it.
  const west = `${river}L-40 860V-40Z`;
  const east = `${river}L1240 860V-40Z`;

  // The park's trees keep off its loop of path, and inside its edge.
  const parkTrees = scatter(
    subSeed(seed, 2),
    44,
    { x: 196, y: 110, width: 268, height: 170 },
    {
      r: [7, 12],
      spacing: 22,
      avoid: (x, y) => {
        const loop = { ...PARK, rx: 86, ry: 48 };
        return (
          within(PARK, x, y, -16) > 1 ||
          (within(loop, x, y, 16) < 1 && within(loop, x, y, -16) > 1)
        );
      },
    }
  );
  const greenTrees = scatter(
    subSeed(seed, 3),
    9,
    { x: 920, y: 122, width: 140, height: 96 },
    {
      r: [6, 10],
      spacing: 22,
      avoid: (x, y) => within(GREEN, x, y, -12) > 1,
    }
  );
  const boatNext = random(subSeed(seed, 4));
  const boats = [0, 1, 2].map(k => ({
    x: n([90, 210, 320][k] + between(boatNext, -20, 20)),
    y: n([660, 718, 764][k] + between(boatNext, -10, 6)),
    turn: n(between(boatNext, -30, 30)),
  }));
  const lights = dark
    ? scatter(
        subSeed(seed, 5),
        90,
        { x: 0, y: 0, width: W, height: H },
        {
          r: [1.2, 2.6],
          spacing: 26,
          avoid: (x, y) => onWater(x, y) || inPark(x, y),
        }
      )
    : [];

  return (
    <SceneFrame {...props} name="town-map" width={W} height={H} label={label}>
      <defs>
        {/* One gradient across the frame for the sea and the river, so they meet with no seam. */}
        <linearGradient
          id={ids.id('water')}
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={0}
          x2={W}
          y2={H}
        >
          <stop offset={0} stopColor={water} />
          <stop offset={1} stopColor={waterDeep} />
        </linearGradient>
        <clipPath id={ids.id('land')}>
          <path d={land_} />
        </clipPath>
        <clipPath id={ids.id('west')}>
          <path d={west} />
        </clipPath>
        <clipPath id={ids.id('east')}>
          <path d={east} />
        </clipPath>
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      {/* The land, and the blocks the streets cut it into, at a slant of their own each side of the river. */}
      <rect width={W} height={H} fill={land} />
      <g clipPath={ids.url('west')}>
        <Blocks
          cx={300}
          cy={300}
          angle={-7}
          gap={64}
          box={[-148, -132, 820, 900]}
          tints={blocks}
          square={square}
          fountain={fountain}
          seed={subSeed(seed, 6)}
          east={false}
        />
      </g>
      <g clipPath={ids.url('east')}>
        <Blocks
          cx={900}
          cy={400}
          angle={9}
          gap={70}
          box={[480, -90, 1300, 920]}
          tints={blocks}
          square={square}
          fountain={fountain}
          seed={subSeed(seed, 7)}
          east
        />
      </g>
      {/* The park, with its loop of path, and the green across the river. */}
      <ellipse
        cx={PARK.x}
        cy={PARK.y}
        rx={PARK.rx}
        ry={PARK.ry}
        fill={green}
        transform={`rotate(${PARK.turn} ${PARK.x} ${PARK.y})`}
        {...rim(dark ? p.glow : p.pale, 2, 0.5)}
      />
      <ellipse
        cx={PARK.x}
        cy={PARK.y}
        rx={86}
        ry={48}
        fill="none"
        stroke={street}
        strokeOpacity={dark ? 0.45 : 0.9}
        strokeWidth={5}
        strokeDasharray="10 8"
        transform={`rotate(${PARK.turn} ${PARK.x} ${PARK.y})`}
      />
      {parkTrees.map(({ x, y, r }, k) => (
        <circle
          key={k}
          cx={x}
          cy={y}
          r={r}
          fill={k % 3 ? tree : mix(tree, p.pale, 0.2)}
        />
      ))}
      <ellipse
        cx={GREEN.x}
        cy={GREEN.y}
        rx={GREEN.rx}
        ry={GREEN.ry}
        fill={green}
        transform={`rotate(${GREEN.turn} ${GREEN.x} ${GREEN.y})`}
        {...rim(dark ? p.glow : p.pale, 2, 0.5)}
      />
      {greenTrees.map(({ x, y, r }, k) => (
        <circle
          key={k}
          cx={x}
          cy={y}
          r={r}
          fill={k % 2 ? tree : mix(tree, p.pale, 0.2)}
        />
      ))}

      {/* The town's lights, on a dark palette. */}
      {lights.length ? (
        <g filter={ids.url('glow')}>
          {lights.map(({ x, y, r }, k) => (
            <circle
              key={k}
              cx={x}
              cy={y}
              r={r}
              fill={p.warm}
              className={k % 3 ? undefined : 'bxs-twinkle'}
              style={
                k % 3 ? undefined : { animationDelay: `${n((k % 7) * -0.5)}s` }
              }
            />
          ))}
        </g>
      ) : null}

      {/* The beach, and the river's banks as far as the shore. */}
      <path
        d={shore}
        fill="none"
        stroke={sand}
        strokeWidth={30}
        strokeLinecap="round"
      />
      <path
        d={river}
        fill="none"
        stroke={sand}
        strokeWidth={84}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.7}
        clipPath={ids.url('land')}
      />

      {/* The sea, the piers and the boats. */}
      <path d={sea} fill={ids.url('water')} />
      <path
        d={shore}
        fill="none"
        stroke={dark ? p.glow : p.pale}
        strokeOpacity={dark ? 0.35 : 0.8}
        strokeWidth={3}
      />
      {[
        [126, 588, 14],
        [262, 632, 22],
        [392, 698, 30],
      ].map(([x, y, a]) => (
        <path
          key={x}
          d={roundRect(x - 5, y, 10, 64, 2)}
          fill={dark ? mix(sand, p.pale, 0.1) : mix(p.warm, p.ink, 0.35)}
          transform={`rotate(${a} ${x} ${y})`}
        />
      ))}
      {boats.map(({ x, y, turn }, k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <g className="bxs-bob" style={{ animationDelay: `${k * -2}s` }}>
            <path
              d="M-16 0Q0 8 16 0L10 -6H-10Z"
              fill={dark ? mix(p.pale, p.field[1], 0.3) : p.pale}
              {...rim(dark ? p.glow : p.ink, 1, 0.35)}
            />
            <path
              d="M-26 6Q0 14 26 6"
              fill="none"
              stroke={p.pale}
              strokeOpacity={dark ? 0.25 : 0.7}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </g>
        </g>
      ))}

      {/* The river, opening into the sea in one sweep of water. */}
      <path
        d={river}
        fill="none"
        stroke={ids.url('water')}
        strokeWidth={70}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={river}
        fill="none"
        stroke={dark ? p.glow : p.pale}
        strokeOpacity={dark ? 0.2 : 0.5}
        strokeWidth={3}
        strokeDasharray="30 46"
        clipPath={ids.url('land')}
      />

      {/* The bridges' decks, under the main roads where they cross the river. */}
      {BRIDGES.map(([x, y, angle, length]) => (
        <path
          key={x}
          d={roundRect(-length / 2, -17, length, 34, 4)}
          transform={`translate(${x} ${y}) rotate(${angle})`}
          fill={dark ? mix(p.pale, land, 0.55) : mix(p.pale, p.ink, 0.1)}
          {...rim(dark ? p.glow : p.ink, 1, 0.3)}
        />
      ))}
      {/* The main roads, over the bridges. */}
      {ROADS.map((points, k) => (
        <g key={k}>
          <path
            d={smooth(points)}
            fill="none"
            stroke={roadEdge}
            strokeOpacity={dark ? 0.35 : 0.45}
            strokeWidth={22}
            strokeLinecap="round"
          />
          <path
            d={smooth(points)}
            fill="none"
            stroke={road}
            strokeWidth={16}
            strokeLinecap="round"
          />
        </g>
      ))}
    </SceneFrame>
  );
}
