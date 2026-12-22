/**
 * Night studio: a home studio after dark, for a show's home page. A
 * microphone hangs from a boom arm clamped to the desk, a pair of
 * headphones hung over the arm, beside a small mixer with its lamps lit. On
 * the wall an ON AIR lamp glows, and in the window behind, a sound wave
 * rises across the sky as a constellation: stars at its peaks and troughs,
 * joined by thin lines. The left of the frame stays a calm wall for a
 * headline, and everything the eye goes to sits on the right, inside the
 * band a wide hero crops to. The microphone is the hero object and has no
 * trick, since the scene sits behind a title: the lamp breathes, the wave's
 * stars twinkle one after another and the mixer's lamps flicker. The seed
 * shapes the wave and scatters the stars.
 */
import {
  Glow,
  Field,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  pt,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** The window, and the glass inside its frame. */
const WINDOW = { x: 764, y: 118, width: 330, height: 296 };
const GLASS = { x: 778, y: 132, width: 302, height: 268 };

/** The desk's top, which runs off the right of the frame. */
const DESK = { x: 610, y: 482 };

/** Where the microphone hangs, by the top of its body. */
const MIC = { x: 726, y: 326 };

/** The boom arm: its clamp on the desk, its elbow, and the end the microphone hangs from. */
const CLAMP: Point = [1128, DESK.y];
const ELBOW: Point = [1066, 246];
const END: Point = [MIC.x, 292];

/** The spring along the lower arm, held off it by a stub at each end. */
const SPRING = 'M1110.6 416L1100 418.8L1067.8 296L1078.4 293.2';

/** The sky beyond the glass, whatever the palette. */
const OUTSIDE = ['#070b22', '#16215a', '#2b2f6e'] as const;

/** The lamp's own red, which every palette's lamp starts from. */
const LAMP = '#ff5a4f';

const MOTION = [
  '.bxs-night-studio .night-studio-breathe{animation:night-studio-breathe 3.2s ease-in-out infinite}',
  '@keyframes night-studio-breathe{0%,100%{opacity:1}50%{opacity:.62}}',
  '.bxs-night-studio .night-studio-level{animation:night-studio-level 1.1s steps(2,end) infinite}',
  '@keyframes night-studio-level{0%,100%{opacity:1}50%{opacity:.2}}',
].join('');

/** The strokes of the lamp's letters, each in a box 14 wide and 20 tall. */
const LETTERS: Record<string, string> = {
  O: 'M4 0H10Q14 0 14 4V16Q14 20 10 20H4Q0 20 0 16V4Q0 0 4 0Z',
  N: 'M0 20V0L14 20V0',
  A: 'M0 20L7 0L14 20M3.5 12H10.5',
  I: 'M7 0V20',
  R: 'M0 20V0H9Q14 0 14 5.5Q14 11 9 11H0M8 11L14 20',
};

/** Where each letter of ON AIR starts, across the lamp's face. */
const SPELLING: readonly (readonly [string, number])[] = [
  ['O', 0],
  ['N', 22],
  ['A', 54],
  ['I', 72],
  ['R', 90],
];

export function NightStudio(props: SceneProps) {
  const {
    seed = 1,
    label = 'A home studio with a microphone on a boom arm, headphones hung on it, a lit ON AIR lamp, and a window where a sound wave rises among the stars.',
  } = props;
  const ids = useSceneIds('night-studio', props.idPrefix);
  const p = paletteFor(props, 'night');
  const wood = mix(p.body[2], p.ink, p.dark ? 0.5 : 0.25);
  const metal = mix(p.pale, p.body[1], p.dark ? 0.45 : 0.6);
  const dark = mix(p.ink, p.body[2], 0.3);
  const lamp = mix(LAMP, p.warm, 0.18);

  // The sound wave: peaks and troughs across the glass, climbing to the right.
  const shape = random(subSeed(seed, 1));
  const count = 12;
  const wave: Point[] = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const x = GLASS.x + 22 + t * (GLASS.width - 44);
    const middle = GLASS.y + 196 - t * 96;
    const swing = between(shape, 16, 26 + t * 34);
    return [n(x), n(middle + (i % 2 ? -swing : swing * 0.6))];
  });
  const nearWave = (x: number, y: number) =>
    wave.some(([wx, wy]) => (x - wx) * (x - wx) + (y - wy) * (y - wy) < 380);

  return (
    <SceneFrame
      {...props}
      name="night-studio"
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
            [0.6, OUTSIDE[1]],
            [1, OUTSIDE[2]],
          ]}
        />
        <Linear
          id={ids.id('desk')}
          stops={[
            [0, shade(wood, 0.08)],
            [1, mix(wood, p.ink, 0.55)],
          ]}
        />
        <Linear
          id={ids.id('mic')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, -0.25)],
            [0.4, shade(metal, 0.3)],
            [1, shade(metal, -0.4)],
          ]}
        />
        <Linear
          id={ids.id('grille')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(dark, 0.12)],
            [0.4, shade(dark, 0.3)],
            [1, dark],
          ]}
        />
        <Radial
          id={ids.id('lamplight')}
          stops={[
            [0, lamp, 0.5],
            [0.4, lamp, 0.16],
            [1, lamp, 0],
          ]}
        />
        <Radial
          id={ids.id('moonlight')}
          stops={[
            [0, p.glow, p.dark ? 0.22 : 0.16],
            [1, p.glow, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
        <Glow id={ids.id('soft')} blur={2} strength={1.2} />
        <clipPath id={ids.id('glass')}>
          <path
            d={roundRect(GLASS.x, GLASS.y, GLASS.width, GLASS.height, 10)}
          />
        </clipPath>
      </defs>

      {/* The light the window lets onto the wall. */}
      <ellipse
        cx={930}
        cy={300}
        rx={460}
        ry={320}
        fill={ids.url('moonlight')}
      />

      {/* The window, and the sound wave among its stars. */}
      <path
        d={roundRect(WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height, 16)}
        fill={wood}
        {...rim(p.glow, 1.5, 0.45)}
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
          seed={subSeed(seed, 2)}
          count={54}
          box={GLASS}
          palette={p.dark ? p : { ...p, pale: '#f2f5ff' }}
          options={{ r: [0.5, 1.4], spacing: 16, avoid: nearWave }}
        />
        <path
          d={wave.map((point, i) => `${i ? 'L' : 'M'}${pt(point)}`).join('')}
          fill="none"
          stroke={p.glow}
          strokeOpacity={0.6}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <g filter={ids.url('soft')}>
          {wave.map(([x, y], i) =>
            i % 3 === 1 ? (
              <Sparkle
                key={i}
                x={x}
                y={y}
                size={7.5}
                color="#f2f5ff"
                className="bxs-twinkle"
                delay={n(i * 0.3)}
              />
            ) : (
              <circle
                key={i}
                className="bxs-twinkle"
                style={{ animationDelay: `${n(i * 0.3)}s` }}
                cx={x}
                cy={y}
                r={3}
                fill={i % 3 ? p.warm : p.glow}
              />
            )
          )}
        </g>
      </g>
      {/* Its bars, edged with light: the wood alone matches the night behind them. */}
      <g fill={wood} {...rim(p.glow, 1.5, 0.35)}>
        <rect x={GLASS.x} y={GLASS.y + 92} width={GLASS.width} height={8} />
        <rect
          x={GLASS.x + GLASS.width / 2 - 4}
          y={GLASS.y}
          width={8}
          height={GLASS.height}
        />
      </g>
      <path
        d={roundRect(
          WINDOW.x - 12,
          WINDOW.y + WINDOW.height - 4,
          WINDOW.width + 24,
          13,
          4
        )}
        fill={shade(wood, 0.08)}
        {...rim(p.glow, 1.5, 0.4)}
      />

      {/* The ON AIR lamp on the wall. */}
      <circle
        className="night-studio-breathe"
        cx={660}
        cy={180}
        r={150}
        fill={ids.url('lamplight')}
      />
      <path d="M636 140V152M684 140V152" stroke={dark} strokeWidth={3} />
      <path
        d={roundRect(588, 150, 144, 58, 10)}
        fill={mix(lamp, p.ink, 0.72)}
        {...rim(lamp, 2, 0.9)}
      />
      <g
        className="night-studio-breathe"
        transform="translate(608 169)"
        fill="none"
        stroke={mix(lamp, p.pale, 0.35)}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={ids.url('glow')}
      >
        {SPELLING.map(([letter, x]) => (
          <path key={x} transform={`translate(${x} 0)`} d={LETTERS[letter]} />
        ))}
      </g>

      {/* The desk, with the mixer on it. */}
      <rect
        x={DESK.x + 26}
        y={DESK.y + 16}
        width={W - DESK.x}
        height={H - DESK.y}
        fill={ids.url('desk')}
      />
      <path
        d={`M${DESK.x + 8} ${DESK.y}H${W + 10}V${DESK.y + 18}H${DESK.x + 8}Q${DESK.x} ${DESK.y + 18} ${DESK.x} ${DESK.y + 9}Q${DESK.x} ${DESK.y} ${DESK.x + 8} ${DESK.y}Z`}
        fill={shade(wood, 0.16)}
        {...rim(p.glow, 1.5, 0.45)}
      />
      <path
        d={roundRect(826, DESK.y - 36, 132, 36, 6)}
        fill={dark}
        {...rim(p.glow, 1.5, 0.5)}
      />
      {[850, 878].map(x => (
        <g key={x}>
          <circle cx={x} cy={DESK.y - 18} r={8} fill={metal} />
          <path
            d={`M${x} ${DESK.y - 18}L${x + 4} ${DESK.y - 24}`}
            stroke={dark}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </g>
      ))}
      {[0, 1, 2, 3, 4].map(i => (
        <rect
          key={i}
          className={i > 2 ? 'night-studio-level' : undefined}
          style={i > 2 ? { animationDelay: `${n(i * 0.27)}s` } : undefined}
          x={902 + i * 9}
          y={DESK.y - 27}
          width={6}
          height={18}
          rx={1.5}
          fill={i > 3 ? lamp : i > 2 ? p.warm : p.glow}
        />
      ))}

      {/* A cup, steaming a little. */}
      <path
        d={`M1000 ${DESK.y}V${DESK.y - 30}H1038V${DESK.y}Z`}
        fill={mix(p.body[0], p.pale, 0.25)}
        {...rim(p.glow, 1.5, 0.5)}
      />
      <path
        d={`M1038 ${DESK.y - 24}Q1052 ${DESK.y - 24} 1052 ${DESK.y - 15}Q1052 ${DESK.y - 6} 1038 ${DESK.y - 7}`}
        fill="none"
        stroke={mix(p.body[0], p.pale, 0.25)}
        strokeWidth={4}
      />
      {[1011, 1027].map((x, i) => (
        <path
          key={x}
          className="bxs-rise"
          style={{ animationDelay: `${n(i * 1.9)}s` }}
          d={`M${x} ${DESK.y - 40}q5 -8 0 -16q-5 -8 0 -16`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={p.dark ? 0.35 : 0.6}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      ))}

      {/* The boom arm, clamped to the desk. */}
      <g
        fill="none"
        stroke={metal}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={`M${pt(CLAMP)}L${pt(ELBOW)}`} strokeWidth={9} />
        <path d={`M${pt(ELBOW)}L${pt(END)}`} strokeWidth={8} />
        <path d={SPRING} stroke={dark} strokeWidth={3} />
      </g>
      <circle
        cx={ELBOW[0]}
        cy={ELBOW[1]}
        r={11}
        fill={dark}
        {...rim(p.glow, 1.5, 0.6)}
      />
      <path
        d={roundRect(CLAMP[0] - 20, CLAMP[1] - 16, 40, 40, 6)}
        fill={dark}
        {...rim(p.glow, 1.5, 0.5)}
      />

      {/* The headphones, hung over the arm. */}
      <g transform="translate(0 -15)">
        <path
          d="M958 356Q952 262 998 262Q1044 262 1038 356"
          fill="none"
          stroke={dark}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <path
          d="M958 356Q952 262 998 262Q1044 262 1038 356"
          fill="none"
          stroke={p.glow}
          strokeOpacity={0.4}
          strokeWidth={1.5}
        />
        {[958, 1038].map(x => (
          <g key={x}>
            <path
              d={roundRect(x - 17, 340, 34, 60, 15)}
              fill={mix(p.body[1], p.ink, 0.25)}
              {...rim(p.glow, 1.5, 0.6)}
            />
            <path
              d={roundRect(x - 9, 350, 18, 40, 9)}
              fill={mix(p.body[0], p.pale, 0.2)}
              opacity={0.55}
            />
          </g>
        ))}
      </g>

      {/* The microphone, in its cradle at the end of the arm. */}
      <g>
        <path
          d={`M${MIC.x} ${END[1]}V${MIC.y + 8}`}
          stroke={dark}
          strokeWidth={7}
          strokeLinecap="round"
        />
        <circle
          cx={MIC.x}
          cy={END[1]}
          r={9}
          fill={dark}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d={roundRect(MIC.x - 27, MIC.y, 54, 122, 27)}
          fill={ids.url('mic')}
          {...rim(p.glow, 2.5, 0.8)}
        />
        <path
          d={`M${MIC.x - 27} ${MIC.y + 60}V${MIC.y + 27}A27 27 0 0 1 ${MIC.x + 27} ${MIC.y + 27}V${MIC.y + 60}Z`}
          fill={ids.url('grille')}
        />
        <g stroke={p.pale} strokeOpacity={0.22} strokeWidth={1.5}>
          {[14, 26, 38, 50].map(y => (
            <path
              key={y}
              d={`M${MIC.x - (y < 20 ? 22 : 26)} ${MIC.y + y}H${MIC.x + (y < 20 ? 22 : 26)}`}
            />
          ))}
          <path
            d={`M${MIC.x - 9} ${MIC.y + 4}V${MIC.y + 60}M${MIC.x + 9} ${MIC.y + 4}V${MIC.y + 60}`}
          />
        </g>
        <rect
          x={MIC.x - 27}
          y={MIC.y + 58}
          width={54}
          height={7}
          fill={shade(metal, -0.45)}
        />
        <g className="night-studio-breathe">
          <circle
            cx={MIC.x}
            cy={MIC.y + 86}
            r={20}
            fill={ids.url('lamplight')}
          />
          <circle cx={MIC.x} cy={MIC.y + 86} r={5} fill={lamp} />
        </g>
        <path
          d={`M${MIC.x - 16} ${MIC.y + 72}V${MIC.y + 104}`}
          stroke={p.pale}
          strokeOpacity={0.45}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
    </SceneFrame>
  );
}
