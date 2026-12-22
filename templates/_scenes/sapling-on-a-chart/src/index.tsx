/**
 * Sapling on a chart: a young tree that grows the way a good year reads on a
 * chart, for a brokerage's home page. Its roots hold a stack of coins, and
 * its trunk climbs from them in straight runs and turns, up and to the
 * right, each turn marked with a point as a chart marks one, over the faint
 * rules of a chart's grid. Leaves stand in pairs at every turn and along
 * every run, lit from the glow at the top right. The tree is the scene's
 * hero and a mascot: its leaves stir and the points pulse, and its trick, in
 * a SceneButton, puts out a new shoot at the tip with a spray of sparks. The
 * seed turns and sizes the leaves and scatters the specks of light.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  between,
  mix,
  n,
  paletteFor,
  polar,
  pt,
  random,
  rim,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 840;
const H = 600;

/** The ground the coins stand on. */
const GROUND = 520;

/** The trunk's turns, from the coins to the tip, as a chart's points. */
const TURNS: readonly Point[] = [
  [286, 446],
  [322, 372],
  [392, 338],
  [428, 262],
  [506, 286],
  [566, 192],
  [646, 176],
  [718, 86],
];

/** The shoot the trick puts out, on from the tip. */
const SHOOT: Point = [770, 44];

/** A leaf's own green, which every palette's leaves start from. */
const LEAF = '#2fae76';

const MOTION = [
  '.bxs-sapling-on-a-chart .sapling-on-a-chart-stir{transform-box:fill-box;transform-origin:0 50%;',
  'animation:sapling-on-a-chart-stir 5s ease-in-out infinite}',
  '@keyframes sapling-on-a-chart-stir{0%,100%{transform:rotate(0)}50%{transform:rotate(7deg)}}',
  '.bxs-sapling-on-a-chart .sapling-on-a-chart-shoot,.bxs-sapling-on-a-chart .sapling-on-a-chart-spray',
  '{transform-box:fill-box;transform-origin:0 100%}',
  '.bxs-sapling-on-a-chart .sapling-on-a-chart-spray{transform-origin:center}',
  '[data-trick] .bxs-sapling-on-a-chart .sapling-on-a-chart-shoot',
  '{animation:sapling-on-a-chart-shoot 1.4s ease-out}',
  '@keyframes sapling-on-a-chart-shoot{0%{opacity:0;transform:scale(.1)}35%,85%{opacity:1;transform:scale(1)}',
  '100%{opacity:0;transform:scale(1)}}',
  '[data-trick] .bxs-sapling-on-a-chart .sapling-on-a-chart-spray',
  '{animation:sapling-on-a-chart-spray 1.4s ease-out}',
  '@keyframes sapling-on-a-chart-spray{0%,25%{opacity:0;transform:scale(.3)}45%{opacity:1}',
  '100%{opacity:0;transform:scale(1.3)}}',
].join('');

/** A line through `points`, straight from each to the next. */
const line = (points: readonly Point[]) =>
  points.map((p, i) => `${i ? 'L' : 'M'}${pt(p)}`).join('');

/** A leaf `length` long lying along x from its stalk at the origin. */
const leafPath = (length: number) => {
  const l = n(length);
  const w = n(length * 0.34);
  return `M0 0C${n(length * 0.25)} ${-w} ${n(length * 0.8)} ${-w} ${l} 0C${n(length * 0.8)} ${w} ${n(length * 0.25)} ${w} 0 0Z`;
};

