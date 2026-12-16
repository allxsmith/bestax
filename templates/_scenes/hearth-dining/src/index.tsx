/**
 * Hearth dining: a restaurant's dining room around an open hearth. A table
 * for two with glasses and a candle stands by a tall window, and behind it
 * an open kitchen's pass frames the hearth, a copper pan hanging over the
 * flames and embers drifting up, under pendant lamps beside a wall of wine.
 * The left of the frame stays a calm wall for a headline, and everything the
 * eye goes to sits on the right. The fire is the scene's hero: its trick, in
 * a SceneButton, makes it flare and throw up a shower of sparks. The seed
 * picks the bottles, scatters the embers and the stars outside.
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
const FLOOR = 572;

/** The window's frame, its glass, and the arch both share. */
const WINDOW = { x: 596, y: 104, width: 128, height: 380 };
const GLASS = { x: 610, y: 118, width: 100, height: 352 };

/** The open kitchen's pass, an arch in the back wall. */
const PASS = 'M772 474V262Q772 196 838 196H974Q1040 196 1040 262V474Z';

/** Where the fire burns, at the foot of the hearth. */
const FIRE = { x: 906, base: 452 };

/** The fire's own color, which every palette's flames start from. */
const FLAME = '#ff8a3a';

/** The night outside the window, whatever the palette. */
const OUTSIDE = ['#0b0f2a', '#23183d'] as const;

/** Wine bottles' glass and their labels' paper. */
const BOTTLES = [
  '#1d3a28',
  '#561522',
  '#6a3913',
  '#2a1a12',
  '#3d2a14',
] as const;

const MOTION = [
  '.bxs-hearth-dining .hearth-dining-flicker{animation:hearth-dining-flicker 1.7s ease-in-out infinite alternate}',
  '.bxs-hearth-dining .hearth-dining-flicker,.bxs-hearth-dining .hearth-dining-fire',
  '{transform-box:fill-box;transform-origin:50% 100%}',
  '@keyframes hearth-dining-flicker{0%{transform:scale(1,1)}40%{transform:scale(.97,1.06)}',
  '100%{transform:scale(1.02,.95)}}',
  '[data-trick] .bxs-hearth-dining .hearth-dining-fire{animation:hearth-dining-flare 1.4s ease-out}',
  '[data-trick] .bxs-hearth-dining .hearth-dining-sparks{animation:hearth-dining-sparks 1.4s ease-out}',
  '[data-trick] .bxs-hearth-dining .hearth-dining-blaze{animation:hearth-dining-blaze 1.4s ease-out}',
  '@keyframes hearth-dining-flare{0%,100%{transform:scale(1)}25%{transform:scale(1.25,1.5)}',
  '60%{transform:scale(1.08,1.15)}}',
  '@keyframes hearth-dining-sparks{0%{opacity:0;transform:translateY(20px)}15%{opacity:1}',
  '100%{opacity:0;transform:translateY(-150px)}}',
  '@keyframes hearth-dining-blaze{0%,100%{opacity:0}25%{opacity:1}}',
].join('');

/** A flame: a teardrop rising from (x, base), `h` tall and `w` wide, leaning by `lean`. */
function flame(x: number, base: number, w: number, h: number, lean: number) {
  const top = base - h;
  return (
    `M${n(x - w / 2)} ${base}` +
    `C${n(x - w / 2)} ${n(base - h * 0.45)} ${n(x - w * 0.1 + lean)} ${n(top + h * 0.35)} ${n(x + lean)} ${n(top)}` +
    `C${n(x + w * 0.1 + lean)} ${n(top + h * 0.35)} ${n(x + w / 2)} ${n(base - h * 0.45)} ${n(x + w / 2)} ${base}` +
    'Z'
  );
}

