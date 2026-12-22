/**
 * Fresh fruit: a few pieces of one fruit, two whole and a third cut in half,
 * resting on a broad leaf over a soft round glow, for a grocer's list of what
 * is in season. Its `kind` picks the fruit, oranges or guavas, and a new
 * fruit is a new entry in FRUIT and KINDS, drawn with the same pieces: a
 * whole fruit's skin, its stalk and leaf, and the face a halved one shows.
 * It floats on no field of its own: on a light page it takes a light
 * palette, its default, and on a dark page a dark one.
 * The fruit keeps its own colors in every palette, mixed a little toward the
 * palette's glow. Its sparkles twinkle. The seed turns the leaf and the fruit
 * a little, sizes them, and places the sparkles, the pores in the skin and
 * the seeds in the flesh.
 */
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  kindOf,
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
  type SceneProps,
} from '../scene-kit';

const W = 360;
const H = 260;

/** What each kind shows, in block.json's order; the first is the default. */
const KINDS = {
  orange:
    'Two whole oranges, one with a leaf on its stalk, and a third cut in half to show its segments, on a broad leaf among sparkles.',
  guava:
    'Two whole guavas, one with a leaf on its stalk, and a third cut in half to show its flesh and a ring of seeds, on a broad leaf among sparkles.',
} as const;
type Kind = keyof typeof KINDS;

/** Each fruit's own colors, before the palette tints them, and the marks that tell it apart. */
const FRUIT: Record<
  Kind,
  {
    /** The skin, lit to shaded. */
    skin: readonly [string, string, string];
    /** The small marks on the skin: an orange's pores, a guava's freckles. */
    pore: string;
    /** How many marks a whole fruit takes, and how far apart they keep. */
    pores: { count: number; spacing: number };
    /** What the blossom end shows: an orange's navel, or a guava's small crown. */
    end: 'navel' | 'crown';
    /** The cut face: the rind's edge, the pale ring inside it, the flesh lit to shaded. */
    rind: string;
    pith: string;
    flesh: readonly [string, string];
    /** What sits in the flesh, an orange's segment walls or a guava's ring of seeds, and its color. */
    face: 'segments' | 'seeds';
    detail: string;
  }
> = {
  orange: {
    skin: ['#ffc06a', '#f7932b', '#d8641a'],
    pore: '#ffd08a',
    pores: { count: 26, spacing: 7 },
    end: 'navel',
    rind: '#f28a1e',
    pith: '#fde7c4',
    flesh: ['#ffc874', '#f99a2e'],
    face: 'segments',
    detail: '#fde7c4',
  },
  guava: {
    skin: ['#d6e88a', '#9cc84a', '#5f9a2e'],
    pore: '#4f7f26',
    pores: { count: 16, spacing: 10 },
    end: 'crown',
    rind: '#86b53c',
    pith: '#f4f1d0',
    flesh: ['#fbb7b9', '#ee6f7e'],
    face: 'seeds',
    detail: '#f8ecc8',
  },
};

const LEAF = { light: '#7cc96b', dark: '#3f9a5c', vein: '#c4ecb6' };
/** The broad leaf under the fruit: its length and width. */
const LEAF_LENGTH = 280;
const LEAF_WIDTH = 110;
/**
 * How far across a side vein starting `t` of the way up the leaf reaches,
 * shorter as the leaf narrows toward its tip, so no vein runs past its edge.
 */
const vein = (t: number) => n(LEAF_WIDTH * 0.34 * (1 - t));
const STALK = '#5a3a1c';

/** A pointed leaf from (0, 0) up to (0, -length), `width` across. */
const leafPath = (length: number, width: number): string =>
  `M0 0C${n(width * 0.62)} ${n(-length * 0.22)} ${n(width * 0.55)} ${n(-length * 0.72)} 0 ${n(-length)}` +
  `C${n(-width * 0.55)} ${n(-length * 0.72)} ${n(-width * 0.62)} ${n(-length * 0.22)} 0 0Z`;

/** The halved fruit's face: its middle, and its half-width and half-height, tilted toward us. */
const HALF = { x: 192, y: 186, rx: 58, ry: 26, depth: 34 };

/** The walls between an orange's segments, as points round a circle 1 across. */
const WALLS = Array.from({ length: 10 }, (_, i) => polar(0, 0, 1, i * 36 + 18));

export interface FreshFruitProps extends SceneProps {
  kind?: Kind;
}

