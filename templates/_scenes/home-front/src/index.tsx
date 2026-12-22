/**
 * Home front: one home seen from the front, across its lawn, for a listing's
 * picture. Five kinds, by the `kind` prop: a two-storey house (the default),
 * a cottage, a row of townhouses, a block of flats and a modern home. Each
 * stands in the middle of the frame between trees, with a path from its door
 * to the bottom edge, hills behind and the sky above, and keeps inside the
 * band a 16:9 crop at fit="cover" leaves, as a listing card shows it, and a
 * 4:3 one. At rest the clouds drift and the door's lamp glows. The seed
 * tints the walls, the roof and the door, places the clouds, sizes the trees
 * and the cottage's flowers and, on a dark palette, lights the windows.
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
  kindOf,
  mix,
  n,
  paletteFor,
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

const W = 800;
const H = 600;
const GROUND = 440;

/** What each kind shows, its default label, in block.json's order. */
const KINDS = {
  house:
    'A two-storey house with a gabled roof and a chimney, its front door between windows, a path across the lawn and trees either side.',
  cottage:
    'A cottage with a low roof and a chimney, window boxes of flowers and a round-topped door, a path across the lawn and trees either side.',
  townhouse:
    'A row of three townhouses with steep roofs, each with a door at the top of its steps and windows above, behind a lawn and trees.',
  condo:
    'A block of flats with rows of windows and balconies over a glass entrance under a canopy, a path across the lawn and trees either side.',
  modern:
    'A modern home of flat roofs and broad windows, one wing clad in boards, a path across the lawn and trees either side.',
} as const;

export type HomeFrontKind = keyof typeof KINDS;

export interface HomeFrontProps extends SceneProps {
  kind?: HomeFrontKind;
}

const MOTION = [
  '.bxs-home-front .home-front-breathe{animation:home-front-breathe 4s ease-in-out infinite}',
  '@keyframes home-front-breathe{0%,100%{opacity:1}50%{opacity:.65}}',
].join('');

/** What every kind paints with. */
interface Paints {
  p: Palette;
  ids: SceneIds;
  walls: string[];
  roof: string;
  door: string;
  glass: string;
  frame: string;
  /** Whether each window, in the order a kind draws them, is lit on a dark palette. */
  lit: (i: number) => boolean;
}

/** A window: glazed, or lit on a dark palette, framed, with a sill; `arch` rounds its top. */
function Pane({
  x,
  y,
  w,
  h,
  c,
  i,
  arch,
  sill = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  c: Paints;
  i: number;
  arch?: boolean;
  sill?: boolean;
}) {
  const { p, ids } = c;
  const dark = p.dark;
  const lit = dark && c.lit(i);
  const r = arch ? n(w / 2) : 3;
  const shape = arch
    ? `M${x} ${y + h}V${n(y + r)}A${r} ${r} 0 0 1 ${x + w} ${n(y + r)}V${y + h}Z`
    : roundRect(x, y, w, h, 3);
  const midY = arch ? n(y + r + (h - r) * 0.4) : n(y + h / 2);
  return (
    <g>
      {lit ? (
        <rect
          x={x - 10}
          y={y - 10}
          width={w + 20}
          height={h + 20}
          rx={10}
          fill={ids.url('window-glow')}
        />
      ) : null}
      <path d={shape} fill={lit ? p.warm : c.glass} />
      <path
        d={`M${n(x + w / 2)} ${arch ? n(y + 2) : y}V${y + h}M${x} ${midY}H${x + w}`}
        stroke={c.frame}
        strokeOpacity={dark ? 0.4 : 0.9}
        strokeWidth={3}
      />
      <path
        d={shape}
        fill="none"
        stroke={c.frame}
        strokeOpacity={dark ? 0.45 : 0.95}
        strokeWidth={4}
      />
      {!dark ? (
        <path
          d={`M${x + 6} ${n(y + h * 0.42)}L${n(x + w * 0.38)} ${n(y + (arch ? r * 0.6 : 6))}`}
          stroke={c.frame}
          strokeOpacity={0.6}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ) : null}
      {sill ? (
        <path
          d={roundRect(x - 5, y + h, w + 10, 6, 2)}
          fill={c.frame}
          opacity={dark ? 0.5 : 0.85}
        />
      ) : null}
    </g>
  );
}