/** A bottle standing on a shelf at (x, shelf), its glass `color`. */
function Bottle({
  x,
  shelf,
  color,
  label,
  p,
}: {
  x: number;
  shelf: number;
  color: string;
  label: boolean;
  p: Palette;
}) {
  const body = `M${x - 8} ${shelf}V${shelf - 26}Q${x - 8} ${shelf - 34} ${x - 3} ${shelf - 37}V${shelf - 46}H${x + 3}V${shelf - 37}Q${x + 8} ${shelf - 34} ${x + 8} ${shelf - 26}V${shelf}Z`;
  return (
    <g>
      <path d={body} fill={color} {...rim(p.glow, 1, 0.35)} />
      <path
        d={`M${x - 5} ${shelf - 4}V${shelf - 26}`}
        stroke={p.pale}
        strokeOpacity={0.25}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {label ? (
        <rect
          x={x - 6}
          y={shelf - 20}
          width={12}
          height={9}
          rx={1.5}
          fill={mix(p.pale, p.warm, 0.3)}
          opacity={0.75}
        />
      ) : null}
    </g>
  );
}

/**
 * What the glass and the candle are edged in: the palette's pale light in a
 * dark room, and its ink in a light one, where pale on the wall would vanish.
 */
const edge = (p: Palette) =>
  p.dark
    ? { stroke: p.pale, strokeOpacity: 0.7 }
    : { stroke: p.ink, strokeOpacity: 0.45 };

/** A wine glass standing at (x, y), with wine in its bowl. */
function Glass({ x, y, p }: { x: number; y: number; p: Palette }) {
  const bowl = `M${x - 11} ${y - 40}Q${x - 12} ${y - 20} ${x} ${y - 16}Q${x + 12} ${y - 20} ${x + 11} ${y - 40}Z`;
  const wine = `M${x - 10.5} ${y - 30}Q${x - 10} ${y - 19} ${x} ${y - 17}Q${x + 10} ${y - 19} ${x + 10.5} ${y - 30}Z`;
  return (
    <g>
      <path d={wine} fill="#8a1c2b" opacity={0.9} />
      <path
        d={bowl}
        fill={p.pale}
        fillOpacity={0.12}
        {...edge(p)}
        strokeWidth={1.5}
      />
      <path
        d={`M${x} ${y - 16}V${y - 2}M${x - 8} ${y}H${x + 8}`}
        {...edge(p)}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </g>
  );
}

