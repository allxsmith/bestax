/**
 * Dental office: a treatment room. A reclined chair sits under its lamp, a
 * window on the left looks out on the day, or on an evening when the palette
 * is dark, and a framed smiling tooth on the wall gives the room its mascot.
 * The seed varies the clouds and hills, the plant on the sill and what
 * stands on the cabinet.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  mix,
  n,
  pick,
  random,
  rim,
  roundRect,
  shade,
  smooth,
  subSeed,
  paletteFor,
  useSceneIds,
  type Palette,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const FLOOR = 560;
const WAINSCOT = 430;
const LEAF = '#4fae7b';

const TOOTH =
  'M-46 -52C-46 -78 -20 -84 0 -72C20 -84 46 -78 46 -52C46 -26 36 -6 32 20' +
  'C29 42 24 60 15 60C6 60 6 30 0 30C-6 30 -6 60 -15 60C-24 60 -29 42 -32 20' +
  'C-36 -6 -46 -26 -46 -52Z';

/** A cloud of four puffs on a flat base, `scale` its size, centred at (x, y). */
function cloud(x: number, y: number, scale: number): string {
  const puff = (dx: number, dy: number, r: number) => {
    const cx = n(x + dx * scale);
    const cy = n(y + dy * scale);
    const rr = n(r * scale);
    return `M${n(cx - rr)} ${cy}A${rr} ${rr} 0 1 1 ${n(cx + rr)} ${cy}A${rr} ${rr} 0 1 1 ${n(cx - rr)} ${cy}Z`;
  };
  return (
    puff(-26, 4, 16) +
    puff(-4, -8, 22) +
    puff(22, 0, 17) +
    puff(40, 8, 11) +
    roundRect(x - 42 * scale, y + 2 * scale, 92 * scale, 18 * scale, 9 * scale)
  );
}

/** A piece of upholstery: a thick rounded stroke, edged, with a highlight along its top. */
function Cushion({
  d,
  width,
  color,
  edge,
  shine,
}: {
  d: string;
  width: number;
  color: string;
  edge: string;
  shine: string;
}) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={edge} strokeWidth={width + 5} strokeOpacity={0.75} />
      <path d={d} stroke={color} strokeWidth={width} />
      <path
        d={d}
        stroke={shine}
        strokeWidth={n(width * 0.3)}
        strokeOpacity={0.45}
        transform={`translate(0 ${n(-width * 0.2)})`}
      />
    </g>
  );
}

/** A leafy plant in a pot whose rim sits at (x, y), its leaves laid out from `seed`. */
function Plant({
  x,
  y,
  seed,
  pot,
}: {
  x: number;
  y: number;
  seed: number;
  pot: string;
}) {
  const next = random(seed);
  const leaves: string[] = [];
  const count = 5 + Math.floor(next() * 3);
  for (let i = 0; i < count; i++) {
    const lean = -1 + (2 * i) / (count - 1) + between(next, -0.15, 0.15);
    const len = between(next, 46, 74);
    const tip: Point = [x + lean * len * 0.8, y - len];
    const mid: Point = [x + lean * len * 0.35, y - len * 0.55];
    leaves.push(
      `M${n(x)} ${n(y)}Q${n(mid[0] - 12)} ${n(mid[1])} ${n(tip[0])} ${n(tip[1])}` +
        `Q${n(mid[0] + 12)} ${n(mid[1])} ${n(x)} ${n(y)}Z`
    );
  }
  return (
    <g>
      <path
        d={leaves.join('')}
        fill={LEAF}
        stroke={shade(LEAF, -0.35)}
        strokeOpacity={0.5}
        strokeWidth={1.5}
      />
      <path
        d={`M${x - 26} ${y}H${x + 26}L${x + 20} ${y + 40}Q${x} ${y + 46} ${x - 20} ${y + 40}Z`}
        fill={pot}
        stroke={shade(pot, -0.35)}
        strokeOpacity={0.6}
        strokeWidth={1.5}
      />
      <rect
        x={x - 29}
        y={y - 4}
        width={58}
        height={9}
        rx={4}
        fill={shade(pot, 0.15)}
      />
    </g>
  );
}