/** A door with its lamp: `arch` rounds its top. */
function Door({
  x,
  y,
  w,
  h,
  c,
  color,
  arch = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  c: Paints;
  color: string;
  arch?: boolean;
}) {
  const { p, ids } = c;
  const r = n(w / 2);
  const shape = arch
    ? `M${x} ${y + h}V${n(y + r)}A${r} ${r} 0 0 1 ${x + w} ${n(y + r)}V${y + h}Z`
    : roundRect(x, y, w, h, 2);
  return (
    <g>
      <circle
        cx={n(x + w / 2)}
        cy={y - 12}
        r={p.dark ? 30 : 18}
        fill={ids.url('lamp')}
        className="home-front-breathe"
      />
      <path d={shape} fill={color} />
      <path
        d={shape}
        fill="none"
        {...rim(p.dark ? p.warm : p.pale, 1.5, 0.6)}
      />
      <circle cx={n(x + w * 0.78)} cy={n(y + h * 0.58)} r={2.5} fill={p.warm} />
      <circle cx={n(x + w / 2)} cy={y - 12} r={4} fill={p.warm} />
    </g>
  );
}

/**
 * Steps up to a door, `w` wide at (x, y), `count` of them, each `spread`
 * wider each side than the one above.
 */
function Steps({
  x,
  y,
  w,
  count,
  spread = 6,
  c,
}: {
  x: number;
  y: number;
  w: number;
  count: number;
  spread?: number;
  c: Paints;
}) {
  const stone = mix(
    c.p.field[2],
    c.p.dark ? c.p.body[2] : c.p.ink,
    c.p.dark ? 0.4 : 0.12
  );
  return (
    <g>
      {Array.from({ length: count }, (_, k) => (
        <path
          key={k}
          d={roundRect(
            x - 4 - k * spread,
            y + k * 8,
            w + 8 + k * spread * 2,
            8,
            2
          )}
          fill={mix(stone, c.p.pale, k % 2 ? 0 : 0.18)}
        />
      ))}
    </g>
  );
}

function House({ c }: { c: Paints }) {
  const { p } = c;
  const wall = c.walls[0];
  return (
    <g>
      <ellipse
        cx={410}
        cy={GROUND + 4}
        rx={170}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.12}
      />
      <path
        d={`M530 256L552 248V${GROUND - 4}L530 ${GROUND}Z`}
        fill={mix(wall, p.ink, p.dark ? 0.3 : 0.18)}
      />
      <path d={roundRect(270, 250, 260, GROUND - 250, 3)} fill={wall} />
      <path d={roundRect(462, 150, 26, 80, 2)} fill={mix(c.roof, wall, 0.4)} />
      <path d={roundRect(458, 143, 34, 10, 3)} fill={mix(c.roof, p.ink, 0.2)} />
      <path d="M248 256L400 140L552 256Z" fill={c.roof} />
      <path
        d="M248 256L400 140L410 148L262 260Z"
        fill={mix(c.roof, p.pale, p.dark ? 0.06 : 0.14)}
      />
      <path
        d="M270 250L400 152L530 250Z"
        fill={mix(wall, p.pale, p.dark ? 0.02 : 0.1)}
      />
      <path d="M248 256L400 140L552 256" fill="none" {...rim(p.glow, 2, 0.5)} />
      <Pane x={386} y={194} w={28} h={28} c={c} i={4} arch />
      <Pane x={296} y={274} w={58} h={54} c={c} i={0} />
      <Pane x={446} y={274} w={58} h={54} c={c} i={1} />
      <Pane x={296} y={358} w={58} h={54} c={c} i={2} />
      <Pane x={446} y={358} w={58} h={54} c={c} i={3} />
      <Door x={376} y={364} w={48} h={GROUND - 364} c={c} color={c.door} />
      <Steps x={370} y={GROUND} w={60} count={2} c={c} />
    </g>
  );
}

