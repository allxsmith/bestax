/**
 * Fruit slices: sliced oranges, lemons, limes and kiwis, pineapple rings,
 * halved strawberries, blueberries and sprigs of mint scattered over the
 * palette's field, for a banner behind a grocer's or a juice bar's title. A
 * calm band runs across the middle, clear of fruit and deeper than a deep
 * field, or paler than a light one, so a title set over it reads at any
 * width. The fruit runs off every edge, so a box of any shape crops it as a
 * cloth crops a pattern, and drops of juice glint among the slices. The
 * fruit keeps its own colors in every palette, mixed a little toward the
 * palette's glow. The seed scatters the fruit, picks and turns each piece,
 * and places the drops.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  polar,
  pt,
  random,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1920;
const H = 400;
/** The middle of the calm band, and how far it runs each side of that. */
const MID = 200;
const CALM = 60;
/**
 * How far the largest piece reaches from its middle at its largest, its
 * shadow included: a strawberry's leaves, 58 out, times 1.12, and the
 * shadow's offset. No piece's middle comes nearer the band than this.
 */
const REACH = 76;
/** The leaves on a strawberry's top, by how far each leans. */
const CALYX = [-60, -25, 0, 25, 60] as const;
/** A mint sprig's stem. */
const STEM = 'M0 46C2 20 -2 -10 0 -36';

/** The fruit's own colors, before the palette tints them. */
const CITRUS = {
  orange: {
    rind: '#f28a1e',
    edge: '#c9561a',
    pith: '#fde7c4',
    flesh: '#f99a2e',
    light: '#ffc874',
  },
  lemon: {
    rind: '#f2cf2a',
    edge: '#c99a16',
    pith: '#fdf5cf',
    flesh: '#f6d84a',
    light: '#fff2a6',
  },
  lime: {
    rind: '#5fae3a',
    edge: '#2f7a26',
    pith: '#e7f5c8',
    flesh: '#9ed05a',
    light: '#d2ec98',
  },
} as const;
type Citrus = keyof typeof CITRUS;

const FRUIT = {
  kiwiSkin: '#8c6a3c',
  kiwiFlesh: '#7dbb34',
  kiwiLight: '#c6e47e',
  kiwiCore: '#f3f0cf',
  kiwiSeed: '#1d1a12',
  pineapple: '#f7c948',
  pineappleEdge: '#d98e1b',
  pineappleFiber: '#fde49a',
  strawberry: '#e0373c',
  strawberryDeep: '#a81c2c',
  strawberryHeart: '#fbd3cf',
  strawberrySeed: '#f6d46b',
  blueberry: '#5068c2',
  blueberryDeep: '#26306a',
  blueberryBloom: '#a9b8e6',
  mint: '#46b46f',
  mintDeep: '#2b8150',
  mintVein: '#a6e3bb',
};

/** The pieces, each drawn once round (0, 0) about 50 across its half, and their share of the scatter. */
const KINDS = [
  ['orange', 0.2],
  ['lemon', 0.14],
  ['lime', 0.14],
  ['kiwi', 0.14],
  ['pineapple', 0.12],
  ['strawberry', 0.1],
  ['blueberries', 0.08],
  ['mint', 0.08],
] as const;
type Kind = (typeof KINDS)[number][0];

/** Which piece a speck's tint picks, by the shares above. */
function kindOf(tint: number): Kind {
  let edge = 0;
  for (const [kind, share] of KINDS) {
    edge += share;
    if (tint < edge) return kind;
  }
  return KINDS[0][0];
}

/** Smaller pieces drawn a little smaller still, so the slices lead. */
const SCALE: Partial<Record<Kind, number>> = { blueberries: 0.82, mint: 0.9 };

