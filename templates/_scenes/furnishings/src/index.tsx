/**
 * Furnishings: the pieces a furniture store sells beside its sofa, each in
 * the studio a product picture is taken in. Its kinds are an ottoman, a
 * cushion, a folded throw, a side table and a floor lamp.
 *
 * The palette is the piece's options, as it is for the sofa these sit
 * beside. Its `body` is the fabric, lit to shaded, its `warm` is the wood of
 * a leg or a table, and its `glow` is the lamplight, so a page that hands
 * the scene a palette built from a fabric and a wood gets the piece in them.
 * Its `field` is the studio backdrop.
 *
 * The seed lays the loops of the weave, the leaves of the plant and the
 * small lights round the lamp.
 */
import {
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  kindOf,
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
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 600;
const H = 450;

/** Each kind, with what its picture shows, as block.json's `kinds` has them. */
const KINDS = {
  ottoman: 'An upholstered ottoman on tapered wooden legs.',
  cushion: 'A plump upholstered cushion with a piped edge.',
  throw: 'A folded throw blanket with a fringe along one edge.',
  'side-table':
    'A round wooden side table on a pedestal, with a small plant in a pot.',
  lamp: 'A floor lamp with a shade on three slender legs, lit among small lights.',
} as const;

/** A kind of the furnishings scene: one piece. */
export type FurnishingsKind = keyof typeof KINDS;

export interface FurnishingsProps extends SceneProps {
  kind?: FurnishingsKind;
}

/** A leaf, before the palette tints it. */
const LEAF = '#6f9a64';

/** The cushion's outline, and its piping just inside. */
const CUSHION =
  'M178 150Q300 128 422 150Q446 225 422 300Q300 322 178 300Q154 225 178 150Z';
const CUSHION_PIPING =
  'M188 160Q300 140 412 160Q434 225 412 290Q300 310 188 290Q166 225 188 160Z';

/**
 * Where each piece stands: how much larger than its own drawing it is shown
 * and the point it grows from, then its shadow's centre and reach. The
 * cushion and the throw lie on the backdrop, so the studio shows no floor
 * under them.
 */
const STAGE: Record<
  FurnishingsKind,
  {
    scale: number;
    about: readonly [number, number];
    shadow: readonly [number, number, number];
    floor: boolean;
  }
> = {
  ottoman: {
    scale: 1.45,
    about: [300, 372],
    shadow: [300, 372, 200],
    floor: true,
  },
  cushion: {
    scale: 1.25,
    about: [300, 225],
    shadow: [300, 358, 180],
    floor: false,
  },
  throw: {
    scale: 1.2,
    about: [300, 232],
    shadow: [300, 352, 205],
    floor: false,
  },
  'side-table': {
    scale: 1.08,
    about: [300, 372],
    shadow: [300, 376, 120],
    floor: true,
  },
  lamp: { scale: 1, about: [300, 372], shadow: [300, 376, 110], floor: true },
};

/** What every piece is painted with. */
interface Paint {
  ids: SceneIds;
  p: Palette;
  /** The thin outline round whatever meets the field. */
  edge: string;
  /** The wood of a leg or a table. */
  wood: string;
}

/**
 * The fabric's fills: `lit` top to bottom, `deep` for a face turned from the
 * light, the sheen, and the weave, a tile of loops the seed lays.
 */
function Fabric({ ids, p, seed }: { ids: SceneIds; p: Palette; seed: number }) {
  const [lit, tone, deep] = p.body;
  // A loop of the weave catches the light or sits in shadow, in the fabric's
  // own color, so it reads on a pale fabric and a deep one alike.
  const raised = shade(lit, 0.4);
  const sunk = shade(deep, -0.45);
  const loops = scatter(
    subSeed(seed, 1),
    22,
    { x: 2.5, y: 2.5, width: 35, height: 31 },
    { r: [0.8, 1.7], spacing: 5 }
  );
  return (
    <>
      <Linear
        id={ids.id('lit')}
        stops={[
          [0, lit],
          [0.55, tone],
          [1, deep],
        ]}
      />
      <Linear
        id={ids.id('deep')}
        stops={[
          [0, tone],
          [1, shade(deep, -0.12)],
        ]}
      />
      <Radial
        id={ids.id('sheen')}
        cx={0.45}
        cy={0.3}
        r={0.65}
        stops={[
          [0, p.pale, 0.16],
          [1, p.pale, 0],
        ]}
      />
      <pattern
        id={ids.id('weave')}
        width={40}
        height={36}
        patternUnits="userSpaceOnUse"
      >
        {loops.map((loop, i) => (
          <circle
            key={i}
            cx={loop.x}
            cy={loop.y}
            r={loop.r}
            fill="none"
            stroke={loop.tint < 0.68 ? raised : sunk}
            strokeOpacity={loop.tint < 0.68 ? 0.3 : 0.2}
            strokeWidth={0.8}
          />
        ))}
      </pattern>
    </>
  );
}

/**
 * A piece of upholstery: its fill, the weave and the sheen over it, a piping
 * line just inside its edge, and an outline where it meets the field.
 */
function Pad({
  paint,
  x,
  y,
  width,
  height,
  r,
  fill = 'lit',
  edged = false,
  piping = true,
}: {
  paint: Paint;
  x: number;
  y: number;
  width: number;
  height: number;
  r: number;
  fill?: 'lit' | 'deep';
  edged?: boolean;
  piping?: boolean;
}) {
  const { ids, p, edge } = paint;
  const box = { x, y, width, height, rx: r };
  return (
    <g>
      <rect {...box} fill={ids.url(fill)} />
      <rect {...box} fill={ids.url('weave')} />
      <rect {...box} fill={ids.url('sheen')} />
      {piping ? (
        <rect
          x={x + 1.5}
          y={y + 1.5}
          width={width - 3}
          height={height - 3}
          rx={Math.max(0, r - 1.5)}
          fill="none"
          stroke={p.ink}
          strokeOpacity={0.16}
          strokeWidth={1.5}
        />
      ) : null}
      {edged ? <rect {...box} fill="none" {...rim(edge, 1.8, 0.55)} /> : null}
    </g>
  );
}

/** A tapered leg, its top at (x, y), with a lit side. */
function Leg({ paint, x, y }: { paint: Paint; x: number; y: number }) {
  const foot = y + 26;
  return (
    <g>
      <path
        d={`M${x} ${y}H${x + 14}L${x + 11} ${foot}H${x + 3}Z`}
        fill={paint.wood}
      />
      <path
        d={`M${x} ${y}H${x + 5}L${x + 4} ${foot}H${x + 3}Z`}
        fill={paint.p.pale}
        opacity={0.2}
      />
    </g>
  );
}

/** The ottoman: a lit top over its front face, a plinth and two legs. */
function Ottoman({ paint }: { paint: Paint }) {
  const { ids, p } = paint;
  return (
    <g>
      <Pad
        paint={paint}
        x={182}
        y={244}
        width={236}
        height={34}
        r={14}
        piping={false}
      />
      <Pad
        paint={paint}
        x={178}
        y={262}
        width={244}
        height={64}
        r={16}
        fill="deep"
        edged
      />
      <rect
        x={190}
        y={322}
        width={220}
        height={22}
        rx={5}
        fill={ids.url('deep')}
      />
      <rect
        x={190}
        y={322}
        width={220}
        height={22}
        rx={5}
        fill={p.ink}
        opacity={0.14}
      />
      <Leg paint={paint} x={196} y={344} />
      <Leg paint={paint} x={390} y={344} />
    </g>
  );
}

/** The cushion, face on: its piped edge and the two creases where it dips. */
function Cushion({ paint }: { paint: Paint }) {
  const { ids, p, edge } = paint;
  return (
    <g>
      <path d={CUSHION} fill={ids.url('lit')} />
      <path d={CUSHION} fill={ids.url('weave')} />
      <path d={CUSHION} fill={ids.url('sheen')} />
      <path d={CUSHION} fill="none" {...rim(edge, 2, 0.6)} />
      <path
        d={CUSHION_PIPING}
        fill="none"
        stroke={p.ink}
        strokeOpacity={0.16}
        strokeWidth={1.5}
      />
      <path
        d="M240 200Q300 226 360 250M250 260Q300 240 346 196"
        fill="none"
        stroke={p.ink}
        strokeOpacity={0.1}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The throw, folded in three, with a band along each fold and a fringe. */
function Throw({ paint }: { paint: Paint }) {
  const { p } = paint;
  const fringe = Array.from({ length: 12 }, (_, i) => `M450 ${256 + i * 5}h18`);
  return (
    <g>
      <path
        d={fringe.join('')}
        fill="none"
        stroke={shade(p.body[1], p.dark ? 0.2 : -0.12)}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Pad
        paint={paint}
        x={150}
        y={250}
        width={300}
        height={70}
        r={12}
        fill="deep"
        edged
        piping={false}
      />
      <Pad
        paint={paint}
        x={160}
        y={196}
        width={290}
        height={66}
        r={12}
        piping={false}
      />
      <Pad
        paint={paint}
        x={150}
        y={144}
        width={300}
        height={64}
        r={12}
        edged
        piping={false}
      />
      <path
        d="M156 176H444M166 236H444M156 296H444"
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.24}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The side table: a round top on a pedestal and a foot, with a potted plant. */
function SideTable({ paint, seed }: { paint: Paint; seed: number }) {
  const { p, edge, wood } = paint;
  const next = random(subSeed(seed, 2));
  const leaves = [
    [-34, -56],
    [-12, -74],
    [14, -70],
    [34, -52],
  ].map(([dx, dy]) => {
    const x = dx + between(next, -5, 5);
    const y = dy + between(next, -6, 6);
    return `M293 154Q${n(293 + x * 0.25)} ${n(154 + y * 0.7)} ${n(293 + x)} ${n(154 + y)}`;
  });
  return (
    <g>
      <ellipse cx={300} cy={362} rx={64} ry={12} fill={shade(wood, -0.12)} />
      <path d="M288 230H312L322 360H278Z" fill={wood} />
      <path d="M288 230H296L290 360H278Z" fill={p.pale} opacity={0.16} />
      <path
        d="M182 200V214A118 22 0 0 0 418 214V200A118 22 0 0 1 182 200Z"
        fill={shade(wood, -0.16)}
      />
      <ellipse cx={300} cy={200} rx={118} ry={22} fill={shade(wood, 0.12)} />
      <ellipse
        cx={300}
        cy={200}
        rx={118}
        ry={22}
        fill="none"
        {...rim(shade(wood, 0.4), 1.6, 0.6)}
      />
      {leaves.map(d => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={mix(LEAF, p.field[1], p.dark ? 0.15 : 0)}
          strokeWidth={5}
          strokeLinecap="round"
        />
      ))}
      <path
        d="M270 198Q268 160 286 152H300Q316 160 314 198Z"
        fill={mix(p.body[1], p.pale, 0.25)}
        {...rim(edge, 1.2, 0.5)}
      />
    </g>
  );
}

/**
 * The floor lamp: its light on the backdrop with small lights in it, three
 * legs, and a shade lit from inside. A still picture's lights hold too, where
 * another scene on the page brings the rules that would move them.
 */
function Lamp({
  paint,
  seed,
  still,
}: {
  paint: Paint;
  seed: number;
  still: boolean;
}) {
  const { ids, p } = paint;
  const stand = p.dark
    ? mix(p.field[2], p.pale, 0.3)
    : mix(p.ink, p.field[2], 0.15);
  return (
    <g>
      <circle cx={300} cy={120} r={170} fill={ids.url('lamp')} />
      <Stars
        seed={subSeed(seed, 3)}
        count={12}
        box={{ x: 150, y: 16, width: 300, height: 220 }}
        palette={{ ...p, pale: mix(p.pale, p.glow, 0.5) }}
        twinkle={!still}
        options={{
          r: [0.8, 2],
          spacing: 30,
          avoid: (x, y) => x > 226 && x < 374 && y > 60 && y < 164,
        }}
      />
      <path
        d="M300 150L246 372M300 150L354 372M300 150L302 376"
        fill="none"
        stroke={stand}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d="M256 72H344L362 152H238Z"
        fill={mix(p.pale, p.glow, p.dark ? 0.4 : 0.14)}
      />
      <path d="M256 72H344L362 152H238Z" fill="none" {...rim(p.glow, 2, 0.7)} />
      <ellipse cx={300} cy={152} rx={62} ry={6} fill={p.glow} opacity={0.8} />
    </g>
  );
}

/**
 * The studio a product stands in: the field, a soft light high in the
 * middle, and, under a piece that stands, a floor that darkens toward the
 * front.
 */
function Studio({
  ids,
  p,
  floor,
}: {
  ids: SceneIds;
  p: Palette;
  floor: boolean;
}) {
  const boards = p.dark ? p.ink : mix(p.field[2], p.ink, 0.12);
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('field')}
          stops={[
            [0, p.field[0]],
            [0.6, p.field[1]],
            [1, p.field[2]],
          ]}
        />
        <Radial
          id={ids.id('light')}
          cy={0.38}
          r={0.55}
          stops={[
            [0, p.pale, p.dark ? 0.08 : 0.7],
            [1, p.pale, 0],
          ]}
        />
        {floor ? (
          <Linear
            id={ids.id('floor')}
            stops={[
              [0, boards, 0],
              [0.18, boards, p.dark ? 0.22 : 0.5],
              [1, boards, p.dark ? 0.3 : 0.65],
            ]}
          />
        ) : null}
      </defs>
      <rect width={W} height={H} fill={ids.url('field')} />
      <rect width={W} height={H} fill={ids.url('light')} />
      {floor ? (
        <rect y={318} width={W} height={H - 318} fill={ids.url('floor')} />
      ) : null}
    </g>
  );
}

export function Furnishings(props: FurnishingsProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('furnishings', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const paint: Paint = {
    ids,
    p,
    edge: shade(p.body[0], p.dark ? 0.45 : 0.35),
    wood: p.warm,
  };
  const { scale, about, shadow, floor } = STAGE[kind];
  const upholstered =
    kind === 'ottoman' || kind === 'cushion' || kind === 'throw';

  return (
    <SceneFrame
      {...props}
      name="furnishings"
      width={W}
      height={H}
      label={label}
    >
      <defs>
        {upholstered ? <Fabric ids={ids} p={p} seed={seed} /> : null}
        <Radial
          id={ids.id('shadow')}
          stops={[
            [0, p.ink, p.dark ? 0.6 : 0.3],
            [0.6, p.ink, p.dark ? 0.3 : 0.14],
            [1, p.ink, 0],
          ]}
        />
        {kind === 'lamp' ? (
          <Radial
            id={ids.id('lamp')}
            stops={[
              [0, p.glow, p.dark ? 0.45 : 0.3],
              [1, p.glow, 0],
            ]}
          />
        ) : null}
      </defs>
      <Studio ids={ids} p={p} floor={floor} />
      <ellipse
        cx={shadow[0]}
        cy={shadow[1]}
        rx={shadow[2]}
        ry={12}
        fill={ids.url('shadow')}
      />
      <g
        transform={`translate(${n(about[0] * (1 - scale))} ${n(about[1] * (1 - scale))}) scale(${scale})`}
      >
        {kind === 'ottoman' ? (
          <Ottoman paint={paint} />
        ) : kind === 'cushion' ? (
          <Cushion paint={paint} />
        ) : kind === 'throw' ? (
          <Throw paint={paint} />
        ) : kind === 'side-table' ? (
          <SideTable paint={paint} seed={seed} />
        ) : (
          <Lamp paint={paint} seed={seed} still={props.still ?? false} />
        )}
      </g>
    </SceneFrame>
  );
}
