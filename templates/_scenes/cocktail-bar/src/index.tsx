/**
 * Cocktail bar: a hotel bar in the evening. A long counter runs across the
 * frame with stools before it, and on its top stand two cocktails, a
 * martini with an olive and a tall glass with ice, a citrus wheel and a
 * straw, beside a shaker. Behind it rise shelves of bottles, each shelf lit
 * from beneath. The cocktails are the picture's heroes: at rest the
 * shelves' light breathes, bubbles rise in the tall glass and sparkles wink
 * round the glasses. The seed fills the shelves and sets the bubbles.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  between,
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
/** The counter's top, and the floor at its foot. */
const TOP = 486;
const FLOOR = 640;
/**
 * The shelves behind the bar: how far they run, and each shelf's top, far
 * enough apart that the tallest bottle clears the shelf above, and the
 * lowest high enough that the cocktails stand clear of it.
 */
const SHELVES = { left: 150, right: 1050, rows: [104, 202, 300] };
/** The glass of the bottles, from which each palette mixes a little of its glow. */
const GLASS = [
  '#c77b2a',
  '#2f7a4d',
  '#bcdde6',
  '#3f6fb3',
  '#9c2b3a',
  '#d9a441',
] as const;
/** What the cocktails hold. */
const PINK = '#ff7a9c';
const SUNSET = ['#ffb347', '#ff6a3d'] as const;
const OLIVE = '#7fa33a';
const LIME = '#9bd04f';

const MOTION = [
  '.bxs-cocktail-bar .cocktail-bar-breathe{animation:cocktail-bar-breathe 6s ease-in-out infinite}',
  '@keyframes cocktail-bar-breathe{0%,100%{opacity:1}50%{opacity:.7}}',
].join('');

type Bottle = { x: number; kind: number; glass: string; label: boolean };

/** A bottle standing on a shelf at (x, shelf). */
function BottleShape({
  x,
  kind,
  glass,
  label,
  shelf,
  p,
}: Bottle & { shelf: number; p: Palette }) {
  const edge = rim(mix(glass, p.pale, 0.5), 1, 0.5);
  const shine = (
    <path
      d={`M${x - 5} ${shelf - 8}V${shelf - 30}`}
      stroke={p.pale}
      strokeOpacity={0.35}
      strokeWidth={2.5}
      strokeLinecap="round"
    />
  );
  let body: string;
  let labelBox: [number, number, number, number] = [x - 9, shelf - 30, 18, 14];
  switch (kind) {
    case 0: // A wine bottle: round shoulders and a long neck.
      body = `M${x - 11} ${shelf}V${shelf - 50}Q${x - 11} ${shelf - 62} ${x - 4} ${shelf - 66}V${shelf - 80}H${x + 4}V${shelf - 66}Q${x + 11} ${shelf - 62} ${x + 11} ${shelf - 50}V${shelf}Z`;
      break;
    case 1: // A square spirit bottle with a short neck.
      body = `M${x - 15} ${shelf}V${shelf - 50}Q${x - 15} ${shelf - 56} ${x - 6} ${shelf - 58}V${shelf - 68}H${x + 6}V${shelf - 58}Q${x + 15} ${shelf - 56} ${x + 15} ${shelf - 50}V${shelf}Z`;
      labelBox = [x - 12, shelf - 36, 24, 18];
      break;
    case 2: // A tall slender bottle.
      body = `M${x - 9} ${shelf}V${shelf - 58}Q${x - 9} ${shelf - 68} ${x - 3} ${shelf - 72}V${shelf - 84}H${x + 3}V${shelf - 72}Q${x + 9} ${shelf - 68} ${x + 9} ${shelf - 58}V${shelf}Z`;
      labelBox = [x - 7, shelf - 40, 14, 16];
      break;
    default: // A round decanter.
      body = `M${x - 6} ${shelf}Q${x - 20} ${shelf} ${x - 20} ${shelf - 20}Q${x - 20} ${shelf - 38} ${x - 5} ${shelf - 42}V${shelf - 56}H${x + 5}V${shelf - 42}Q${x + 20} ${shelf - 38} ${x + 20} ${shelf - 20}Q${x + 20} ${shelf} ${x + 6} ${shelf}Z`;
      labelBox = [x - 8, shelf - 26, 16, 10];
  }
  return (
    <g>
      <path d={body} fill={glass} {...edge} />
      {label ? (
        <rect
          x={labelBox[0]}
          y={labelBox[1]}
          width={labelBox[2]}
          height={labelBox[3]}
          rx={2}
          fill={mix(p.pale, p.warm, 0.25)}
          opacity={0.9}
        />
      ) : null}
      {shine}
    </g>
  );
}

