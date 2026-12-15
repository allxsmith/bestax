/**
 * Cafe counter: a warm cafe in the morning. An espresso machine and a case
 * of pastries stand on the counter under two pendant lamps, a menu board
 * hangs on the wall, and a big cup with a smiling face steams at the end of
 * the counter: the scene's mascot. The seed fills the pastry case and the
 * shelves.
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
  pick,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  paletteFor,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const COUNTER = 446;
const LEAF = '#5aa86f';
const COFFEE = '#7a4a2c';

type Pastry = 'croissant' | 'muffin' | 'donut' | 'cookie';

/** One pastry sitting on a shelf at (x, y). */
function PastryShape({
  kind,
  x,
  y,
  p,
}: {
  kind: Pastry;
  x: number;
  y: number;
  p: Palette;
}) {
  const crust = mix(p.warm, '#c97a32', 0.55);
  const edge = shade(crust, -0.4);
  switch (kind) {
    case 'croissant':
      return (
        <path
          d={`M${x - 26} ${y}Q${x - 24} ${y - 20} ${x} ${y - 24}Q${x + 24} ${y - 20} ${x + 26} ${y}Q${x + 12} ${y - 8} ${x} ${y - 8}Q${x - 12} ${y - 8} ${x - 26} ${y}Z`}
          fill={crust}
          stroke={edge}
          strokeOpacity={0.6}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      );
    case 'muffin':
      return (
        <g>
          <path
            d={`M${x - 16} ${y - 14}L${x - 12} ${y}H${x + 12}L${x + 16} ${y - 14}Z`}
            fill={p.glow}
            opacity={0.85}
          />
          <path
            d={`M${x - 19} ${y - 13}Q${x - 20} ${y - 34} ${x} ${y - 34}Q${x + 20} ${y - 34} ${x + 19} ${y - 13}Z`}
            fill={COFFEE}
            stroke={shade(COFFEE, -0.4)}
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
          <circle cx={x - 6} cy={y - 26} r={2} fill={p.pale} opacity={0.7} />
          <circle cx={x + 7} cy={y - 22} r={2} fill={p.pale} opacity={0.7} />
        </g>
      );
    case 'donut':
      return (
        <g>
          <ellipse
            cx={x}
            cy={y - 10}
            rx={22}
            ry={11}
            fill={crust}
            stroke={edge}
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
          <ellipse
            cx={x}
            cy={y - 13}
            rx={18}
            ry={8}
            fill={mix('#ff8fab', p.pale, 0.2)}
          />
          <ellipse
            cx={x}
            cy={y - 13}
            rx={6}
            ry={3}
            fill={shade(crust, -0.35)}
          />
        </g>
      );
    default:
      return (
        <g>
          <ellipse
            cx={x}
            cy={y - 6}
            rx={18}
            ry={7}
            fill={crust}
            stroke={edge}
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
          <circle cx={x - 6} cy={y - 7} r={2} fill={COFFEE} />
          <circle cx={x + 5} cy={y - 5} r={2} fill={COFFEE} />
          <circle cx={x + 1} cy={y - 9} r={1.6} fill={COFFEE} />
        </g>
      );
  }
}