/** A circle as a path, so a ring can cut its hole with the even-odd rule. */
const circle = (r: number) =>
  `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;

/** A citrus slice's segments: ten wedges round a small core. */
const SEGMENTS = Array.from({ length: 10 }, (_, i) => {
  const from = i * 36 + 2.4;
  const to = (i + 1) * 36 - 2.4;
  const outer = 40;
  return (
    `M${pt(polar(0, 0, 5.5, (from + to) / 2))}L${pt(polar(0, 0, outer, from))}` +
    `A${outer} ${outer} 0 0 1 ${pt(polar(0, 0, outer, to))}Z`
  );
});

/** The kiwi's seeds: a ring of small dark drops round its core, each a little off the ring. */
const KIWI_SEEDS = (() => {
  const next = random(41);
  return Array.from({ length: 20 }, (_, i) => {
    const angle = i * 18 + between(next, -5, 5);
    const reach = between(next, 0.4, 0.52);
    const [x, y] = polar(0, 0, reach, angle);
    return { x: n(46 * x), y: n(40 * y), angle: n(angle) };
  });
})();

/** A strawberry halved lengthwise, its tip down, about 50 from its middle to its tip. */
const BERRY =
  'M0 -36C20 -48 44 -32 40 -6C36 20 14 38 0 48C-14 38 -36 20 -40 -6C-44 -32 -20 -48 0 -36Z';
const BERRY_HEART =
  'M0 -24C13 -32 28 -20 25 -3C22 14 9 26 0 32C-9 26 -22 14 -25 -3C-28 -20 -13 -32 0 -24Z';

/** A pointed leaf along -y from (0, 0), `length` long and `width` across. */
const leaf = (length: number, width: number) =>
  `M0 0C${n(width * 0.62)} ${n(-length * 0.2)} ${n(width * 0.5)} ${n(-length * 0.75)} 0 ${n(-length)}` +
  `C${n(-width * 0.5)} ${n(-length * 0.75)} ${n(-width * 0.62)} ${n(-length * 0.2)} 0 0Z`;

/** A sprig of mint: its leaves, each [x, y, degrees, length, width], off a stem. */
const MINT: readonly (readonly [number, number, number, number, number])[] = [
  [0, -34, 0, 30, 22],
  [-2, -12, -58, 34, 24],
  [2, -12, 58, 34, 24],
  [-2, 12, -64, 30, 22],
  [2, 12, 64, 30, 22],
];

/** The blueberries in a cluster: [x, y, radius]. */
const BLUEBERRIES: readonly (readonly [number, number, number])[] = [
  [-16, 8, 19],
  [16, 10, 18],
  [0, -16, 19],
];

export function FruitSlices(props: SceneProps) {
  const {
    seed = 1,
    label = 'Sliced oranges, lemons, limes and kiwis, pineapple rings, strawberries, blueberries and mint leaves scattered round a calm band across the middle.',
  } = props;
  const ids = useSceneIds('fruit-slices', props.idPrefix);
  const href = (part: string) => `#${ids.id(part)}`;
  const p = paletteFor(props, 'ember');
  /** A fruit color mixed a little toward the palette's glow. */
  const tint = (color: string) => mix(color, p.glow, p.dark ? 0.1 : 0.06);

  // Each piece's middle keeps to a strip above or below the band, a piece's
  // reach away from it, so even the largest only meets the band's edge and a
  // title over it crosses no fruit. Each strip runs past the frame, so the
  // fruit runs off every edge.
  const depth = H / 2 - CALM - REACH + 40;
  const strip = (part: number, top: number) =>
    scatter(
      subSeed(seed, part),
      60,
      { x: -40, y: top, width: W + 80, height: depth },
      { r: [0.68, 1.12], spacing: 90 }
    );
  const pieces = [...strip(1, -40), ...strip(4, MID + CALM + REACH)];
  const turn = random(subSeed(seed, 2));
  const placed = pieces.map(s => {
    const kind = kindOf(s.tint);
    return {
      kind,
      x: s.x,
      y: s.y,
      angle: n(between(turn, 0, 360)),
      scale: n(s.r * (SCALE[kind] ?? 1)),
    };
  });
  const shadowOf = (kind: Kind) =>
    kind === 'orange' || kind === 'lemon' || kind === 'lime'
      ? 'citrus-shadow'
      : `${kind}-shadow`;
  // The drops sit on the field, so on a light palette they take its gold
  // and glow deepened, which read there, never its pale.
  const drops = p.dark
    ? p
    : {
        ...p,
        pale: shade(p.glow, -0.15),
        glow: shade(p.glow, -0.15),
        warm: shade(p.warm, -0.3),
      };
  // The band deepens a deep field, for a light title, and pales a light one,
  // for a dark title.
  const band = p.dark ? p.ink : p.pale;

  return (
    <SceneFrame
      {...props}
      name="fruit-slices"
      width={W}
      height={H}
      label={label}
    >
      <defs>
        <Linear
          id={ids.id('band')}
          stops={[
            [0, band, 0],
            [0.3, band, p.dark ? 0.55 : 0.85],
            [0.7, band, p.dark ? 0.55 : 0.85],
            [1, band, 0],
          ]}
        />
        {(Object.keys(CITRUS) as Citrus[]).map(kind => (
          <g key={kind}>
            <Radial
              id={ids.id(`${kind}-rind`)}
              stops={[
                [0.8, tint(CITRUS[kind].rind)],
                [1, tint(CITRUS[kind].edge)],
              ]}
            />
            <Radial
              id={ids.id(`${kind}-flesh`)}
              cx={0.5}
              cy={0.45}
              stops={[
                [0, tint(CITRUS[kind].light)],
                [1, tint(CITRUS[kind].flesh)],
              ]}
            />
          </g>
        ))}
        <Radial
          id={ids.id('kiwi-flesh')}
          stops={[
            [0.2, tint(FRUIT.kiwiLight)],
            [1, tint(FRUIT.kiwiFlesh)],
          ]}
        />
        <Radial
          id={ids.id('pineapple-flesh')}
          stops={[
            [0.3, tint(shade(FRUIT.pineapple, 0.3))],
            [1, tint(FRUIT.pineapple)],
          ]}
        />
        <Linear
          id={ids.id('strawberry-skin')}
          stops={[
            [0, tint(FRUIT.strawberry)],
            [1, tint(FRUIT.strawberryDeep)],
          ]}
        />
        <Radial
          id={ids.id('strawberry-flesh')}
          cy={0.35}
          stops={[
            [0, tint(FRUIT.strawberryHeart)],
            [1, tint(mix(FRUIT.strawberryHeart, FRUIT.strawberry, 0.55))],
          ]}
        />
        <Radial
          id={ids.id('blueberry')}
          cx={0.38}
          cy={0.34}
          r={0.66}
          stops={[
            [0, tint(shade(FRUIT.blueberry, 0.2))],
            [1, tint(FRUIT.blueberryDeep)],
          ]}
        />
        <Linear
          id={ids.id('leaf')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, tint(FRUIT.mint)],
            [1, tint(FRUIT.mintDeep)],
          ]}
        />

        {/* Each piece, drawn once and placed by <use> wherever the seed puts it. */}
        {(Object.keys(CITRUS) as Citrus[]).map(kind => (
          <g key={kind} id={ids.id(kind)}>
            <circle r={50} fill={ids.url(`${kind}-rind`)} />
            <circle r={45} fill={tint(CITRUS[kind].pith)} />
            {SEGMENTS.map((d, i) => (
              <path key={i} d={d} fill={ids.url(`${kind}-flesh`)} />
            ))}
            <circle r={4} fill={tint(CITRUS[kind].pith)} />
            <path
              d="M-30 -28A41 41 0 0 1 4 -40"
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.45}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>
        ))}
        <g id={ids.id('kiwi')}>
          <ellipse rx={50} ry={44} fill={tint(FRUIT.kiwiSkin)} />
          <ellipse rx={46} ry={40} fill={ids.url('kiwi-flesh')} />
          {Array.from({ length: 14 }, (_, i) => {
            const [x1, y1] = polar(0, 0, 1, i * 25.71);
            return (
              <path
                key={i}
                d={`M${n(x1 * 13)} ${n(y1 * 10)}L${n(x1 * 40)} ${n(y1 * 34)}`}
                stroke={tint(FRUIT.kiwiLight)}
                strokeOpacity={0.5}
                strokeWidth={1.4}
              />
            );
          })}
          {KIWI_SEEDS.map((s, i) => (
            <ellipse
              key={i}
              rx={3}
              ry={1.6}
              fill={FRUIT.kiwiSeed}
              transform={`translate(${s.x} ${s.y}) rotate(${s.angle})`}
            />
          ))}
          <ellipse rx={11} ry={8} fill={tint(FRUIT.kiwiCore)} />
        </g>
        <g id={ids.id('pineapple')}>
          <path
            d={circle(50) + circle(15)}
            fillRule="evenodd"
            fill={ids.url('pineapple-flesh')}
          />
          {Array.from({ length: 18 }, (_, i) => {
            const angle = i * 20;
            return (
              <path
                key={i}
                d={`M${pt(polar(0, 0, 19, angle))}L${pt(polar(0, 0, 45, angle))}`}
                stroke={tint(FRUIT.pineappleFiber)}
                strokeOpacity={0.6}
                strokeWidth={2}
                strokeLinecap="round"
              />
            );
          })}
          <path
            d={circle(48.5) + circle(15)}
            fill="none"
            stroke={tint(FRUIT.pineappleEdge)}
            strokeWidth={3}
          />
        </g>
        <g id={ids.id('strawberry')}>
          <path d={BERRY} fill={ids.url('strawberry-skin')} />
          <path d={BERRY_HEART} fill={ids.url('strawberry-flesh')} />
          <path
            d="M0 -22C3 -4 3 14 0 28"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.55}
            strokeWidth={3}
            strokeLinecap="round"
          />
          {[
            [-30, -14],
            [30, -14],
            [-31, 4],
            [31, 4],
            [-24, 22],
            [24, 22],
            [-12, 36],
            [12, 36],
          ].map(([x, y]) => (
            <ellipse
              key={`${x} ${y}`}
              cx={x}
              cy={y}
              rx={1.8}
              ry={2.6}
              fill={tint(FRUIT.strawberrySeed)}
            />
          ))}
          {CALYX.map(a => (
            <path
              key={a}
              d={leaf(20, 10)}
              fill={ids.url('leaf')}
              transform={`translate(0 -38) rotate(${a})`}
            />
          ))}
        </g>
        <g id={ids.id('blueberries')}>
          {BLUEBERRIES.map(([x, y, r]) => (
            <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
              <circle r={r} fill={ids.url('blueberry')} />
              <circle
                r={r}
                fill="none"
                stroke={tint(FRUIT.blueberryBloom)}
                strokeOpacity={0.35}
                strokeWidth={1.5}
              />
              <path
                d="M-4 -4L4 4M4 -4L-4 4M0 -5.5V5.5"
                transform={`translate(${n(r * 0.2)} ${n(-r * 0.2)})`}
                stroke={tint(FRUIT.blueberryDeep)}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
              <ellipse
                cx={n(-r * 0.38)}
                cy={n(-r * 0.4)}
                rx={n(r * 0.24)}
                ry={n(r * 0.14)}
                fill={tint(FRUIT.blueberryBloom)}
                opacity={0.6}
              />
            </g>
          ))}
        </g>
        <g id={ids.id('mint')}>
          <path
            d={STEM}
            fill="none"
            stroke={tint(FRUIT.mintDeep)}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          {MINT.map(([x, y, a, length, width]) => (
            <g
              key={`${x} ${y} ${a}`}
              transform={`translate(${x} ${y}) rotate(${a})`}
            >
              <path d={leaf(length, width)} fill={ids.url('leaf')} />
              <path
                d={`M0 -2V${n(-length * 0.88)}`}
                stroke={tint(FRUIT.mintVein)}
                strokeOpacity={0.7}
                strokeWidth={1.4}
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {/* The shadow each piece casts, its outline alone. */}
        <path id={ids.id('citrus-shadow')} d={circle(50)} />
        <ellipse id={ids.id('kiwi-shadow')} rx={50} ry={44} />
        <path
          id={ids.id('pineapple-shadow')}
          d={circle(50) + circle(15)}
          fillRule="evenodd"
        />
        <g id={ids.id('strawberry-shadow')}>
          <path d={BERRY} />
          {CALYX.map(a => (
            <path
              key={a}
              d={leaf(20, 10)}
              transform={`translate(0 -38) rotate(${a})`}
            />
          ))}
        </g>
        <g id={ids.id('blueberries-shadow')}>
          {BLUEBERRIES.map(([x, y, r]) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
        <g id={ids.id('mint-shadow')}>
          <path
            d={STEM}
            fill="none"
            stroke={p.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          {MINT.map(([x, y, a, length, width]) => (
            <path
              key={`${x} ${y} ${a}`}
              d={leaf(length, width)}
              transform={`translate(${x} ${y}) rotate(${a})`}
            />
          ))}
        </g>
      </defs>

      <Field ids={ids} palette={p} width={W} height={H} />
      <rect
        x={0}
        y={MID - CALM}
        width={W}
        height={CALM * 2}
        fill={ids.url('band')}
      />

      {/* Every shadow first, so none falls across a piece it lies under. */}
      <g fill={p.ink} opacity={p.dark ? 0.4 : 0.16}>
        {placed.map((piece, i) => (
          <use
            key={i}
            href={href(shadowOf(piece.kind))}
            transform={`translate(${n(piece.x + 5)} ${n(piece.y + 7)}) rotate(${piece.angle}) scale(${piece.scale})`}
          />
        ))}
      </g>
      {placed.map((piece, i) => (
        <use
          key={i}
          href={href(piece.kind)}
          transform={`translate(${piece.x} ${piece.y}) rotate(${piece.angle}) scale(${piece.scale})`}
        />
      ))}

      <Stars
        seed={subSeed(seed, 3)}
        count={30}
        box={{ x: 10, y: 10, width: W - 20, height: H - 20 }}
        palette={drops}
        options={{
          r: [1.2, 2.8],
          avoid: (_, y) => y > MID - CALM && y < MID + CALM,
          spacing: 44,
        }}
      />
    </SceneFrame>
  );
}
