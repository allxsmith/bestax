/**
 * Council chamber: a town council in the middle of a vote. Nine members sit
 * at a long curved bench under tall windows, seven with a hand up, and the
 * public watches from the chairs in front. Nobody has a face to read: hair and
 * clothes tell them apart.
 *
 * The bell on the wall and the middle of the bench are in the middle of the
 * frame, so a square crop still says what the room is. The seed picks who is
 * in the public seats.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  between,
  mix,
  n,
  paletteFor,
  pick,
  random,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const LABEL =
  "Nine members of a town council at a long curved bench below tall windows and the town's bell, seven of them with a hand up, and a full public gallery watching.";

const WOOD = '#a8703f';
const INK = '#1d2530';
const SKIN = ['#f0c8a8', '#c98e66', '#8a5a3c', '#e3b18b', '#6b4430'] as const;
const HAIR = [
  '#3a2a22',
  '#7a4b2b',
  '#c9a263',
  '#22222a',
  '#b9b6b0',
  '#8b3f2a',
] as const;
const COATS = [
  '#d9573f',
  '#e9b23a',
  '#3c7f86',
  '#5867a8',
  '#7c9c5a',
  '#c77b9b',
  '#39506b',
] as const;

type Cut = 'short' | 'long' | 'bun' | 'bald' | 'scarf' | 'curls';

interface Member {
  skin: string;
  hair: string;
  coat: string;
  cut: Cut;
  votes: boolean;
}

/** From the left of the bench to the right. The fourth and eighth vote no. */
const MEMBERS: Member[] = [
  { skin: SKIN[0], hair: HAIR[4], coat: '#39506b', cut: 'short', votes: true },
  { skin: SKIN[2], hair: HAIR[3], coat: '#e9b23a', cut: 'curls', votes: true },
  { skin: SKIN[3], hair: HAIR[5], coat: '#3c7f86', cut: 'long', votes: true },
  { skin: SKIN[0], hair: HAIR[4], coat: '#6d5a73', cut: 'bald', votes: false },
  {
    skin: SKIN[1],
    hair: '#b8432e',
    coat: '#2f4a63',
    cut: 'scarf',
    votes: true,
  },
  { skin: SKIN[4], hair: HAIR[3], coat: '#d9573f', cut: 'short', votes: true },
  { skin: SKIN[3], hair: HAIR[2], coat: '#5867a8', cut: 'bun', votes: true },
  { skin: SKIN[0], hair: HAIR[1], coat: '#77806b', cut: 'short', votes: false },
  { skin: SKIN[1], hair: HAIR[0], coat: '#c77b9b', cut: 'long', votes: true },
];

/** How the public wear their hair, from the left. */
const PUBLIC = [
  'short',
  'long',
  'bun',
  'short',
  'hat',
  'long',
  'short',
  'bun',
  'long',
  'short',
  'long',
] as const;

const channel = (hex: string, at: number) =>
  parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);