function Cottage({ c, seed }: { c: Paints; seed: number }) {
  const { p } = c;
  const wall = c.walls[1];
  const next = random(subSeed(seed, 40));
  const blooms = [
    p.warm,
    mix(p.glow, '#e0779f', 0.6),
    p.pale,
    mix(p.warm, '#e0533a', 0.4),
  ];
  const box = (x: number) => (
    <g key={x}>
      {[0, 1, 2, 3, 4, 5].map(k => (
        <circle
          key={k}
          cx={x + 6 + k * 10}
          cy={n(398 - between(next, 0, 6))}
          r={5}
          fill={blooms[(k + Math.floor(x / 10)) % blooms.length]}
        />
      ))}
      <path
        d={roundRect(x - 2, 398, 64, 12, 3)}
        fill={mix(c.roof, p.ink, 0.15)}
      />
    </g>
  );
  return (
    <g>
      <ellipse
        cx={400}
        cy={GROUND + 4}
        rx={190}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.12}
      />
      <path d={roundRect(250, 316, 300, GROUND - 316, 4)} fill={wall} />
      <path d={roundRect(300, 222, 26, 70, 2)} fill={mix(c.roof, wall, 0.4)} />
      <path d={roundRect(296, 216, 34, 10, 3)} fill={mix(c.roof, p.ink, 0.2)} />
      <path
        d="M224 330Q226 318 240 310L300 250Q308 242 320 242H480Q492 242 500 250L560 310Q574 318 576 330Z"
        fill={c.roof}
      />
      <path
        d="M224 330Q226 318 240 310L300 250Q308 242 320 242H480Q492 242 500 250L560 310Q574 318 576 330"
        fill="none"
        {...rim(p.glow, 2, 0.5)}
      />
      <path
        d="M244 318H556"
        stroke={mix(c.roof, p.ink, 0.25)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Pane x={282} y={350} w={60} h={46} c={c} i={0} sill={false} />
      <Pane x={458} y={350} w={60} h={46} c={c} i={1} sill={false} />
      {box(282)}
      {box(458)}
      <Door x={374} y={358} w={52} h={GROUND - 358} c={c} color={c.door} />
      <Steps x={370} y={GROUND} w={60} count={1} c={c} />
    </g>
  );
}

/** The townhouses' left edges and the tops of their walls, the middle one a little taller. */
const ROW = [0, 1, 2].map(k => ({
  x: 248 + k * 102,
  top: k === 1 ? 206 : 214,
}));

function Townhouses({ c }: { c: Paints }) {
  const { p } = c;
  return (
    <g>
      <ellipse
        cx={400}
        cy={GROUND + 4}
        rx={180}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.12}
      />
      {/* The walls first, then the roofs over them, so each eave reaches
          over its neighbor's corner alike, then the doors and windows. */}
      {ROW.map(({ x, top }, k) => (
        <g key={k}>
          <path d={roundRect(x, top, 100, GROUND - top, 2)} fill={c.walls[k]} />
          <path
            d={`M${x} ${top}H${x + 100}`}
            stroke={p.ink}
            strokeOpacity={0.12}
            strokeWidth={6}
          />
        </g>
      ))}
      {ROW.map(({ x, top }, k) => (
        <g key={k}>
          <path
            d={`M${x - 6} ${top + 4}L${x + 50} ${top - 70}L${x + 106} ${top + 4}Z`}
            fill={c.roof}
          />
          <path
            d={`M${x - 6} ${top + 4}L${x + 50} ${top - 70}L${x + 106} ${top + 4}`}
            fill="none"
            {...rim(p.glow, 1.5, 0.45)}
          />
          <Pane
            x={x + 32}
            y={top - 34}
            w={36}
            h={34}
            c={c}
            i={k * 3 + 2}
            arch
            sill={false}
          />
        </g>
      ))}
      {ROW.map(({ x, top }, k) => (
        <g key={k}>
          <Pane x={x + 20} y={top + 26} w={60} h={62} c={c} i={k * 3} arch />
          <Pane x={x + 12} y={top + 128} w={34} h={50} c={c} i={k * 3 + 1} />
          <Door
            x={x + 56}
            y={GROUND - 84}
            w={34}
            h={60}
            c={c}
            color={k === 1 ? c.door : mix(c.door, p.ink, 0.25)}
            arch={false}
          />
          <Steps x={x + 54} y={GROUND - 24} w={38} count={3} spread={2} c={c} />
        </g>
      ))}
    </g>
  );
}