/** A bar stool at `x`: a round seat, its pole, a footrest ring and a base. */
function Stool({
  x,
  seat,
  p,
  cushion,
  metal,
}: {
  x: number;
  seat: number;
  p: Palette;
  cushion: string;
  metal: string;
}) {
  return (
    <g>
      <ellipse cx={x} cy={H - 6} rx={58} ry={8} fill={p.ink} opacity={0.22} />
      <path d={`M${x} ${seat + 14}V${H - 10}`} stroke={metal} strokeWidth={8} />
      <ellipse
        cx={x}
        cy={seat + 76}
        rx={30}
        ry={7}
        fill="none"
        stroke={metal}
        strokeWidth={5}
      />
      <ellipse
        cx={x}
        cy={H - 10}
        rx={36}
        ry={7}
        fill={metal}
        {...rim(p.glow, 1, 0.4)}
      />
      <path
        d={`M${x - 48} ${seat}V${seat + 12}Q${x - 48} ${seat + 22} ${x} ${seat + 22}Q${x + 48} ${seat + 22} ${x + 48} ${seat + 12}V${seat}Z`}
        fill={shade(cushion, -0.25)}
      />
      <ellipse
        cx={x}
        cy={seat}
        rx={48}
        ry={12}
        fill={cushion}
        {...rim(p.glow, 1.5, 0.55)}
      />
      <ellipse
        cx={x - 12}
        cy={seat - 3}
        rx={20}
        ry={4}
        fill={p.pale}
        opacity={0.25}
      />
    </g>
  );
}