/** A thing on the wall shelves at (x, y): a jar, a stack of cups, a small plant or a teapot. */
function ShelfThing({
  kind,
  x,
  y,
  p,
  pot,
}: {
  kind: number;
  x: number;
  y: number;
  p: Palette;
  pot: string;
}) {
  switch (kind) {
    case 0:
      return (
        <g>
          <path
            d={roundRect(x - 16, y - 40, 32, 40, 7)}
            fill={mix(p.pale, p.glow, 0.15)}
            fillOpacity={0.8}
            {...rim(p.glow, 1.5, 0.6)}
          />
          <path d={roundRect(x - 13, y - 26, 26, 23, 5)} fill={COFFEE} />
          <rect
            x={x - 18}
            y={y - 46}
            width={36}
            height={8}
            rx={4}
            fill={p.glow}
          />
        </g>
      );
    case 1:
      return (
        <g>
          {[0, 1, 2].map(k => (
            <path
              key={k}
              d={`M${x - 20} ${y - 14 - k * 13}H${x + 20}L${x + 16} ${y - k * 13}H${x - 16}Z`}
              fill={k === 1 ? p.glow : p.pale}
              {...rim(shade(p.body[1], -0.2), 1.5, 0.5)}
            />
          ))}
        </g>
      );
    case 2:
      return (
        <g>
          <path
            d={`M${x} ${y - 22}Q${x - 26} ${y - 40} ${x - 20} ${y - 56}Q${x - 6} ${y - 40} ${x} ${y - 22}ZM${x} ${y - 22}Q${x + 26} ${y - 44} ${x + 18} ${y - 60}Q${x + 4} ${y - 42} ${x} ${y - 22}ZM${x} ${y - 22}Q${x - 4} ${y - 50} ${x + 2} ${y - 68}Q${x + 8} ${y - 48} ${x} ${y - 22}Z`}
            fill={LEAF}
            stroke={shade(LEAF, -0.35)}
            strokeOpacity={0.5}
            strokeWidth={1.2}
          />
          <path
            d={`M${x - 16} ${y - 24}H${x + 16}L${x + 12} ${y}H${x - 12}Z`}
            fill={pot}
          />
        </g>
      );
    default:
      return (
        <g>
          <path
            d={`M${x + 20} ${y - 26}Q${x + 38} ${y - 32} ${x + 40} ${y - 44}`}
            fill="none"
            stroke={p.body[1]}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <path
            d={`M${x - 22} ${y - 26}Q${x - 34} ${y - 26} ${x - 32} ${y - 14}Q${x - 30} ${y - 8} ${x - 20} ${y - 10}`}
            fill="none"
            stroke={p.body[1]}
            strokeWidth={4}
          />
          <ellipse
            cx={x}
            cy={y - 18}
            rx={24}
            ry={18}
            fill={p.body[0]}
            {...rim(shade(p.body[1], -0.3), 1.5, 0.6)}
          />
          <ellipse cx={x} cy={y - 35} rx={10} ry={4} fill={p.body[1]} />
          <circle cx={x} cy={y - 40} r={3.5} fill={p.warm} />
        </g>
      );
  }
}

/** A wisp of steam rising from (x, y). */
const wisp = (x: number, y: number, sway: number) =>
  `M${x} ${y}C${x - sway} ${y - 24} ${x + sway} ${y - 44} ${x} ${y - 68}` +
  `C${x - sway} ${y - 88} ${x + sway * 0.6} ${y - 104} ${x} ${y - 120}`;