/** What stands on the cabinet: a cup of toothbrushes, jars, a plant, from `seed`. */
function CabinetTop({
  seed,
  p,
  pot,
}: {
  seed: number;
  p: Palette;
  pot: string;
}) {
  const next = random(seed);
  const items: ('cup' | 'jars' | 'plant' | 'box')[] = [];
  for (let i = 0; i < 3; i++)
    items.push(pick(next, ['cup', 'jars', 'plant', 'box'] as const));
  return (
    <g>
      {items.map((item, i) => {
        const x = 950 + i * 72;
        const y = WAINSCOT - 2;
        switch (item) {
          case 'cup':
            return (
              <g key={i}>
                <path
                  d={`M${x - 8} ${y - 28}L${x - 14} ${y - 58}M${x + 2} ${y - 28}V${y - 62}M${x + 10} ${y - 28}L${x + 18} ${y - 56}`}
                  stroke={p.body[0]}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <circle cx={x - 14} cy={y - 60} r={4} fill={p.glow} />
                <circle cx={x + 2} cy={y - 64} r={4} fill={p.warm} />
                <circle
                  cx={x + 18}
                  cy={y - 58}
                  r={4}
                  fill={p.pale}
                  stroke={p.body[0]}
                  strokeWidth={1.5}
                />
                <path
                  d={roundRect(x - 16, y - 32, 32, 32, 6)}
                  fill={mix(p.glow, p.pale, 0.55)}
                  {...rim(p.glow, 1.5, 0.5)}
                />
              </g>
            );
          case 'jars':
            return (
              <g key={i}>
                <path
                  d={roundRect(x - 22, y - 30, 20, 30, 5)}
                  fill={mix(p.body[0], p.pale, 0.6)}
                  {...rim(p.body[1], 1.5, 0.5)}
                />
                <path
                  d={roundRect(x + 2, y - 40, 22, 40, 5)}
                  fill={mix(p.glow, p.pale, 0.5)}
                  {...rim(p.glow, 1.5, 0.5)}
                />
                <rect
                  x={x - 24}
                  y={y - 34}
                  width={24}
                  height={6}
                  rx={3}
                  fill={p.body[1]}
                />
                <rect
                  x={x}
                  y={y - 44}
                  width={26}
                  height={6}
                  rx={3}
                  fill={p.glow}
                />
              </g>
            );
          case 'plant':
            return (
              <Plant
                key={i}
                x={x}
                y={y - 26}
                seed={subSeed(seed, 9 + i)}
                pot={pot}
              />
            );
          default:
            return (
              <g key={i}>
                <path
                  d={roundRect(x - 26, y - 26, 52, 26, 5)}
                  fill={p.pale}
                  {...rim(p.body[1], 1.5, 0.5)}
                />
                <rect
                  x={x - 18}
                  y={y - 18}
                  width={36}
                  height={6}
                  rx={3}
                  fill={mix(p.glow, p.pale, 0.4)}
                />
              </g>
            );
        }
      })}
    </g>
  );
}