/** `color` under a light of the color `light`, `level` as bright. */
const lit = (color: string, light: string, level: number) =>
  `#${[0, 1, 2]
    .map(at =>
      Math.min(
        255,
        Math.round((channel(color, at) * channel(light, at) * level) / 255)
      )
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

/** How far the bench falls away from its middle, at a place from -1 to 1. */
const fall = (along: number) => 62 * along * along;

/** Hair from the front, over a head of radius 25 at (0, 0). */
const CUTS: Record<Cut, string> = {
  short:
    'M-26 0C-30 -24 -16 -32 2 -31C20 -31 31 -20 26 0C23 -9 19 -14 13 -17C0 -11 -14 -12 -20 -16C-23 -11 -25 -6 -26 0Z',
  long: 'M-26 6C-32 -24 -16 -33 2 -32C22 -32 32 -20 26 6C24 -6 20 -14 12 -18C2 -8 -14 -8 -20 -10C-23 -5 -25 0 -26 6Z',
  bun: 'M-26 0C-30 -24 -16 -30 0 -30C18 -30 30 -22 26 0C22 -12 12 -18 0 -18C-12 -18 -22 -12 -26 0Z',
  bald: 'M-26 4C-28 -4 -27 -9 -24 -13C-22 -8 -23 0 -22 5ZM26 4C28 -4 27 -9 24 -13C22 -8 23 0 22 5Z',
  scarf:
    'M0 -33C20 -33 31 -20 30 0C29 18 18 34 2 36C-18 34 -29 18 -30 0C-31 -20 -20 -33 0 -33ZM0 -21C-13 -21 -20 -12 -19 2C-18 16 -10 25 0 25C10 25 18 16 19 2C20 -12 13 -21 0 -21Z',
  curls: '',
};
const CURLS = [
  [-23, -8, 9],
  [-18, -20, 11],
  [-5, -27, 11],
  [9, -26, 11],
  [20, -17, 11],
  [24, -6, 9],
] as const;

export function CouncilChamber(props: SceneProps) {
  const { seed = 1, label = LABEL } = props;
  const ids = useSceneIds('council-chamber', props.idPrefix);
  const p = paletteFor(props, 'day');
  const lamp = mix(p.warm, p.pale, 0.45);
  const t = (color: string, level = 0.66) =>
    p.dark ? lit(color, lamp, level) : color;
  const wood = t(WOOD);
  const wall = t('#efe6d2', 0.36);
  const trim = t('#d8c8a6', 0.42);
  const brass = p.dark ? p.warm : '#d79a1e';
  const ink = p.dark ? p.ink : INK;

  const member = (who: Member, at: number) => {
    const along = (at - 4) / 4;
    const size = 1 + 0.16 * Math.abs(along);
    const skin = t(who.skin, 0.86);
    const coat = t(who.coat, 0.86);
    const hair = t(who.hair, 0.86);
    const sleeve = { stroke: coat, strokeWidth: 17, fill: 'none' } as const;
    // The hand on the outer side goes up, so it never covers a neighbor.
    const side = along < 0 ? -1 : 1;
    return (
      <g
        key={at}
        transform={`translate(${n(600 + along * 462)} ${n(330 + fall(along))}) scale(${n(size)})`}
      >
        {/* A high-backed chair. */}
        <path
          d="M-46 92V-22Q-46 -46 0 -48Q46 -46 46 -22V92Z"
          fill={shade(wood, -0.34)}
        />
        <path
          d="M-37 92V-17Q-37 -37 0 -39Q37 -37 37 -17V92Z"
          fill={t('#8c3a31', 0.6)}
        />
        {who.cut === 'long' && (
          <path
            d="M-27 -2C-33 -26 -17 -32 1 -32C21 -32 33 -22 27 -2C26 16 34 28 30 42H-30C-34 28 -26 16 -27 -2Z"
            fill={shade(hair, -0.2)}
          />
        )}
        {who.cut === 'bun' && <circle cy={-36} r={13} fill={hair} />}
        {who.votes && (
          <g
            className="bxs-bob"
            style={{ animationDelay: `${n(at * -0.9)}s` }}
            strokeLinecap="round"
          >
            <path
              d={`M${side * 32} 60Q${side * 52} 34 ${side * 48} -20`}
              {...sleeve}
            />
            <path
              d={`M${side * 48} -24V-32`}
              stroke={t('#fbf6ea', 0.9)}
              strokeWidth={15}
            />
            <path
              d={`M${side * 48 - 7} -42v-16M${side * 48 - 1.5} -42v-20M${side * 48 + 4} -42v-18M${side * 48 + 8.5} -41v-12M${side * 48 - side * 9} -37l${side * -5} -8`}
              stroke={skin}
              strokeWidth={5.5}
            />
            <rect
              x={side * 48 - 10}
              y={-47}
              width={21}
              height={18}
              rx={8}
              fill={skin}
            />
          </g>
        )}
        <path d="M-45 100V58Q-45 37 -14 33H14Q45 37 45 58V100Z" fill={coat} />
        <path d="M-12 32L0 60L12 32Z" fill={t('#fbf6ea', 0.9)} />
        <path
          d="M-13 32L-1 66L-21 50ZM13 32L1 66L21 50Z"
          fill={shade(coat, -0.22)}
        />
        <rect
          x={-8}
          y={18}
          width={16}
          height={19}
          rx={6}
          fill={shade(skin, -0.14)}
        />
        <ellipse cy={1} rx={23} ry={26} fill={skin} />
        {who.cut === 'curls' ? (
          CURLS.map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill={hair} />
          ))
        ) : (
          <path d={CUTS[who.cut]} fill={hair} fillRule="evenodd" />
        )}
      </g>
    );
  };

  /** One tall arched window, by the middle of its sill. */
  const arch = (x: number) => (
    <g key={x}>
      <path
        d={`M${x - 76} 262V112A76 76 0 0 1 ${x + 76} 112V262Z`}
        fill={trim}
      />
      <path
        d={`M${x - 62} 250V112A62 62 0 0 1 ${x + 62} 112V250Z`}
        fill={ids.url('sky')}
      />
      <path
        d={`M${x - 62} 214Q${x - 24} 190 ${x + 8} 206T${x + 62} 196V250H${x - 62}Z`}
        fill={p.dark ? mix(p.field[1], p.ink, 0.3) : '#9cc3a6'}
      />
      <path
        d={`M${x} 50V250M${x - 62} 112H${x + 62}M${x - 62} 182H${x + 62}`}
        stroke={trim}
        strokeWidth={7}
      />
      <rect
        x={x - 88}
        y={256}
        width={176}
        height={13}
        rx={4}
        fill={shade(trim, 0.16)}
      />
    </g>
  );

  const next = random(subSeed(seed, 2));
  const seats = Array.from({ length: 11 }, (_, at) => ({
    x: n(40 + at * 112 + between(next, -9, 9)),
    y: n(618 + between(next, -9, 9)),
    coat: COATS[(at * 3 + 1) % COATS.length],
    hair: HAIR[(at * 5 + 1) % HAIR.length],
    skin: pick(next, SKIN),
    cut: PUBLIC[at],
  }));

  const bench = (y: number) => `M70 ${y + 66}Q335 ${y} 600 ${y}T1130 ${y + 66}`;

  return (
    <SceneFrame
      {...props}
      name="council-chamber"
      width={W}
      height={H}
      label={label}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={
            p.dark
              ? [
                  [0, p.field[0]],
                  [1, mix(p.field[2], p.glow, 0.3)],
                ]
              : [
                  [0, '#9fd0e8'],
                  [1, '#eaf5f2'],
                ]
          }
        />
        <Linear
          id={ids.id('bench')}
          stops={[
            [0, shade(wood, 0.06)],
            [1, shade(wood, -0.26)],
          ]}
        />
        <Radial
          id={ids.id('glow')}
          stops={[
            [0, p.warm, p.dark ? 0.5 : 0.28],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      <rect width={W} height={470} fill={wall} />
      <rect width={W} height={26} fill={trim} />
      <rect y={270} width={W} height={210} fill={shade(wood, -0.1)} />
      {Array.from({ length: 12 }, (_, at) => (
        <rect
          key={at}
          x={14 + at * 99}
          y={288}
          width={83}
          height={180}
          rx={3}
          fill={shade(wood, -0.2)}
        />
      ))}
      <rect y={264} width={W} height={12} fill={shade(wood, 0.2)} />
      {[140, 372, 828, 1060].map(arch)}

      {/* The town's bell, on a round plaque over the chair. */}
      <circle cx={600} cy={146} r={190} fill={ids.url('glow')} />
      <circle cx={600} cy={146} r={88} fill={shade(wood, -0.25)} />
      <circle
        cx={600}
        cy={146}
        r={77}
        fill={t('#2f5d73', 0.6)}
        stroke={brass}
        strokeWidth={5}
      />
      <path
        d="M600 91a10 10 0 0 1 10 11C629 107 638 123 638 144V165L648 181H552L562 165V144C562 123 571 107 590 102A10 10 0 0 1 600 91Z"
        fill={brass}
      />
      <path d="M585 187h30a15 11 0 0 1 -30 0Z" fill={brass} />
      <path
        d="M572 154c13 -14 43 -14 56 0"
        fill="none"
        stroke={shade(brass, -0.35)}
        strokeWidth={5}
        strokeLinecap="round"
      />

      <rect y={470} width={W} height={205} fill={t('#47606d', 0.5)} />
      {MEMBERS.map(member)}

      {/* The bench, curving round toward the public. */}
      <path d={`${bench(402)}V600H70Z`} fill={ids.url('bench')} />
      {Array.from({ length: 9 }, (_, at) => {
        const along = (at - 4) / 4;
        const x = 600 + along * 462;
        const y = 418 + fall(along);
        return (
          <g key={at}>
            <rect
              x={n(x - 49)}
              y={n(y + 24)}
              width={98}
              height={72}
              rx={4}
              fill={shade(wood, -0.24)}
              stroke={shade(wood, 0.14)}
              strokeWidth={2}
            />
            <rect
              x={n(x - 31)}
              y={n(y + 34)}
              width={62}
              height={17}
              rx={3}
              fill={t('#fbf6ea', 0.9)}
            />
            <path
              d={`M${n(x - 20)} ${n(y + 42.5)}h40`}
              stroke={ink}
              strokeWidth={4}
              strokeOpacity={0.55}
            />
            <path
              d={`M${n(x + 40)} ${n(y - 10)}q2 -22 -9 -31`}
              fill="none"
              stroke={ink}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <circle cx={n(x + 30)} cy={n(y - 42)} r={5} fill={ink} />
          </g>
        );
      })}
      <path
        d={bench(408)}
        fill="none"
        stroke={shade(wood, 0.3)}
        strokeWidth={13}
        strokeLinecap="round"
      />

      {/* The public, from behind. */}
      {seats.map(who => (
        <g key={who.x} transform={`translate(${who.x} ${who.y})`}>
          <path
            d="M-44 90V34Q-44 10 0 8Q44 10 44 34V90Z"
            fill={t(who.coat, 0.5)}
          />
          <rect x={-9} y={-6} width={18} height={20} fill={t(who.skin, 0.5)} />
          <circle cy={-22} r={26} fill={t(who.skin, 0.5)} />
          <path
            d={
              who.cut === 'long'
                ? 'M-28 -22A28 28 0 0 1 28 -22V12Q0 24 -28 12Z'
                : 'M-28 -20A28 28 0 0 1 28 -20Q26 0 12 4H-12Q-26 0 -28 -20Z'
            }
            fill={t(who.hair, 0.5)}
          />
          {who.cut === 'bun' && (
            <circle cy={-50} r={12} fill={t(who.hair, 0.5)} />
          )}
          {who.cut === 'hat' && (
            <path
              d="M-46 -24Q0 -10 46 -24Q34 -34 26 -34Q24 -58 0 -58Q-24 -58 -26 -34Q-34 -34 -46 -24Z"
              fill={t('#e9dcc0', 0.5)}
            />
          )}
          <rect
            x={-50}
            y={44}
            width={100}
            height={40}
            rx={9}
            fill={shade(wood, -0.42)}
          />
        </g>
      ))}
    </SceneFrame>
  );
}