export function CocktailBar(props: SceneProps) {
  const {
    seed = 1,
    label = 'A bar counter with stools before it and two cocktails and a shaker on its top, in front of lit shelves of bottles.',
  } = props;
  const ids = useSceneIds('cocktail-bar', props.idPrefix);
  const p = paletteFor(props, 'night');
  const dark = p.dark;

  const wall = dark
    ? mix(p.field[1], p.ink, 0.3)
    : mix(p.field[1], p.body[0], 0.12);
  const wood = dark
    ? mix(p.body[2], p.warm, 0.25)
    : mix(p.body[1], p.warm, 0.3);
  const top = dark ? mix(p.ink, p.body[2], 0.4) : mix(p.ink, p.body[2], 0.55);
  const metal = mix(p.pale, p.body[1], dark ? 0.35 : 0.45);
  const cushion = dark
    ? mix(p.warm, '#b2453a', 0.55)
    : mix(p.warm, '#b2453a', 0.45);
  // Glass reads by its edge: pale on a dark wall, deeper on a light one.
  const glassEdge = dark ? mix(p.pale, p.glow, 0.35) : mix(p.glow, p.ink, 0.25);

  // The bottles on each shelf, from the seed: most spots hold one.
  const next = random(subSeed(seed, 1));
  const shelves: Bottle[][] = SHELVES.rows.map(() => {
    const row: Bottle[] = [];
    for (let x = SHELVES.left + 34; x < SHELVES.right - 20; x += 50) {
      if (next() < 0.14) continue;
      row.push({
        x: Math.round(x + between(next, -3, 3)),
        kind: Math.floor(next() * 4) % 4,
        glass: mix(pick(next, GLASS), p.glow, dark ? 0.12 : 0.06),
        label: next() < 0.7,
      });
    }
    return row;
  });

  // Bubbles in the tall glass.
  const bubbleNext = random(subSeed(seed, 2));
  const bubbles = [0, 1, 2, 3, 4, 5].map(k => ({
    x: n(between(bubbleNext, 642, 684)),
    y: n(between(bubbleNext, 408, 452)),
    r: n(between(bubbleNext, 1.5, 3)),
    delay: n(k * 0.7),
  }));

  return (
    <SceneFrame
      {...props}
      name="cocktail-bar"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('back')}
          stops={[
            [0, shade(wall, dark ? -0.1 : 0.04)],
            [1, shade(wall, dark ? 0.08 : -0.04)],
          ]}
        />
        <Linear
          id={ids.id('shelf-light')}
          stops={[
            [0, p.warm, 0],
            [1, p.warm, dark ? 0.55 : 0.4],
          ]}
        />
        <Linear
          id={ids.id('wood')}
          stops={[
            [0, shade(wood, 0.08)],
            [1, shade(wood, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('top')}
          stops={[
            [0, shade(top, 0.25)],
            [1, top],
          ]}
        />
        <Linear
          id={ids.id('pink')}
          stops={[
            [0, mix(PINK, p.pale, 0.2)],
            [1, mix(PINK, p.ink, 0.15)],
          ]}
        />
        <Linear
          id={ids.id('sunset')}
          stops={[
            [0, mix(SUNSET[0], p.pale, 0.1)],
            [1, SUNSET[1]],
          ]}
        />
        <Linear
          id={ids.id('steel')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, -0.2)],
            [0.4, p.pale],
            [1, shade(metal, -0.3)],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          stops={[
            [0, p.warm, dark ? 0.3 : 0.2],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      {/* The back bar's panel, and its shelves of bottles, each lit from beneath. */}
      <path
        d={roundRect(
          SHELVES.left - 30,
          8,
          SHELVES.right - SHELVES.left + 60,
          TOP - 8,
          12
        )}
        fill={ids.url('back')}
      />
      {SHELVES.rows.map((shelf, i) => (
        <g key={shelf}>
          <rect
            className="cocktail-bar-breathe"
            style={{ animationDelay: `${n(i * 1.6)}s` }}
            x={SHELVES.left - 10}
            y={shelf - 96}
            width={SHELVES.right - SHELVES.left + 20}
            height={96}
            fill={ids.url('shelf-light')}
          />
          {shelves[i].map(b => (
            <BottleShape key={b.x} {...b} shelf={shelf} p={p} />
          ))}
          <rect
            x={SHELVES.left - 16}
            y={shelf}
            width={SHELVES.right - SHELVES.left + 32}
            height={10}
            rx={3}
            fill={ids.url('wood')}
            {...rim(p.glow, 1.2, 0.5)}
          />
          <path
            d={`M${SHELVES.left - 10} ${shelf + 11}H${SHELVES.right + 10}`}
            stroke={mix(p.warm, p.pale, 0.5)}
            strokeWidth={2}
            strokeLinecap="round"
            opacity={dark ? 0.9 : 0.6}
          />
        </g>
      ))}

      {/* The counter: its front, its foot rail and its top. */}
      <rect
        y={FLOOR}
        width={W}
        height={H - FLOOR}
        fill={
          dark ? mix(p.ink, p.body[2], 0.3) : mix(p.field[2], p.body[1], 0.2)
        }
      />
      <rect
        y={TOP + 16}
        width={W}
        height={FLOOR - TOP - 16}
        fill={ids.url('wood')}
      />
      <g stroke={shade(wood, -0.35)} strokeOpacity={0.35} strokeWidth={2}>
        {Array.from({ length: 23 }, (_, k) => (
          <line
            key={k}
            x1={k * 52 + 26}
            y1={TOP + 30}
            x2={k * 52 + 26}
            y2={FLOOR - 8}
          />
        ))}
      </g>
      <path
        d={`M0 ${FLOOR - 26}H${W}`}
        stroke={mix(p.warm, metal, 0.4)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d={`M0 ${FLOOR - 26}H${W}`}
        stroke={p.pale}
        strokeOpacity={0.4}
        strokeWidth={1.5}
        transform="translate(0 -2)"
      />
      <rect
        x={-10}
        y={TOP}
        width={W + 20}
        height={20}
        rx={6}
        fill={ids.url('top')}
        {...rim(p.glow, 2, 0.6)}
      />
      <path
        d={`M0 ${TOP + 4}H${W}`}
        stroke={p.pale}
        strokeOpacity={0.3}
        strokeWidth={2}
      />

      {/* The light on the bar top under the cocktails. */}
      <ellipse cx={620} cy={TOP + 4} rx={200} ry={14} fill={ids.url('pool')} />

      {/* The martini: a glass with a pink drink and an olive on a pick. */}
      <g>
        <ellipse
          cx={540}
          cy={TOP}
          rx={22}
          ry={5}
          fill={glassEdge}
          opacity={0.75}
        />
        <path
          d={`M540 ${TOP - 2}V${TOP - 62}`}
          stroke={glassEdge}
          strokeWidth={4}
          strokeOpacity={0.85}
        />
        <path
          d={`M506 ${TOP - 106}H574L540 ${TOP - 62}Z`}
          fill={ids.url('pink')}
        />
        <path
          d={`M494 ${TOP - 122}H586L540 ${TOP - 62}Z`}
          fill={p.pale}
          fillOpacity={0.12}
          {...rim(glassEdge, 2, 0.85)}
        />
        <path
          d={`M506 ${TOP - 106}H574`}
          stroke={p.pale}
          strokeOpacity={0.6}
          strokeWidth={2}
        />
        <path
          d={`M524 ${TOP - 84}L566 ${TOP - 140}`}
          stroke={mix(p.warm, p.ink, 0.3)}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <circle
          cx={536}
          cy={TOP - 99}
          r={8}
          fill={OLIVE}
          {...rim(shade(OLIVE, -0.4), 1.2, 0.6)}
        />
        <circle cx={538} cy={TOP - 101} r={2.6} fill="#d8452f" />
        <path
          d={`M500 ${TOP - 116}L520 ${TOP - 90}`}
          stroke={p.pale}
          strokeOpacity={0.55}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>

      {/* The tall glass: ice, a citrus wheel and a striped straw, and bubbles rising. */}
      <g>
        <path
          d={roundRect(636, TOP - 118, 56, 112, 8)}
          fill={ids.url('sunset')}
          opacity={0.92}
        />
        {[
          [650, TOP - 112, -8],
          [670, TOP - 98, 10],
          [652, TOP - 80, 4],
        ].map(([x, y, a], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width={22}
            height={20}
            rx={5}
            transform={`rotate(${a} ${x + 11} ${y + 10})`}
            fill={p.pale}
            fillOpacity={0.4}
            stroke={p.pale}
            strokeOpacity={0.7}
            strokeWidth={1.2}
          />
        ))}
        {/* The straw, standing in the drink. */}
        <path
          d={`M676 ${TOP - 34}L697 ${TOP - 153}`}
          stroke={p.pale}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <path
          d={`M676 ${TOP - 34}L697 ${TOP - 153}`}
          stroke={p.glow}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray="6 6"
        />
        {bubbles.map((b, i) => (
          <g
            key={i}
            className="bxs-rise"
            style={{ animationDelay: `${b.delay}s` }}
          >
            <circle
              cx={b.x}
              cy={b.y}
              r={b.r}
              fill="none"
              stroke={p.pale}
              strokeOpacity={0.8}
              strokeWidth={1}
            />
          </g>
        ))}
        <path
          d={`M690 ${TOP - 120}L678 ${TOP - 90}`}
          stroke={p.pale}
          strokeOpacity={0.5}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <path
          d={roundRect(630, TOP - 136, 68, 136, 9)}
          fill={p.pale}
          fillOpacity={0.1}
          {...rim(glassEdge, 2, 0.85)}
        />
        <path
          d={`M640 ${TOP - 128}V${TOP - 14}`}
          stroke={p.pale}
          strokeOpacity={0.45}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <circle
          cx={632}
          cy={TOP - 132}
          r={20}
          fill={mix(LIME, p.pale, 0.2)}
          {...rim(shade(LIME, -0.35), 2, 0.8)}
        />
        <circle
          cx={632}
          cy={TOP - 132}
          r={14}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.7}
          strokeWidth={1.5}
        />
        <path
          d={`M632 ${TOP - 146}V${TOP - 118}M618 ${TOP - 132}H646M622 ${TOP - 142}L642 ${TOP - 122}M642 ${TOP - 142}L622 ${TOP - 122}`}
          stroke={p.pale}
          strokeOpacity={0.7}
          strokeWidth={1.2}
        />
      </g>

      {/* The shaker. */}
      <g>
        <path
          d={`M770 ${TOP}L766 ${TOP - 84}H822L818 ${TOP}Z`}
          fill={ids.url('steel')}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d={`M770 ${TOP - 84}Q770 ${TOP - 110} 786 ${TOP - 114}H802Q818 ${TOP - 110} 818 ${TOP - 84}Z`}
          fill={ids.url('steel')}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d={roundRect(787, TOP - 128, 14, 16, 4)}
          fill={ids.url('steel')}
          {...rim(p.glow, 1.2, 0.5)}
        />
        <path
          d={`M766 ${TOP - 84}H822`}
          stroke={shade(metal, -0.4)}
          strokeWidth={2}
        />
      </g>

      {/* The stools before the counter. */}
      {[210, 420, 830, 1040].map(x => (
        <Stool key={x} x={x} seat={548} p={p} cushion={cushion} metal={metal} />
      ))}

      {/* Sparkles round the glasses. */}
      <g filter={ids.url('glow')}>
        <Sparkle
          x={590}
          y={TOP - 150}
          size={10}
          color={p.warm}
          className="bxs-twinkle"
          delay={0.3}
        />
        <Sparkle
          x={486}
          y={TOP - 60}
          size={7}
          color={p.glow}
          className="bxs-twinkle"
          delay={1.4}
        />
        <Sparkle
          x={724}
          y={TOP - 110}
          size={8}
          color={p.warm}
          className="bxs-twinkle"
          delay={2.2}
        />
      </g>
    </SceneFrame>
  );
}