function Condo({ c }: { c: Paints }) {
  const { p, ids } = c;
  const wall = c.walls[2];
  const rail = mix(c.frame, p.ink, p.dark ? 0.3 : 0.45);
  return (
    <g>
      <ellipse
        cx={400}
        cy={GROUND + 4}
        rx={190}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.12}
      />
      <path
        d={`M550 132L574 124V${GROUND - 4}L550 ${GROUND}Z`}
        fill={mix(wall, p.ink, p.dark ? 0.3 : 0.18)}
      />
      <path d={roundRect(250, 130, 300, GROUND - 130, 3)} fill={wall} />
      <path
        d={roundRect(242, 122, 316, 14, 3)}
        fill={mix(wall, p.ink, 0.2)}
        {...rim(p.glow, 1.5, 0.45)}
      />
      {[0, 1, 2, 3].map(row =>
        [0, 1, 2].map(col => {
          const x = 274 + col * 92;
          const y = 150 + row * 52;
          const balcony = (row + col) % 2 === 0;
          return (
            <g key={`${row}-${col}`}>
              <Pane
                x={x}
                y={y}
                w={68}
                h={38}
                c={c}
                i={row * 3 + col}
                sill={!balcony}
              />
              {balcony ? (
                <g>
                  <path d={roundRect(x - 6, y + 28, 80, 4, 1)} fill={rail} />
                  <path
                    d={`M${x - 4} ${y + 32}V${y + 42}M${x + 72} ${y + 32}V${y + 42}`}
                    stroke={rail}
                    strokeWidth={2}
                  />
                  <path
                    d={roundRect(x - 6, y + 42, 80, 5, 1)}
                    fill={mix(wall, p.ink, 0.25)}
                  />
                </g>
              ) : null}
            </g>
          );
        })
      )}
      {/* The glass entrance under its canopy. */}
      <path
        d={roundRect(338, 376, 124, GROUND - 376, 2)}
        fill={ids.url('lobby')}
      />
      <path
        d={`M400 376V${GROUND}M369 376V${GROUND}M431 376V${GROUND}`}
        stroke={c.frame}
        strokeOpacity={p.dark ? 0.4 : 0.8}
        strokeWidth={3}
      />
      <path
        d={roundRect(326, 362, 148, 12, 3)}
        fill={mix(c.roof, p.ink, 0.1)}
        {...rim(p.glow, 1.5, 0.5)}
      />
      <circle
        cx={400}
        cy={390}
        r={p.dark ? 46 : 26}
        fill={ids.url('lamp')}
        className="home-front-breathe"
      />
      <Steps x={338} y={GROUND} w={124} count={1} c={c} />
    </g>
  );
}

function Modern({ c }: { c: Paints }) {
  const { p, ids } = c;
  const wall = c.walls[3];
  const boards = mix(c.roof, p.warm, p.dark ? 0.2 : 0.45);
  return (
    <g>
      <ellipse
        cx={410}
        cy={GROUND + 4}
        rx={200}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.12}
      />
      {/* The boarded wing, low at the right. */}
      <path d={roundRect(420, 300, 170, GROUND - 300, 2)} fill={boards} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => (
        <path
          key={k}
          d={`M${436 + k * 15} 300V${GROUND}`}
          stroke={p.ink}
          strokeOpacity={0.14}
          strokeWidth={2}
        />
      ))}
      <path
        d={roundRect(412, 290, 190, 12, 2)}
        fill={mix(c.roof, p.ink, 0.3)}
        {...rim(p.glow, 1.5, 0.45)}
      />
      <Pane x={446} y={324} w={120} h={58} c={c} i={2} sill={false} />
      {/* The main block, taller at the left. */}
      <path d={roundRect(222, 236, 210, GROUND - 236, 2)} fill={wall} />
      <path
        d={roundRect(208, 224, 240, 14, 2)}
        fill={mix(c.roof, p.ink, 0.3)}
        {...rim(p.glow, 1.5, 0.5)}
      />
      <Pane x={244} y={258} w={166} h={64} c={c} i={0} sill={false} />
      <Pane
        x={244}
        y={348}
        w={86}
        h={GROUND - 348 - 2}
        c={c}
        i={1}
        sill={false}
      />
      <path
        d={roundRect(348, 352, 50, GROUND - 352, 2)}
        fill={ids.url('lobby')}
      />
      <path
        d="M392 392V404"
        stroke={p.warm}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle
        cx={373}
        cy={342}
        r={p.dark ? 28 : 16}
        fill={ids.url('lamp')}
        className="home-front-breathe"
      />
      <circle cx={373} cy={342} r={3.5} fill={p.warm} />
      <Steps x={344} y={GROUND} w={58} count={1} c={c} />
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