export function FreshFruit(props: FreshFruitProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('fresh-fruit', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const fruit = FRUIT[kind];
  const next = random(subSeed(seed, 1));
  /** A fruit color mixed a little toward the palette's glow. */
  const tint = (color: string) => mix(color, p.glow, p.dark ? 0.12 : 0.08);
  const edge = p.dark ? p.glow : mix(p.glow, p.ink, 0.2);
  // The sparkles sit on the page, not on a field of the scene's own, so on a
  // light palette they take its gold and glow deepened, which read on a white
  // page, never its pale.
  const specks = p.dark
    ? p
    : {
        ...p,
        pale: shade(p.warm, -0.3),
        warm: shade(p.warm, -0.3),
        glow: shade(p.glow, -0.15),
      };

  const leafTurn = n(62 + between(next, -5, 5));
  const back = { x: 126, y: 140, r: n(between(next, 52, 58)) };
  const side = { x: 238, y: 132, r: n(between(next, 44, 50)) };
  // Where the smaller fruit's blossom end shows, round its lower right.
  const [endX, endY] = polar(
    side.x,
    side.y,
    side.r * 0.54,
    58 + between(next, -20, 20)
  );
  const pores = (r: number, part: number) =>
    scatter(
      subSeed(seed, part),
      fruit.pores.count,
      { x: -r, y: -r, width: r * 2, height: r * 2 },
      {
        r: [0.9, 1.6],
        avoid: (x, y) => x * x + y * y > (r - 6) * (r - 6),
        spacing: fruit.pores.spacing,
      }
    );
  // A guava's seeds round the middle of its tilted face, each pointing out
  // from the middle as the face's squash leaves it: turned by the sine and
  // cosine of its own place on the oval, worked out with arithmetic alone.
  const seedRing = Array.from({ length: 14 }, (_, i) => {
    const [cx, cy] = polar(0, 0, 1, i * 25.71 + between(next, -6, 6));
    const reach = between(next, 0.48, 0.58);
    const x = cx * reach * HALF.rx;
    const y = cy * reach * HALF.ry;
    const length = Math.sqrt(x * x + y * y);
    return { x: n(x), y: n(y), cos: n(x / length), sin: n(y / length) };
  });
  const onFruit = (x: number, y: number) =>
    x > 40 && x < 330 && y > 50 && y < 236;

  /** A whole fruit at (x, y), `r` across its half, with its pores. */
  const whole = (x: number, y: number, r: number, part: number) => (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={ids.url('skin')} {...rim(edge, 1.2, 0.45)} />
      {pores(r, part).map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill={tint(fruit.pore)}
          opacity={0.55}
        />
      ))}
      <ellipse
        cx={n(-r * 0.34)}
        cy={n(-r * 0.36)}
        rx={n(r * 0.24)}
        ry={n(r * 0.15)}
        fill="#ffffff"
        opacity={0.32}
        transform={`rotate(-30 ${n(-r * 0.34)} ${n(-r * 0.36)})`}
      />
    </g>
  );

  return (
    <SceneFrame
      {...props}
      name="fresh-fruit"
      width={W}
      height={H}
      label={label}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, p.dark ? 0.3 : 0.2],
            [0.6, p.glow, p.dark ? 0.08 : 0.05],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('disc')}
          cx={0.45}
          cy={0.4}
          stops={[
            [0, mix(p.warm, p.pale, 0.55), p.dark ? 0.35 : 0.7],
            [1, mix(p.warm, p.glow, 0.4), p.dark ? 0.18 : 0.36],
          ]}
        />
        <Radial
          id={ids.id('skin')}
          cx={0.36}
          cy={0.32}
          r={0.72}
          stops={[
            [0, tint(fruit.skin[0])],
            [0.5, tint(fruit.skin[1])],
            [1, tint(fruit.skin[2])],
          ]}
        />
        <Linear
          id={ids.id('side')}
          stops={[
            [0, tint(fruit.skin[1])],
            [1, tint(fruit.skin[2])],
          ]}
        />
        <Radial
          id={ids.id('flesh')}
          stops={[
            [0, tint(fruit.flesh[0])],
            [1, tint(fruit.flesh[1])],
          ]}
        />
        <Linear
          id={ids.id('leaf')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, tint(LEAF.light)],
            [1, tint(LEAF.dark)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.4} />
      </defs>

      <ellipse cx={180} cy={136} rx={172} ry={122} fill={ids.url('halo')} />
      <circle cx={180} cy={132} r={104} fill={ids.url('disc')} />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={14}
          box={{ x: 10, y: 10, width: W - 20, height: H - 20 }}
          palette={specks}
          options={{ r: [1.2, 2.8], avoid: onFruit, spacing: 30 }}
        />
      </g>
      <ellipse
        cx={184}
        cy={226}
        rx={138}
        ry={10}
        fill={p.ink}
        opacity={p.dark ? 0.35 : 0.14}
      />

      {/* The broad leaf the fruit rests on, lying behind it. */}
      <g transform={`translate(58 220) rotate(${leafTurn})`}>
        <path
          d={leafPath(LEAF_LENGTH, LEAF_WIDTH)}
          fill={ids.url('leaf')}
          {...rim(edge, 1.2, 0.35)}
        />
        <path
          d={`M0 0Q5 ${-LEAF_LENGTH / 2} 0 ${n(-LEAF_LENGTH * 0.94)}`}
          fill="none"
          stroke={tint(LEAF.vein)}
          strokeOpacity={0.6}
          strokeWidth={2}
        />
        {[0.24, 0.42, 0.6, 0.78].map(t => (
          <path
            key={t}
            d={`M1 ${n(-LEAF_LENGTH * t)}L${vein(t)} ${n(-LEAF_LENGTH * (t + 0.08))}M-1 ${n(-LEAF_LENGTH * t)}L${-vein(t)} ${n(-LEAF_LENGTH * (t + 0.08))}`}
            stroke={tint(LEAF.vein)}
            strokeOpacity={0.35}
            strokeWidth={1.5}
          />
        ))}
      </g>

      {/* Two whole fruits behind: the smaller turned to show its blossom
          end, an orange's navel or a guava's small crown, and the larger
          with its stalk and a leaf. */}
      <g>
        {whole(side.x, side.y, side.r, 3)}
        <g transform={`translate(${n(endX)} ${n(endY)})`}>
          {fruit.end === 'crown' ? (
            <g stroke={tint(STALK)} strokeWidth={1.6} strokeLinecap="round">
              {[0, 72, 144, 216, 288].map(a => (
                <path key={a} d={`M0 0L${pt(polar(0, 0, 4.5, a - 90))}`} />
              ))}
            </g>
          ) : (
            <circle
              r={3}
              fill="none"
              stroke={tint(shade(fruit.skin[2], -0.15))}
              strokeWidth={1.4}
            />
          )}
          <circle r={1.4} fill={tint(STALK)} />
        </g>
      </g>
      {whole(back.x, back.y, back.r, 4)}
      <g transform={`translate(${back.x} ${n(back.y - back.r)})`}>
        <path
          d={leafPath(34, 16)}
          fill={ids.url('leaf')}
          transform="translate(4 -2) rotate(58)"
        />
        <path
          d="M0 2L2 -9"
          stroke={tint(STALK)}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </g>

      {/* The third, cut in half, its face tilted up toward us. */}
      <g transform={`translate(${HALF.x} ${HALF.y})`}>
        <path
          d={`M${-HALF.rx} 0A${HALF.rx} ${HALF.depth} 0 0 0 ${HALF.rx} 0Z`}
          fill={ids.url('side')}
          {...rim(edge, 1.2, 0.45)}
        />
        <ellipse rx={HALF.rx} ry={HALF.ry} fill={tint(fruit.rind)} />
        <ellipse
          rx={n(HALF.rx - 4)}
          ry={n(HALF.ry - 3)}
          fill={tint(fruit.pith)}
        />
        <ellipse
          rx={n(HALF.rx - 8)}
          ry={n(HALF.ry - 6)}
          fill={ids.url('flesh')}
        />
        {fruit.face === 'segments' ? (
          <g
            fill="none"
            stroke={tint(fruit.detail)}
            strokeWidth={1.6}
            strokeLinecap="round"
          >
            {WALLS.map(([x, y], i) => (
              <path
                key={i}
                d={`M0 0L${pt([x * (HALF.rx - 9), y * (HALF.ry - 7)])}`}
              />
            ))}
            <ellipse rx={4} ry={2} fill={tint(fruit.detail)} />
          </g>
        ) : (
          <g>
            <ellipse
              rx={n(HALF.rx * 0.36)}
              ry={n(HALF.ry * 0.36)}
              fill={tint(shade(fruit.flesh[1], -0.08))}
            />
            {seedRing.map((s, i) => (
              <ellipse
                key={i}
                rx={2.6}
                ry={1.7}
                fill={tint(fruit.detail)}
                transform={`matrix(${s.cos} ${s.sin} ${n(-s.sin)} ${s.cos} ${s.x} ${s.y})`}
              />
            ))}
          </g>
        )}
        <path
          d={`M${n(-HALF.rx * 0.62)} ${n(-HALF.ry * 0.5)}Q0 ${n(-HALF.ry * 0.95)} ${n(HALF.rx * 0.5)} ${n(-HALF.ry * 0.62)}`}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.4}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </g>
    </SceneFrame>
  );
}