export function DentalOffice(props: SceneProps) {
  const {
    seed = 1,
    label = "A dental treatment room: a reclined chair under its lamp, a window with a plant on the sill, a dentist's stool, a cabinet with small things on it, and a framed smiling tooth on the wall among sparkles.",
  } = props;
  const ids = useSceneIds('dental-office', props.idPrefix);
  const p = paletteFor(props, 'day');
  const next = random(subSeed(seed, 1));
  const pot = mix(p.warm, '#c75b39', 0.6);
  const seat = mix(p.glow, p.body[0], 0.25);
  const seatEdge = shade(seat, -0.4);
  const seatShine = mix(seat, p.pale, 0.7);
  const steel = mix(p.pale, p.body[2], 0.18);
  // White things in the room dim with the light on a dark palette's dusk.
  const paper = p.dark ? mix(p.pale, p.field[1], 0.5) : p.pale;
  const wall2 = p.dark
    ? mix(p.field[2], p.glow, 0.12)
    : mix(p.glow, p.pale, 0.86);
  const floor = p.dark
    ? mix(p.field[2], p.warm, 0.3)
    : mix(p.warm, p.pale, 0.72);
  const cloudA = cloud(between(next, 160, 220), between(next, 180, 205), 1);
  const cloudB = cloud(between(next, 280, 320), between(next, 236, 256), 0.7);
  // Outside the window: a day, or an evening on a dark palette, with the
  // sun low behind the hills and the first stars out.
  const evening = p.dark;
  const sun = evening ? { x: 300, y: 336, r: 26 } : { x: 330, y: 160, r: 22 };
  const hills: Point[] = [];
  for (let k = 0; k <= 6; k++)
    hills.push([90 + k * 50, 340 - between(next, 0, 30)]);

  return (
    <SceneFrame
      {...props}
      name="dental-office"
      width={W}
      height={H}
      label={label}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={
            evening
              ? [
                  [0, p.field[0]],
                  [0.6, p.field[2]],
                  [1, mix(p.field[2], p.warm, 0.55)],
                ]
              : [
                  [0, mix(p.body[0], p.pale, 0.55)],
                  [1, mix(p.glow, p.pale, 0.8)],
                ]
          }
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, floor],
            [1, shade(floor, -0.08)],
          ]}
        />
        <Linear
          id={ids.id('steel')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(steel, -0.12)],
            [0.45, p.pale],
            [1, shade(steel, -0.2)],
          ]}
        />
        <Linear
          id={ids.id('beam')}
          stops={[
            [0, p.warm, 0.32],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, 0.55],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('poster')}
          stops={[
            [0, p.glow, 0.28],
            [1, p.glow, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
        <filter
          id={ids.id('soft')}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feGaussianBlur stdDeviation={10} />
        </filter>
        <clipPath id={ids.id('glass')}>
          <path d={roundRect(104, 124, 272, 262, 10)} />
        </clipPath>
      </defs>

      <rect y={WAINSCOT} width={W} height={FLOOR - WAINSCOT} fill={wall2} />
      <line
        x1={0}
        y1={WAINSCOT}
        x2={W}
        y2={WAINSCOT}
        stroke={p.glow}
        strokeOpacity={0.45}
        strokeWidth={4}
      />
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <g stroke={shade(p.warm, -0.2)} strokeOpacity={0.18} strokeWidth={2}>
        {[0, 1, 2, 3].map(k => (
          <line
            key={k}
            x1={0}
            y1={FLOOR + 22 + k * 28}
            x2={W}
            y2={FLOOR + 22 + k * 28}
          />
        ))}
      </g>
      <line
        x1={0}
        y1={FLOOR}
        x2={W}
        y2={FLOOR}
        stroke={shade(p.warm, -0.25)}
        strokeOpacity={0.35}
        strokeWidth={3}
      />

      {/* The window, and the sky outside it. */}
      <path
        d={roundRect(90, 110, 300, 290, 18)}
        fill={paper}
        {...rim(p.glow, 3)}
      />
      <g clipPath={ids.url('glass')}>
        <rect x={104} y={124} width={272} height={262} fill={ids.url('sky')} />
        {evening ? (
          <Stars
            seed={subSeed(seed, 4)}
            count={16}
            box={{ x: 110, y: 130, width: 260, height: 120 }}
            palette={p}
            options={{ r: [0.6, 1.6], spacing: 16 }}
          />
        ) : null}
        <circle cx={sun.x} cy={sun.y} r={90} fill={ids.url('sun')} />
        <circle
          cx={sun.x}
          cy={sun.y}
          r={sun.r}
          fill={mix(p.warm, p.pale, 0.5)}
        />
        <g className="bxs-drift">
          <path
            d={cloudA}
            fill={evening ? mix(p.field[2], p.warm, 0.35) : p.pale}
            opacity={evening ? 0.7 : 0.95}
          />
          <path
            d={cloudB}
            fill={evening ? mix(p.field[2], p.warm, 0.45) : p.pale}
            opacity={evening ? 0.6 : 0.85}
          />
        </g>
        <path
          d={`${smooth(hills)}L390 400L90 400Z`}
          fill={evening ? mix(LEAF, p.ink, 0.55) : mix(LEAF, p.pale, 0.45)}
        />
      </g>
      <path d="M240 124V386M104 255H376" stroke={paper} strokeWidth={8} />
      <path
        d="M240 124V386M104 255H376"
        stroke={p.glow}
        strokeOpacity={0.25}
        strokeWidth={2}
      />
      <rect
        x={80}
        y={394}
        width={320}
        height={16}
        rx={6}
        fill={paper}
        {...rim(p.glow, 2)}
      />
      <Plant x={330} y={356} seed={subSeed(seed, 2)} pot={pot} />

      {/* The framed tooth: the room's mascot. */}
      <circle cx={970} cy={220} r={140} fill={ids.url('poster')} />
      <path
        d={roundRect(880, 120, 180, 200, 16)}
        fill={paper}
        {...rim(p.glow, 3)}
      />
      <path
        d={roundRect(894, 134, 152, 172, 10)}
        fill={mix(p.glow, paper, 0.78)}
      />
      <g transform="translate(970 222)">
        <g className="bxs-bob">
          <path d={TOOTH} fill={p.pale} {...rim(p.glow, 3, 0.8)} />
          <path
            d="M-30 -50C-30 -64 -18 -68 -8 -62"
            fill="none"
            stroke={mix(p.glow, p.pale, 0.4)}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <circle cx={-15} cy={-26} r={6} fill={p.ink} />
          <circle cx={15} cy={-26} r={6} fill={p.ink} />
          <circle cx={-17} cy={-28} r={2} fill={p.pale} />
          <circle cx={13} cy={-28} r={2} fill={p.pale} />
          <ellipse
            cx={-28}
            cy={-10}
            rx={8}
            ry={5}
            fill={mix(p.warm, '#ff6f91', 0.6)}
            opacity={0.45}
          />
          <ellipse
            cx={28}
            cy={-10}
            rx={8}
            ry={5}
            fill={mix(p.warm, '#ff6f91', 0.6)}
            opacity={0.45}
          />
          <path
            d="M-12 -8Q0 4 12 -8"
            fill="none"
            stroke={p.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        </g>
      </g>
      <g filter={ids.url('glow')}>
        <Sparkle
          x={918}
          y={162}
          size={12}
          color={p.glow}
          className="bxs-twinkle"
          delay={0}
        />
        <Sparkle
          x={1024}
          y={176}
          size={9}
          color={p.warm}
          className="bxs-twinkle"
          delay={1.2}
        />
        <Sparkle
          x={1028}
          y={282}
          size={11}
          color={p.glow}
          className="bxs-twinkle"
          delay={2.1}
        />
        <Sparkle
          x={150}
          y={150}
          size={10}
          color={p.pale}
          className="bxs-twinkle"
          delay={0.7}
        />
      </g>

      {/* The cabinet and what stands on it. */}
      <path
        d={roundRect(900, WAINSCOT, 250, FLOOR - WAINSCOT - 4, 10)}
        fill={paper}
        {...rim(p.glow, 2)}
      />
      <path
        d={`M1025 ${WAINSCOT + 16}V${FLOOR - 20}`}
        stroke={p.glow}
        strokeOpacity={0.35}
        strokeWidth={2}
      />
      <rect x={1002} y={490} width={14} height={4} rx={2} fill={p.body[1]} />
      <rect x={1034} y={490} width={14} height={4} rx={2} fill={p.body[1]} />
      <CabinetTop seed={subSeed(seed, 3)} p={p} pot={pot} />

      {/* The lamp on its arm, and its light on the chair. */}
      <path
        d="M572 176L520 470L800 470L716 176Z"
        fill={ids.url('beam')}
        filter={ids.url('soft')}
        className="bxs-pulse"
      />
      <path
        d="M760 0V70Q760 92 738 104L672 146"
        fill="none"
        stroke={steel}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d="M760 0V70Q760 92 738 104L672 146"
        fill="none"
        stroke={p.body[2]}
        strokeOpacity={0.25}
        strokeWidth={2}
      />
      <g transform="rotate(-18 640 160)">
        <path
          d={roundRect(586, 136, 110, 44, 22)}
          fill={ids.url('steel')}
          {...rim(p.body[1], 2, 0.4)}
        />
        <path
          d={roundRect(600, 166, 82, 14, 7)}
          fill={mix(p.warm, p.pale, 0.35)}
        />
      </g>

      {/* The chair. */}
      <ellipse
        cx={690}
        cy={FLOOR - 2}
        rx={120}
        ry={14}
        fill={p.ink}
        opacity={0.12}
      />
      <path
        d={roundRect(666, 478, 48, 82, 10)}
        fill={ids.url('steel')}
        {...rim(p.body[1], 1.5, 0.35)}
      />
      <path
        d={roundRect(620, 548, 140, 14, 7)}
        fill={ids.url('steel')}
        {...rim(p.body[1], 1.5, 0.35)}
      />
      <Cushion
        d="M520 360L606 462"
        width={58}
        color={seat}
        edge={seatEdge}
        shine={seatShine}
      />
      <Cushion
        d="M610 466H776"
        width={52}
        color={seat}
        edge={seatEdge}
        shine={seatShine}
      />
      <Cushion
        d="M786 474L880 518"
        width={46}
        color={seat}
        edge={seatEdge}
        shine={seatShine}
      />
      <Cushion
        d="M488 322L500 336"
        width={44}
        color={seat}
        edge={seatEdge}
        shine={seatShine}
      />

      {/* The dentist's stool. */}
      <ellipse
        cx={240}
        cy={FLOOR - 2}
        rx={58}
        ry={9}
        fill={p.ink}
        opacity={0.12}
      />
      <path d={roundRect(232, 488, 16, 66, 6)} fill={ids.url('steel')} />
      <path
        d={roundRect(196, 470, 88, 24, 12)}
        fill={p.body[1]}
        {...rim(p.body[2], 2, 0.5)}
      />
      <path
        d="M206 476H274"
        stroke={p.body[0]}
        strokeWidth={4}
        strokeLinecap="round"
        strokeOpacity={0.7}
      />
      <path
        d={`M204 ${FLOOR - 4}H276`}
        stroke={steel}
        strokeWidth={8}
        strokeLinecap="round"
      />
    </SceneFrame>
  );
}