/** Whether (x, y) lies within a leaf's length of the trunk. */
const nearTrunk = (x: number, y: number) =>
  TURNS.slice(1).some(([bx, by], i) => {
    const [ax, ay] = TURNS[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
    const along = Math.min(1, Math.max(0, t));
    const px = x - ax - dx * along;
    const py = y - ay - dy * along;
    return px * px + py * py < 50 * 50;
  });

interface LeafSpot {
  x: number;
  y: number;
  angle: number;
  length: number;
  stirs: boolean;
  delay: number;
}

/** A coin lying flat, seen from a little above: its face at (x, y), `rx` wide. */
function Coin({
  x,
  y,
  rx,
  face,
  edge,
  p,
}: {
  x: number;
  y: number;
  rx: number;
  face: string;
  edge: string;
  p: Palette;
}) {
  const ry = n(rx * 0.27);
  const thick = n(rx * 0.24);
  return (
    <g>
      <path
        d={`M${x - rx} ${y}V${n(y + thick)}A${rx} ${ry} 0 0 0 ${x + rx} ${n(y + thick)}V${y}Z`}
        fill={edge}
      />
      <ellipse
        cx={x}
        cy={y}
        rx={rx}
        ry={ry}
        fill={face}
        {...rim(p.pale, 1.5, 0.7)}
      />
      <ellipse
        cx={x}
        cy={y}
        rx={n(rx * 0.72)}
        ry={n(ry * 0.68)}
        fill="none"
        stroke={p.ink}
        strokeOpacity={0.22}
        strokeWidth={1.5}
      />
    </g>
  );
}

export function SaplingOnAChart(props: SceneProps) {
  const {
    seed = 1,
    label = 'A young tree growing from a stack of coins, its trunk climbing in straight runs and turns like a rising line on a chart, with leaves at every turn.',
  } = props;
  const ids = useSceneIds('sapling-on-a-chart', props.idPrefix);
  const p = paletteFor(props, 'day');
  const leaf = mix(LEAF, p.glow, 0.3);
  const bark = p.dark
    ? mix('#8a5a3a', p.body[0], 0.25)
    : mix('#6b4428', p.ink, 0.2);
  const metal = mix(p.warm, '#f0a93a', 0.4);
  const rule = p.dark ? p.pale : p.body[1];

  // Leaves: a pair at every turn but the first, and one or two along each run.
  const next = random(subSeed(seed, 1));
  const leaves: LeafSpot[] = [];
  const add = (x: number, y: number, angle: number, scale: number) =>
    leaves.push({
      x: n(x),
      y: n(y),
      angle: Math.round(angle + between(next, -14, 14)),
      length: n(between(next, 34, 48) * scale),
      stirs: next() < 0.45,
      delay: n(next() * 5),
    });
  for (let i = 1; i < TURNS.length; i++) {
    const [ax, ay] = TURNS[i - 1];
    const [bx, by] = TURNS[i];
    const scale = 1.12 - i * 0.045;
    // Along the run: up off its upper side, and sometimes down off the other.
    const steep = by < ay - 50;
    const t = between(next, 0.4, 0.62);
    add(
      ax + (bx - ax) * t,
      ay + (by - ay) * t,
      steep ? -160 : -78,
      scale * 0.86
    );
    if (next() < 0.6) {
      const u = between(next, 0.3, 0.7);
      add(
        ax + (bx - ax) * u,
        ay + (by - ay) * u,
        steep ? -8 : 62,
        scale * 0.74
      );
    }
    // At the turn: a pair spread either side of straight up.
    add(bx, by, -128, scale);
    add(bx, by, -40, scale);
  }

  // Specks of light in the glow, clear of the trunk and the leaves on it.
  const specks = scatter(
    subSeed(seed, 2),
    34,
    { x: 20, y: 20, width: W - 40, height: 420 },
    {
      r: [1, 2.8],
      spacing: 46,
      avoid: (x, y) =>
        x - y * 0.4 < 120 || (x > 240 && x < 400 && y > 300) || nearTrunk(x, y),
    }
  );

  const tip = TURNS[TURNS.length - 1];
  // The ground under the line, shaded out to the chart's right edge.
  const area = `${line(TURNS)}L${W - 40} ${tip[1] - 30}V${GROUND}H${TURNS[0][0]}Z`;

  return (
    <SceneFrame
      {...props}
      name="sapling-on-a-chart"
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
            [0, p.warm, p.dark ? 0.5 : 0.6],
            [0.45, p.warm, 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('area')}
          stops={[
            [0, p.glow, p.dark ? 0.3 : 0.26],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('leaf')}
          from={[0, 1]}
          to={[1, 0]}
          stops={[
            [0, shade(leaf, -0.28)],
            [0.6, leaf],
            [1, mix(leaf, p.warm, 0.55)],
          ]}
        />
        <Linear
          id={ids.id('coin')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, 0.4)],
            [0.5, metal],
            [1, shade(metal, -0.2)],
          ]}
        />
        <Linear
          id={ids.id('coin-edge')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, -0.15)],
            [0.3, shade(metal, 0.15)],
            [1, shade(metal, -0.5)],
          ]}
        />
      </defs>

      {/* The glow the leaves catch, at the top right. */}
      <circle
        className="bxs-pulse"
        cx={724}
        cy={70}
        r={330}
        fill={ids.url('sun')}
      />

      {/* The chart's rules, and the ground it stands on. */}
      <g
        fill="none"
        stroke={rule}
        strokeOpacity={p.dark ? 0.12 : 0.16}
        strokeWidth={1.5}
      >
        {[100, 184, 268, 352, 436].map(y => (
          <path key={y} d={`M56 ${y}H${W - 40}`} strokeDasharray="2 9" />
        ))}
        <path d={`M56 60V${GROUND}H${W - 40}`} strokeOpacity={0.3} />
      </g>
      <g fill={rule} opacity={p.dark ? 0.3 : 0.4}>
        {[180, 304, 428, 552, 676].map(x => (
          <rect key={x} x={x} y={GROUND} width={2} height={8} />
        ))}
      </g>
      <path d={area} fill={ids.url('area')} />

      {/* Specks of light. */}
      <g>
        {specks.map((s, i) =>
          s.r > 2.3 ? (
            <Sparkle
              key={i}
              x={s.x}
              y={s.y}
              size={s.r * 3}
              color={p.warm}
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
              fillOpacity={n(0.4 + s.tint * 0.5)}
            />
          )
        )}
      </g>

      {/* The coins the tree grows from. */}
      <ellipse
        cx={330}
        cy={GROUND + 6}
        rx={210}
        ry={14}
        fill={p.ink}
        opacity={p.dark ? 0.4 : 0.14}
      />
      {[
        [440, GROUND - 14, 46],
        [432, GROUND - 28, 46],
        [176, GROUND - 12, 40],
        [292, GROUND - 20, 78],
        [284, GROUND - 40, 78],
        [296, GROUND - 60, 78],
        [286, GROUND - 80, 78],
      ].map(([x, y, rx], i) => (
        <Coin
          key={i}
          x={x}
          y={y}
          rx={rx}
          face={ids.url('coin')}
          edge={ids.url('coin-edge')}
          p={p}
        />
      ))}

      {/* Its roots, over the edge of the stack. */}
      <g fill="none" stroke={bark} strokeLinecap="round">
        <path d="M282 446Q250 448 232 468Q226 482 228 500" strokeWidth={8} />
        <path d="M290 446Q322 450 342 470Q350 486 348 506" strokeWidth={8} />
        <path d="M286 446Q282 462 290 478Q296 490 292 506" strokeWidth={6} />
      </g>

      {/* The trunk: thick at the coins, a twig at the tip. */}
      <g fill="none" stroke={bark} strokeLinecap="round" strokeLinejoin="round">
        <path d={line(TURNS)} strokeWidth={6} />
        <path d={line(TURNS.slice(0, 6))} strokeWidth={9} />
        <path d={line(TURNS.slice(0, 4))} strokeWidth={13} />
        <path d={line(TURNS.slice(0, 2))} strokeWidth={17} />
      </g>
      <path
        d={line(TURNS)}
        fill="none"
        stroke={p.pale}
        strokeOpacity={p.dark ? 0.3 : 0.25}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(-2 -2)"
      />

      {/* The shoot the trick puts out. */}
      <g className="sapling-on-a-chart-shoot" opacity={0}>
        <path
          d={line([tip, SHOOT])}
          stroke={bark}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {[-150, -20, -82].map(angle => (
          <path
            key={angle}
            transform={`translate(${SHOOT[0]} ${SHOOT[1]}) rotate(${angle})`}
            d={leafPath(30)}
            fill={ids.url('leaf')}
          />
        ))}
      </g>
      <g className="sapling-on-a-chart-spray" opacity={0}>
        {[0, 1, 2, 3, 4, 5, 6].map(i => {
          // A ring flattened from top to bottom, so no spark leaves the frame.
          const [x, dy] = polar(SHOOT[0] - 14, 0, 62, i * 51 - 200);
          const y = n(SHOOT[1] + 10 + dy * 0.6);
          return (
            <Sparkle key={i} x={x} y={y} size={i % 2 ? 9 : 6} color={p.warm} />
          );
        })}
      </g>

      {/* The leaves. */}
      {leaves.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.angle})`}>
          <g
            className={l.stirs ? 'sapling-on-a-chart-stir' : undefined}
            style={l.stirs ? { animationDelay: `${-l.delay}s` } : undefined}
          >
            <path
              d={leafPath(l.length)}
              fill={ids.url('leaf')}
              {...rim(p.dark ? p.glow : shade(leaf, -0.35), 1, 0.5)}
            />
            <path
              d={`M3 0H${n(l.length * 0.82)}`}
              stroke={p.pale}
              strokeOpacity={0.45}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
          </g>
        </g>
      ))}

      {/* The points a chart marks its turns with. */}
      {TURNS.slice(1).map(([x, y], i) => (
        <g key={i}>
          <circle
            className="bxs-twinkle"
            style={{ animationDelay: `${n(i * 0.5)}s` }}
            cx={x}
            cy={y}
            r={11}
            fill={p.glow}
            fillOpacity={0.28}
          />
          <circle
            cx={x}
            cy={y}
            r={5.5}
            fill={p.pale}
            stroke={p.glow}
            strokeWidth={3}
          />
        </g>
      ))}
    </SceneFrame>
  );
}