export function HearthDining(props: SceneProps) {
  const {
    seed = 1,
    label = 'A dining room around an open hearth, with a table for two by a tall window, a copper pan over the flames, pendant lamps and a wall of wine.',
  } = props;
  const ids = useSceneIds('hearth-dining', props.idPrefix);
  const p = paletteFor(props, 'ember');
  const wood = mix(p.body[2], p.ink, 0.45);
  const stone = mix(p.field[2], p.body[2], 0.4);
  const cloth = mix(p.pale, p.warm, 0.18);
  // Fire reads as fire in any palette: its own orange, leaning a little to
  // the palette's glow.
  const fire = mix(FLAME, p.glow, 0.2);

  // The wine wall: four bottles on each of six shelves, each picked by the seed.
  const next = random(subSeed(seed, 1));
  const shelves = [146, 202, 258, 314, 370, 426];
  const bottles = shelves.flatMap(shelf =>
    [1082, 1108, 1134, 1160].map(x => ({
      x,
      shelf,
      color: pick(next, BOTTLES),
      label: next() < 0.55,
    }))
  );

  // Embers drifting up from the fire, each on its own beat.
  const rise = random(subSeed(seed, 2));
  const embers = Array.from({ length: 16 }, (_, i) => ({
    x: n(FIRE.x + between(rise, -60, 60)),
    y: n(between(rise, 240, 400)),
    r: n(between(rise, 1.2, 2.6)),
    delay: n(i * 0.3 + between(rise, 0, 0.3)),
  }));
  const sparks = Array.from({ length: 22 }, () => ({
    x: n(FIRE.x + between(rise, -70, 70)),
    y: n(between(rise, 250, 390)),
    r: n(between(rise, 1.4, 3)),
  }));

  return (
    <SceneFrame
      {...props}
      name="hearth-dining"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('outside')}
          stops={[
            [0, OUTSIDE[0]],
            [1, OUTSIDE[1]],
          ]}
        />
        <Linear
          id={ids.id('kitchen')}
          stops={[
            [0, shade(p.ink, 0.05)],
            [1, mix(p.ink, p.body[2], 0.55)],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, mix(p.body[2], p.ink, 0.35)],
            [1, mix(p.body[2], p.ink, 0.7)],
          ]}
        />
        <Linear
          id={ids.id('cloth')}
          stops={[
            [0, cloth],
            [1, shade(cloth, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('copper')}
          stops={[
            [0, p.body[0]],
            [0.5, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('flame-outer')}
          stops={[
            [0, p.warm, 0.1],
            [0.4, fire],
            [1, shade(fire, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('flame-inner')}
          stops={[
            [0, p.pale, 0.2],
            [0.5, p.warm],
            [1, fire],
          ]}
        />
        <Radial
          id={ids.id('firelight')}
          stops={[
            [0, fire, 0.5],
            [0.45, fire, 0.16],
            [1, fire, 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.4],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
        <clipPath id={ids.id('glass')}>
          <path
            d={`M${GLASS.x} ${GLASS.y + GLASS.height}V${GLASS.y + 50}A50 50 0 0 1 ${GLASS.x + GLASS.width} ${GLASS.y + 50}V${GLASS.y + GLASS.height}Z`}
          />
        </clipPath>
      </defs>

      {/* The calm wall on the left, and the warm light reaching it from the hearth. */}
      <ellipse
        cx={900}
        cy={380}
        rx={520}
        ry={320}
        fill={ids.url('firelight')}
        opacity={0.55}
      />
      <path
        d={`M0 ${FLOOR - 96}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.12}
        strokeWidth={2}
      />

      {/* The tall window, with the night outside it. */}
      <path
        d={`M${WINDOW.x} ${WINDOW.y + WINDOW.height}V${WINDOW.y + 64}A64 64 0 0 1 ${WINDOW.x + WINDOW.width} ${WINDOW.y + 64}V${WINDOW.y + WINDOW.height}Z`}
        fill={wood}
        {...rim(p.glow, 1.5, 0.4)}
      />
      <g clipPath={ids.url('glass')}>
        <rect
          x={GLASS.x}
          y={GLASS.y}
          width={GLASS.width}
          height={GLASS.height}
          fill={ids.url('outside')}
        />
        <Stars
          seed={subSeed(seed, 3)}
          count={22}
          box={{ x: GLASS.x, y: GLASS.y, width: GLASS.width, height: 240 }}
          palette={p}
          options={{ r: [0.5, 1.4], spacing: 14 }}
        />
        <path
          d="M682 166A16 16 0 1 0 694 194A12 12 0 1 1 682 166Z"
          fill={p.pale}
          opacity={0.85}
        />
      </g>
      <path
        d={`M660 ${GLASS.y}V${GLASS.y + GLASS.height}M${GLASS.x} 250H${GLASS.x + GLASS.width}M${GLASS.x} 362H${GLASS.x + GLASS.width}`}
        stroke={wood}
        strokeWidth={6}
      />
      <path
        d={roundRect(
          WINDOW.x - 10,
          WINDOW.y + WINDOW.height - 6,
          WINDOW.width + 20,
          12,
          4
        )}
        fill={wood}
        {...rim(p.glow, 1.5, 0.4)}
      />

      {/* The open kitchen's pass, and the hearth inside it. */}
      <path d={PASS} fill={ids.url('kitchen')} {...rim(p.glow, 2, 0.45)} />
      <path
        d="M800 474V392H1012V474Z"
        fill={stone}
        {...rim(p.glow, 1.5, 0.35)}
      />
      <path
        d="M818 474V408Q818 398 828 398H984Q994 398 994 408V474Z"
        fill={shade(p.ink, -0.2)}
      />
      <g stroke={shade(stone, -0.25)} strokeWidth={1.5} opacity={0.6}>
        <path d="M800 420H818M994 420H1012M800 446H818M994 446H1012" />
      </g>
      <circle
        cx={FIRE.x}
        cy={FIRE.base - 30}
        r={110}
        fill={ids.url('firelight')}
      />
      <g className="hearth-dining-blaze" opacity={0}>
        <circle
          cx={FIRE.x}
          cy={FIRE.base - 40}
          r={170}
          fill={ids.url('firelight')}
        />
      </g>
      <path
        d={`M${FIRE.x - 46} ${FIRE.base + 4}L${FIRE.x + 40} ${FIRE.base - 10}M${FIRE.x - 40} ${FIRE.base - 10}L${FIRE.x + 46} ${FIRE.base + 4}`}
        stroke={mix(p.body[2], p.ink, 0.3)}
        strokeWidth={11}
        strokeLinecap="round"
      />
      <g className="hearth-dining-fire">
        <g className="hearth-dining-flicker" filter={ids.url('glow')}>
          <path
            d={flame(FIRE.x - 24, FIRE.base, 38, 70, -5)}
            fill={ids.url('flame-outer')}
          />
          <path
            d={flame(FIRE.x + 24, FIRE.base, 36, 64, 6)}
            fill={ids.url('flame-outer')}
          />
          <path
            d={flame(FIRE.x, FIRE.base, 54, 112, 2)}
            fill={ids.url('flame-outer')}
          />
          <path
            d={flame(FIRE.x, FIRE.base, 28, 70, 1)}
            fill={ids.url('flame-inner')}
          />
        </g>
      </g>

      {/* The hood over the hearth, and the copper pan hanging from it. */}
      <path
        d="M846 206H966L1002 252H810Z"
        fill={stone}
        {...rim(p.glow, 1.5, 0.4)}
      />
      <path
        d="M816 252H996"
        stroke={shade(stone, -0.3)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d={`M${FIRE.x} 254V298`}
        stroke={mix(p.body[2], p.ink, 0.2)}
        strokeWidth={2.5}
        strokeDasharray="4 3"
      />
      <path
        d={`M${FIRE.x - 46} 304H${FIRE.x + 46}Q${FIRE.x + 42} 334 ${FIRE.x} 336Q${FIRE.x - 42} 334 ${FIRE.x - 46} 304Z`}
        fill={ids.url('copper')}
        {...rim(p.glow, 2, 0.6)}
      />
      <path
        d={`M${FIRE.x + 44} 310L${FIRE.x + 92} 296`}
        stroke={p.body[1]}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d={`M${FIRE.x - 34} 309H${FIRE.x + 20}`}
        stroke={p.pale}
        strokeOpacity={0.35}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Embers drifting up, and the sparks the trick throws. */}
      <g fill={p.warm} filter={ids.url('glow')}>
        {embers.map((e, i) => (
          <circle
            key={i}
            className="bxs-rise"
            style={{ animationDelay: `${e.delay}s` }}
            cx={e.x}
            cy={e.y}
            r={e.r}
            opacity={0.85}
          />
        ))}
      </g>
      <g className="hearth-dining-sparks" opacity={0} filter={ids.url('glow')}>
        {sparks.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={i % 3 ? p.warm : p.pale}
          />
        ))}
      </g>

      {/* The pass's ledge, with two plates waiting. */}
      <path
        d={roundRect(760, 474, 292, 18, 6)}
        fill={wood}
        {...rim(p.glow, 1.5, 0.4)}
      />
      <ellipse
        cx={812}
        cy={472}
        rx={22}
        ry={5}
        fill={mix(p.pale, p.warm, 0.2)}
      />
      <ellipse
        cx={1000}
        cy={472}
        rx={22}
        ry={5}
        fill={mix(p.pale, p.warm, 0.2)}
      />

      {/* Pendant lamps over the pass. */}
      {[836, 976].map(x => (
        <g key={x}>
          <circle
            className="bxs-pulse"
            cx={x}
            cy={150}
            r={70}
            fill={ids.url('lamp')}
          />
          <path
            d={`M${x} 0V126`}
            stroke={p.ink}
            strokeOpacity={0.8}
            strokeWidth={2}
          />
          <path
            d={`M${x - 24} 148Q${x - 24} 124 ${x} 124Q${x + 24} 124 ${x + 24} 148Z`}
            fill={p.body[1]}
            {...rim(p.glow, 1.5, 0.5)}
          />
          <ellipse
            cx={x}
            cy={148}
            rx={12}
            ry={4}
            fill={p.warm}
            filter={ids.url('glow')}
          />
        </g>
      ))}

      {/* The wall of wine. */}
      <path
        d={roundRect(1064, 92, 116, 344, 6)}
        fill={mix(wood, p.ink, 0.3)}
        {...rim(p.glow, 1.5, 0.4)}
      />
      {bottles.map((b, i) => (
        <Bottle
          key={i}
          x={b.x}
          shelf={b.shelf}
          color={b.color}
          label={b.label}
          p={p}
        />
      ))}
      <g fill={wood}>
        {shelves.map(y => (
          <rect key={y} x={1068} y={y} width={108} height={5} rx={2} />
        ))}
      </g>

      {/* The floor, and the table for two by the window. */}
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <path
        d={`M0 ${FLOOR}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.25}
        strokeWidth={2}
      />
      <g stroke={p.ink} strokeOpacity={0.35} strokeWidth={2}>
        {[602, 634, 668].map(y => (
          <path key={y} d={`M0 ${y}H${W}`} />
        ))}
      </g>
      {/* The table sits right of the words a hero lays over the left of the frame. */}
      <g transform="translate(50 0)">
        <ellipse
          cx={644}
          cy={634}
          rx={150}
          ry={12}
          fill={p.ink}
          opacity={0.4}
        />
        {[
          [490, 532],
          [756, 798],
        ].map(([left, right]) => (
          <g
            key={left}
            fill="none"
            stroke={mix(wood, p.ink, 0.15)}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d={`M${left + 4} 640V516Q${left + 4} 500 ${left + 20} 500H${right - 20}Q${right - 4} 500 ${right - 4} 516V640`}
              strokeWidth={7}
            />
            <path
              d={`M${left + 15} 512V586M${(left + right) / 2} 510V586M${right - 15} 512V586`}
              strokeWidth={4}
            />
            <path
              d={`M${left + 4} 516Q${left + 4} 500 ${left + 20} 500H${right - 20}Q${right - 4} 500 ${right - 4} 516`}
              stroke={p.glow}
              strokeOpacity={0.35}
              strokeWidth={1.5}
            />
          </g>
        ))}
        <path
          d="M532 556Q532 548 544 548H744Q756 548 756 556L770 628Q644 642 518 628Z"
          fill={ids.url('cloth')}
          {...rim(p.glow, 1.5, 0.35)}
        />
        <ellipse cx={644} cy={550} rx={112} ry={9} fill={shade(cloth, 0.1)} />
        <circle cx={644} cy={516} r={46} fill={ids.url('lamp')} />
        <rect
          x={638}
          y={518}
          width={12}
          height={30}
          rx={2}
          fill={p.pale}
          {...(p.dark ? {} : { ...edge(p), strokeWidth: 1.5 })}
        />
        <g filter={ids.url('glow')}>
          <path
            className="bxs-twinkle"
            d="M644 517C638 510 640 502 644 495C648 502 650 510 644 517Z"
            fill={p.warm}
          />
        </g>
        <Glass x={604} y={549} p={p} />
        <Glass x={684} y={549} p={p} />
      </g>
    </SceneFrame>
  );
}