export function CafeCounter(props: SceneProps) {
  const {
    seed = 1,
    label = 'A cafe counter: an espresso machine and a glass case of pastries under two pendant lamps, a chalk menu board and shelves of jars, cups, plants and teapots on the wall, and a big smiling cup of coffee steaming at the end of the counter.',
  } = props;
  const ids = useSceneIds('cafe-counter', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const next = random(subSeed(seed, 1));
  const wood = mix(p.body[0], p.warm, 0.25);
  const slate = mix(p.ink, p.body[2], 0.25);
  const pot = mix(p.warm, '#c75b39', 0.6);
  const steel = mix(p.pale, p.ink, 0.12);
  const pastries: { kind: Pastry; x: number; y: number }[] = [];
  for (const shelf of [0, 1]) {
    for (let k = 0; k < 5; k++) {
      pastries.push({
        kind: pick(next, ['croissant', 'muffin', 'donut', 'cookie'] as const),
        x: Math.round(512 + k * 52 + between(next, -4, 4)),
        y: shelf ? 418 : 352,
      });
    }
  }
  const shelfThings: number[] = [];
  for (let k = 0; k < 8; k++) shelfThings.push(Math.floor(next() * 4));

  return (
    <SceneFrame
      {...props}
      name="cafe-counter"
      width={W}
      height={H}
      label={label}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('wood')}
          stops={[
            [0, shade(wood, 0.12)],
            [1, shade(wood, -0.18)],
          ]}
        />
        <Linear
          id={ids.id('top')}
          stops={[
            [0, shade(wood, 0.35)],
            [1, shade(wood, 0.05)],
          ]}
        />
        <Linear
          id={ids.id('steel')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(steel, -0.15)],
            [0.4, p.pale],
            [1, shade(steel, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('glass')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, p.pale, 0.55],
            [0.5, p.pale, 0.18],
            [1, p.pale, 0.4],
          ]}
        />
        <Linear
          id={ids.id('cup')}
          stops={[
            [0, p.pale],
            [1, mix(p.pale, p.warm, 0.2)],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.42],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      {/* The menu board, in chalk. */}
      <path
        d={roundRect(84, 52, 340, 200, 16)}
        fill={slate}
        {...rim(shade(wood, -0.2), 6, 1)}
      />
      <g
        stroke={p.pale}
        strokeLinecap="round"
        opacity={0.75}
        transform="translate(-30 -36)"
      >
        <path d="M150 126H300" strokeWidth={6} />
        {[0, 1, 2, 3, 4].map(k => (
          <g key={k}>
            <path
              d={`M150 ${160 + k * 26}H${226 + (k % 3) * 18}`}
              strokeWidth={3}
            />
            <path
              d={`M${252 + (k % 3) * 18} ${160 + k * 26}H330`}
              strokeWidth={2}
              strokeDasharray="1 7"
            />
            <path d={`M344 ${160 + k * 26}H368`} strokeWidth={3} />
          </g>
        ))}
        <path
          d="M398 198Q396 236 420 238Q444 236 442 198ZM442 206Q456 208 452 222Q448 230 440 228"
          strokeWidth={3}
          fill="none"
        />
        <path
          d="M410 188Q404 178 412 168M426 188Q420 176 428 164"
          strokeWidth={2.5}
          fill="none"
        />
      </g>

      {/* The shelves and what is on them. */}
      {[136, 230].map((y, row) => (
        <g key={y}>
          {shelfThings.slice(row * 4, row * 4 + 4).map((kind, k) => (
            <ShelfThing
              key={k}
              kind={kind}
              x={522 + k * 74}
              y={y}
              p={p}
              pot={pot}
            />
          ))}
          <rect
            x={482}
            y={y}
            width={300}
            height={12}
            rx={5}
            fill={ids.url('top')}
            {...rim(shade(wood, -0.3), 1.5, 0.5)}
          />
        </g>
      ))}

      {/* Pendant lamps, and their light. */}
      {[452, 830].map((x, i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={110}
            r={120}
            fill={ids.url('lamp')}
            className="bxs-pulse"
            style={{ animationDelay: `${n(i * 1.4)}s` }}
          />
          <line
            x1={x}
            y1={0}
            x2={x}
            y2={56}
            stroke={p.ink}
            strokeOpacity={0.6}
            strokeWidth={2}
          />
          <path
            d={`M${x - 30} 88Q${x - 30} 56 ${x} 56Q${x + 30} 56 ${x + 30} 88Z`}
            fill={i === 1 ? p.glow : COFFEE}
            {...rim(shade(COFFEE, -0.3), 1.5, 0.5)}
          />
          <ellipse
            cx={x}
            cy={88}
            rx={18}
            ry={5}
            fill={mix(p.warm, p.pale, 0.5)}
          />
        </g>
      ))}

      {/* A plant hanging in the corner. */}
      <line
        x1={1120}
        y1={0}
        x2={1120}
        y2={86}
        stroke={p.ink}
        strokeOpacity={0.5}
        strokeWidth={2}
      />
      <path
        d="M1120 120C1096 150 1090 190 1098 224M1120 120C1128 160 1124 200 1132 236M1120 120C1150 146 1160 176 1156 206"
        fill="none"
        stroke={LEAF}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <g fill={LEAF}>
        {[
          [1094, 160],
          [1100, 200],
          [1126, 170],
          [1132, 214],
          [1150, 160],
          [1158, 196],
        ].map(([x, y]) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx={9}
            ry={5}
            transform={`rotate(-30 ${x} ${y})`}
          />
        ))}
      </g>
      <path
        d="M1092 86H1148L1140 124Q1120 130 1100 124Z"
        fill={pot}
        {...rim(shade(pot, -0.35), 1.5, 0.6)}
      />

      {/* The counter. */}
      <rect
        y={COUNTER + 14}
        width={W}
        height={H - COUNTER - 14}
        fill={ids.url('wood')}
      />
      <g stroke={shade(wood, -0.35)} strokeOpacity={0.25} strokeWidth={3}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => (
          <line
            key={k}
            x1={60 + k * 100}
            y1={COUNTER + 30}
            x2={60 + k * 100}
            y2={H}
          />
        ))}
      </g>
      <g
        fill="none"
        stroke={shade(wood, 0.2)}
        strokeOpacity={0.35}
        strokeWidth={2}
        strokeLinecap="round"
      >
        {[0, 1, 2, 3, 4].map(k => {
          const x = 90 + k * 230 + between(next, -30, 30);
          const y = COUNTER + 70 + between(next, 0, 110);
          return (
            <path
              key={k}
              d={`M${n(x)} ${n(y)}Q${n(x + 40)} ${n(y - 14)} ${n(x + 80)} ${n(y)}T${n(x + 160)} ${n(y)}`}
            />
          );
        })}
      </g>
      <rect
        y={H - 30}
        width={W}
        height={30}
        fill={shade(wood, -0.3)}
        opacity={0.5}
      />
      <rect
        y={COUNTER + 20}
        width={W}
        height={10}
        fill={p.ink}
        opacity={0.08}
      />
      <rect
        x={-10}
        y={COUNTER}
        width={W + 20}
        height={20}
        rx={8}
        fill={ids.url('top')}
        {...rim(shade(wood, -0.3), 2, 0.6)}
      />

      {/* The espresso machine. */}
      <ellipse
        cx={262}
        cy={COUNTER + 2}
        rx={130}
        ry={8}
        fill={p.ink}
        opacity={0.12}
      />
      <path
        d={roundRect(150, 300, 224, 146, 18)}
        fill={ids.url('steel')}
        {...rim(p.glow, 2.5)}
      />
      <path d={roundRect(150, 300, 224, 28, 14)} fill={p.glow} opacity={0.85} />
      <circle
        cx={262}
        cy={352}
        r={16}
        fill={p.pale}
        {...rim(shade(steel, -0.4), 2, 0.6)}
      />
      <path
        d="M262 352L272 344"
        stroke={p.ink}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path
        d="M190 380H236M288 380H334"
        stroke={shade(steel, -0.45)}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <path
        d="M204 388V398M320 388V398"
        stroke={shade(steel, -0.45)}
        strokeWidth={6}
      />
      <path
        d={`M200 ${COUNTER - 28}H228L224 ${COUNTER - 6}Q214 ${COUNTER - 2} 204 ${COUNTER - 6}Z`}
        fill={p.pale}
        {...rim(p.body[1], 1.5, 0.6)}
      />
      <path
        d="M356 360Q380 380 372 420"
        fill="none"
        stroke={shade(steel, -0.3)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={roundRect(162, 282, 46, 18, 4)}
        fill={p.pale}
        {...rim(p.body[1], 1.5, 0.5)}
      />
      <path
        d={roundRect(214, 284, 40, 16, 4)}
        fill={p.pale}
        {...rim(p.body[1], 1.5, 0.5)}
      />

      {/* The pastry case. */}
      <path
        d={roundRect(480, 290, 290, 156, 14)}
        fill={mix(p.pale, p.warm, 0.12)}
        {...rim(shade(wood, -0.2), 2, 0.6)}
      />
      <rect
        x={492}
        y={358}
        width={266}
        height={6}
        rx={3}
        fill={shade(wood, -0.1)}
      />
      <rect
        x={492}
        y={424}
        width={266}
        height={6}
        rx={3}
        fill={shade(wood, -0.1)}
      />
      {pastries.map(({ kind, x, y }, i) => (
        <PastryShape key={i} kind={kind} x={n(x)} y={y} p={p} />
      ))}
      <path
        d={roundRect(480, 290, 290, 156, 14)}
        fill={ids.url('glass')}
        {...rim(p.glow, 2.5)}
      />
      <path
        d="M500 306L540 306M500 318L520 318"
        stroke={p.pale}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.8}
      />

      {/* The mascot: a big cup with a smile, steaming. */}
      <ellipse
        cx={968}
        cy={COUNTER - 2}
        rx={118}
        ry={14}
        fill={shade(p.pale, -0.06)}
        {...rim(p.body[1], 1.5, 0.5)}
      />
      <path
        d="M1044 336Q1100 336 1098 376Q1096 412 1040 410"
        fill="none"
        stroke={p.glow}
        strokeOpacity={0.65}
        strokeWidth={21}
        strokeLinecap="round"
      />
      <path
        d="M1044 336Q1100 336 1098 376Q1096 412 1040 410"
        fill="none"
        stroke={p.pale}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <path
        d={`M880 310H1056Q1052 ${COUNTER - 10} 968 ${COUNTER - 8}Q884 ${COUNTER - 10} 880 310Z`}
        fill={ids.url('cup')}
        {...rim(p.glow, 3)}
      />
      <ellipse
        cx={968}
        cy={310}
        rx={88}
        ry={16}
        fill={COFFEE}
        {...rim(p.glow, 3)}
      />
      <path
        d="M968 320C956 306 940 312 948 300C956 292 966 300 968 306C970 300 980 292 988 300C996 312 980 306 968 320Z"
        fill={mix(p.pale, p.warm, 0.3)}
      />
      <circle cx={944} cy={366} r={7} fill={p.ink} />
      <circle cx={992} cy={366} r={7} fill={p.ink} />
      <circle cx={942} cy={363} r={2.4} fill={p.pale} />
      <circle cx={990} cy={363} r={2.4} fill={p.pale} />
      <ellipse
        cx={926}
        cy={384}
        rx={10}
        ry={6}
        fill={mix(p.warm, '#ff6f91', 0.6)}
        opacity={0.45}
      />
      <ellipse
        cx={1010}
        cy={384}
        rx={10}
        ry={6}
        fill={mix(p.warm, '#ff6f91', 0.6)}
        opacity={0.45}
      />
      <path
        d="M954 386Q968 400 982 386"
        fill="none"
        stroke={p.ink}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <g
        fill="none"
        stroke={p.pale}
        strokeWidth={9}
        strokeLinecap="round"
        opacity={0.9}
      >
        <path
          className="bxs-rise"
          d={wisp(938, 286, 14)}
          style={{ animationDelay: '0s' }}
        />
        <path
          className="bxs-rise"
          d={wisp(970, 280, 18)}
          style={{ animationDelay: '1.5s' }}
        />
        <path
          className="bxs-rise"
          d={wisp(1002, 286, 12)}
          style={{ animationDelay: '3s' }}
        />
      </g>
      <g filter={ids.url('glow')}>
        <Sparkle
          x={862}
          y={268}
          size={11}
          color={p.warm}
          className="bxs-twinkle"
          delay={0.5}
        />
        <Sparkle
          x={1076}
          y={290}
          size={9}
          color={p.glow}
          className="bxs-twinkle"
          delay={1.8}
        />
        <Sparkle
          x={1092}
          y={210}
          size={7}
          color={p.warm}
          className="bxs-twinkle"
          delay={2.6}
        />
      </g>
    </SceneFrame>
  );
}