export function HomeFront(props: HomeFrontProps) {
  const { seed = 1 } = props;
  const kind = kindOf(KINDS, props.kind);
  const label = props.label ?? KINDS[kind];
  const ids = useSceneIds('home-front', props.idPrefix);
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
  const path = dark
    ? mix(p.body[2], p.field[1], 0.4)
    : mix(p.field[2], p.warm, 0.22);

  const next = random(subSeed(seed, 1));
  const tints = [
    mix(p.body[0], p.pale, dark ? 0.15 : 0.5),
    mix(p.glow, p.pale, dark ? 0.1 : 0.62),
    mix(p.warm, p.pale, dark ? 0.1 : 0.45),
    dark ? mix(p.pale, p.field[2], 0.2) : mix(p.warm, p.pale, 0.72),
  ].map(t => (dark ? mix(t, p.field[0], 0.55) : t));
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const roofs = [
    mix(p.body[2], p.ink, 0.25),
    mix(p.warm, p.ink, 0.5),
    mix(p.glow, p.ink, 0.55),
  ];
  const roof = roofs[Math.floor(next() * roofs.length)];
  const doors = [
    mix(p.glow, p.ink, 0.3),
    mix(p.warm, '#c0392b', 0.55),
    p.body[1],
  ];
  const door = doors[Math.floor(next() * doors.length)];
  const litNext = random(subSeed(seed, 2));
  const lights = Array.from({ length: 16 }, () => litNext() < 0.55);
  const c: Paints = {
    p,
    ids,
    walls: order.map(i => tints[i]),
    roof,
    door: dark ? mix(door, p.ink, 0.25) : door,
    glass: dark ? mix(p.ink, p.body[1], 0.4) : mix(p.body[0], p.pale, 0.62),
    frame: p.pale,
    lit: i => lights[i % lights.length],
  };

  // The middle of the door the path leads from.
  const doorX = {
    house: 400,
    cottage: 400,
    townhouse: 423,
    condo: 400,
    modern: 373,
  }[kind];
  const sky = dark ? { x: 640, y: 112, r: 22 } : { x: 636, y: 118, r: 30 };
  const cloudNext = random(subSeed(seed, 3));
  const bumps = () =>
    [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(cloudNext, -0.12, 0.18)));
  const treeNext = random(subSeed(seed, 5));
  const leftScale = n(between(treeNext, 1, 1.25));
  const rightScale = n(between(treeNext, 0.85, 1.1));

  return (
    <SceneFrame
      {...props}
      name="home-front"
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
          id={ids.id('path')}
          stops={[
            [0, mix(path, p.pale, 0.15)],
            [1, path],
          ]}
        />
        <Linear
          id={ids.id('lobby')}
          stops={
            dark
              ? [
                  [0, mix(p.warm, p.pale, 0.4)],
                  [1, p.warm],
                ]
              : [
                  [0, mix(p.body[0], p.pale, 0.5)],
                  [1, mix(p.body[1], p.pale, 0.3)],
                ]
          }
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
          count={46}
          box={{ x: 0, y: 0, width: W, height: 300 }}
          palette={p}
          options={{
            r: [0.5, 1.5],
            spacing: 16,
            avoid: (x, y) =>
              (x - sky.x) * (x - sky.x) + (y - sky.y) * (y - sky.y) < 60 * 60 ||
              (x > 200 && x < 600 && y > 110),
          }}
        />
      ) : (
        <g>
          {[
            [150, 130, 0.9],
            [520, 92, 0.6],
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
                  n(80 * s),
                  n(20 * s),
                  bumps()
                )}
                fill={ids.url('cloud')}
                filter={ids.url('soft')}
              />
            </g>
          ))}
        </g>
      )}
      <circle
        cx={sky.x}
        cy={sky.y}
        r={dark ? 100 : 150}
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

      <path
        d={
          smooth([
            [-20, 360],
            [160, 334],
            [380, 352],
            [600, 326],
            [820, 342],
          ]) + 'V600H-20Z'
        }
        fill={ids.url('hill-far')}
        opacity={0.85}
      />
      <path
        d={
          smooth([
            [-20, 404],
            [200, 384],
            [440, 398],
            [660, 380],
            [820, 392],
          ]) + 'V600H-20Z'
        }
        fill={ids.url('hill-mid')}
      />
      <path
        d={
          smooth([
            [-20, 446],
            [240, 432],
            [560, 436],
            [820, 428],
          ]) + 'V600H-20Z'
        }
        fill={ids.url('grass')}
      />

      {/* The path from the door to the bottom edge, under the steps. */}
      <path
        d={`M${doorX - 20} 448C${doorX - 24} 500 352 548 318 600H482C448 548 ${doorX + 24} 500 ${doorX + 20} 448Z`}
        fill={ids.url('path')}
      />

      {kind === 'house' ? <House c={c} /> : null}
      {kind === 'cottage' ? <Cottage c={c} seed={seed} /> : null}
      {kind === 'townhouse' ? <Townhouses c={c} /> : null}
      {kind === 'condo' ? <Condo c={c} /> : null}
      {kind === 'modern' ? <Modern c={c} /> : null}

      {/* The trees, the farthest first. */}
      <Tree
        x={74}
        base={452}
        scale={0.7}
        leaf={mix(leaf, grassDeep, 0.3)}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 8)}
      />
      <Tree
        x={666}
        base={480}
        scale={rightScale}
        leaf={leaf}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 7)}
      />
      <Tree
        x={136}
        base={486}
        scale={leftScale}
        leaf={leaf}
        trunk={trunk}
        edge={p.glow}
        seed={subSeed(seed, 6)}
      />
    </SceneFrame>
  );
}
