/**
 * Save the date: an invitation card standing up out of its envelope, the
 * envelope's open flap showing either side of it and a heart seal on its
 * front, flowers tucked behind, with a calendar page and a pair of rings beside it, for a
 * wedding planner's or an event's hero. The card carries a heart and lines,
 * never words, so a template's own heading says what it announces. It floats
 * on no field of its own, over a soft round glow, so it sits on a page of
 * either scheme. At rest the card floats a little and the sparkles twinkle;
 * its trick, in a SceneButton, slides the card up out of the envelope and
 * sends small hearts floating up from the flowers. The seed turns the flowers
 * and the side pieces a little and scatters the sparkles.
 */
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 520;
const H = 420;

/** The envelope's body, which the card stands in. */
const ENV = { x: 128, y: 214, w: 264, h: 126 };
/** The card, its lower part inside the envelope. */
const CARD = { x: 170, y: 66, w: 180, h: 236 };

/** A heart centred on (0, 0), `size` across. */
const heart = (size: number): string => {
  const s = size / 2;
  return (
    `M0 ${n(s * 0.9)}C${n(-s * 1.2)} ${n(s * 0.1)} ${n(-s * 0.9)} ${n(-s * 0.95)} 0 ${n(-s * 0.35)}` +
    `C${n(s * 0.9)} ${n(-s * 0.95)} ${n(s * 1.2)} ${n(s * 0.1)} 0 ${n(s * 0.9)}Z`
  );
};

/**
 * Rest: the card floats a little. Trick, while the SceneButton round it
 * carries `data-trick`: the card slides up out of the envelope and back, and
 * a few hearts float up and fade, hidden in their attributes at rest.
 */
const MOTION = [
  '.bxs-save-the-date .save-the-date-card{animation:save-the-date-float 6s ease-in-out infinite}',
  '[data-trick] .bxs-save-the-date .save-the-date-card{animation:save-the-date-out 1.4s ease-in-out}',
  '[data-trick] .bxs-save-the-date .save-the-date-hearts{animation:save-the-date-hearts 1.4s ease-out}',
  '@keyframes save-the-date-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
  '@keyframes save-the-date-out{0%,100%{transform:translateY(0)}35%,60%{transform:translateY(-46px)}}',
  '@keyframes save-the-date-hearts{0%{opacity:0;transform:translateY(16px)}30%{opacity:1}100%{opacity:0;transform:translateY(-48px)}}',
].join('');

/** A blossom of five round petals round a centre, `r` its petal size. */
function Blossom({
  x,
  y,
  r,
  petal,
  middle,
  turn,
}: {
  x: number;
  y: number;
  r: number;
  petal: string;
  middle: string;
  turn: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse
          key={a}
          cx={0}
          cy={n(-r * 0.9)}
          rx={n(r * 0.72)}
          ry={n(r)}
          transform={`rotate(${a})`}
          fill={petal}
          stroke={shade(petal, -0.18)}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      ))}
      <circle r={n(r * 0.55)} fill={middle} />
      <circle
        r={n(r * 0.22)}
        cx={n(-r * 0.12)}
        cy={n(-r * 0.12)}
        fill="#ffffff"
        opacity={0.6}
      />
    </g>
  );
}

/** A slim leaf from (0, 0) up to (0, -length). */
const leaf = (length: number, width: number): string =>
  `M0 0C${n(width * 0.6)} ${n(-length * 0.25)} ${n(width * 0.5)} ${n(-length * 0.75)} 0 ${n(-length)}` +
  `C${n(-width * 0.5)} ${n(-length * 0.75)} ${n(-width * 0.6)} ${n(-length * 0.25)} 0 0Z`;

export function SaveTheDate(props: SceneProps) {
  const {
    seed = 1,
    label = 'An invitation card rising from an envelope sealed with a heart, flowers tucked behind, a calendar page and two rings beside it, on a soft glow among sparkles.',
  } = props;
  const ids = useSceneIds('save-the-date', props.idPrefix);
  const p = paletteFor(props, 'blush');
  const next = random(subSeed(seed, 1));
  const turn = () => n(between(next, -14, 14));
  const lean = () => n(between(next, -3, 3));

  const edge = p.dark ? p.glow : mix(p.glow, p.ink, 0.15);
  const paper = p.dark ? mix(p.pale, p.body[0], 0.1) : p.pale;
  const envelope: [string, string] = [
    mix(p.body[0], p.pale, p.dark ? 0.2 : 0.45),
    mix(p.body[0], p.body[1], 0.35),
  ];
  const rose = p.glow;
  const leafGreen = mix('#7fb98a', p.glow, 0.15);
  const gold: [string, string, string] = [
    shade(p.warm, 0.45),
    p.warm,
    shade(p.warm, -0.3),
  ];
  const lineInk = p.dark ? p.body[2] : mix(p.ink, p.body[0], 0.4);
  const busy = (x: number, y: number) => x > 70 && x < 470 && y > 40 && y < 380;
  // The specks sit on the page, not on a field of the scene's own, so a light
  // palette's take a rose that reads on a light page, never its white.
  const speck = p.dark ? p.pale : mix(p.glow, p.body[1], 0.45);

  const blossoms = [
    { x: 150, y: 196, r: 22, petal: mix(rose, p.pale, 0.45), middle: p.warm },
    { x: 118, y: 168, r: 16, petal: p.pale, middle: mix(p.warm, rose, 0.3) },
    {
      x: 176,
      y: 150,
      r: 14,
      petal: mix(p.body[0], p.pale, 0.3),
      middle: p.warm,
    },
    {
      x: 372,
      y: 194,
      r: 21,
      petal: mix(p.body[0], p.pale, 0.35),
      middle: p.warm,
    },
    { x: 402, y: 164, r: 16, petal: mix(rose, p.pale, 0.35), middle: p.warm },
    { x: 346, y: 150, r: 13, petal: p.pale, middle: mix(p.warm, rose, 0.3) },
  ];
  const leaves = [
    { x: 132, y: 206, a: -64, l: 56 },
    { x: 160, y: 200, a: -18, l: 62 },
    { x: 384, y: 206, a: 60, l: 58 },
    { x: 360, y: 200, a: 20, l: 60 },
  ];
  // The hearts rise from the flowers on either side, clear of the card at
  // the top of its slide.
  const rising = [
    { x: 116, y: 128, s: 20 },
    { x: 398, y: 122, s: 24 },
    { x: 432, y: 158, s: 16 },
  ];

  return (
    <SceneFrame
      {...props}
      name="save-the-date"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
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
          cy={0.38}
          stops={[
            [0, mix(p.body[0], p.pale, 0.7), p.dark ? 0.3 : 0.9],
            [1, mix(p.body[0], p.pale, 0.35), p.dark ? 0.16 : 0.6],
          ]}
        />
        <Linear
          id={ids.id('card')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, paper],
            [1, mix(paper, p.body[0], 0.14)],
          ]}
        />
        <Linear
          id={ids.id('envelope')}
          stops={[
            [0, envelope[0]],
            [1, envelope[1]],
          ]}
        />
        <Linear
          id={ids.id('gold')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, gold[0]],
            [0.5, gold[1]],
            [1, gold[2]],
          ]}
        />
        <Radial
          id={ids.id('seal')}
          cx={0.4}
          cy={0.35}
          stops={[
            [0, shade(rose, 0.25)],
            [1, shade(rose, -0.25)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.6} />
      </defs>

      <ellipse cx={260} cy={214} rx={250} ry={200} fill={ids.url('halo')} />
      <circle cx={260} cy={214} r={164} fill={ids.url('disc')} />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={20}
          box={{ x: 14, y: 14, width: 492, height: 392 }}
          palette={{ ...p, pale: speck }}
          options={{ r: [1.2, 3], avoid: busy, spacing: 34 }}
        />
      </g>
      <ellipse
        cx={260}
        cy={356}
        rx={168}
        ry={12}
        fill={p.ink}
        opacity={p.dark ? 0.35 : 0.12}
      />

      {/* Flowers and leaves tucked behind the envelope's top corners. */}
      {leaves.map((l, i) => (
        <path
          key={i}
          d={leaf(l.l, 22)}
          transform={`translate(${l.x} ${l.y}) rotate(${n(l.a + lean())})`}
          fill={leafGreen}
          stroke={shade(leafGreen, -0.25)}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      ))}
      {blossoms.map((b, i) => (
        <Blossom key={i} {...b} turn={turn()} />
      ))}

      {/* The envelope's back, its open flap showing either side of the card. */}
      <path
        d={`M${ENV.x} ${ENV.y}L${ENV.x + ENV.w / 2} ${ENV.y - 88}L${ENV.x + ENV.w} ${ENV.y}Z`}
        fill={shade(envelope[1], -0.06)}
        {...rim(edge, 1.4, 0.45)}
      />
      <rect
        x={ENV.x}
        y={ENV.y}
        width={ENV.w}
        height={ENV.h}
        rx={6}
        fill={shade(envelope[1], -0.16)}
      />

      {/* The card, standing out of the envelope: the hero. */}
      <g className="save-the-date-card">
        <path
          d={roundRect(CARD.x + 6, CARD.y + 8, CARD.w, CARD.h, 10)}
          fill={p.ink}
          opacity={p.dark ? 0.3 : 0.08}
        />
        <path
          d={roundRect(CARD.x, CARD.y, CARD.w, CARD.h, 10)}
          fill={ids.url('card')}
          {...rim(edge, 2, 0.6)}
        />
        <path
          d={roundRect(CARD.x + 10, CARD.y + 10, CARD.w - 20, CARD.h - 20, 6)}
          fill="none"
          stroke={ids.url('gold')}
          strokeWidth={2}
        />
        <path
          d={heart(28)}
          transform={`translate(260 ${CARD.y + 40})`}
          fill={rose}
        />
        <path
          d={heart(28)}
          transform={`translate(260 ${CARD.y + 40})`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.5}
          strokeWidth={1.5}
        />
        {[
          [120, 74],
          [96, 98],
          [72, 114],
        ].map(([w, y]) => (
          <rect
            key={y}
            x={n(260 - w / 2)}
            y={CARD.y + y}
            width={w}
            height={8}
            rx={4}
            fill={lineInk}
            opacity={0.4}
          />
        ))}
        <path
          d={`M${236} ${CARD.y + 134}Q260 ${CARD.y + 124} ${284} ${CARD.y + 134}`}
          fill="none"
          stroke={ids.url('gold')}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>

      {/* The envelope's front pocket, its flaps meeting under the seal. */}
      <path
        d={roundRect(ENV.x, ENV.y, ENV.w, ENV.h, 6)}
        fill={ids.url('envelope')}
        {...rim(edge, 2, 0.6)}
      />
      <path
        d={`M${ENV.x + 2} ${ENV.y + 4}L${ENV.x + ENV.w / 2} ${ENV.y + 70}L${ENV.x + ENV.w - 2} ${ENV.y + 4}`}
        fill="none"
        stroke={p.pale}
        strokeOpacity={p.dark ? 0.35 : 0.8}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path
        d={`M${ENV.x + 4} ${ENV.y + ENV.h - 4}L${ENV.x + ENV.w / 2 - 20} ${ENV.y + 62}M${ENV.x + ENV.w - 4} ${ENV.y + ENV.h - 4}L${ENV.x + ENV.w / 2 + 20} ${ENV.y + 62}`}
        stroke={shade(envelope[1], -0.2)}
        strokeOpacity={0.45}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <g transform={`translate(260 ${ENV.y + 70})`}>
        <circle
          r={22}
          fill={ids.url('seal')}
          {...rim(shade(rose, -0.35), 1.5, 0.6)}
        />
        <circle
          r={16}
          fill="none"
          stroke={shade(rose, 0.4)}
          strokeOpacity={0.6}
          strokeWidth={1.2}
        />
        <path d={heart(18)} fill={shade(rose, 0.55)} />
      </g>

      {/* A calendar page, its day ringed. */}
      <g transform={`translate(88 300) rotate(${n(-10 + lean())})`}>
        <path
          d={roundRect(-46, -50, 92, 104, 8)}
          fill={p.ink}
          opacity={p.dark ? 0.3 : 0.08}
          transform="translate(4 6)"
        />
        <path
          d={roundRect(-46, -50, 92, 104, 8)}
          fill={paper}
          {...rim(edge, 1.6, 0.55)}
        />
        <path d={`${roundRect(-46, -50, 92, 24, 8)}`} fill={rose} />
        <circle
          cx={-22}
          cy={-50}
          r={4}
          fill={p.pale}
          stroke={shade(rose, -0.3)}
          strokeWidth={1.5}
        />
        <circle
          cx={22}
          cy={-50}
          r={4}
          fill={p.pale}
          stroke={shade(rose, -0.3)}
          strokeWidth={1.5}
        />
        {[0, 1, 2, 3].map(row =>
          [0, 1, 2, 3, 4, 5].map(col => (
            <rect
              key={`${row}-${col}`}
              x={-36 + col * 13}
              y={-16 + row * 16}
              width={8}
              height={6}
              rx={2}
              fill={lineInk}
              opacity={0.3}
            />
          ))
        )}
        <circle
          cx={7}
          cy={19}
          r={9}
          fill="none"
          stroke={rose}
          strokeWidth={2.4}
        />
      </g>

      {/* A pair of rings, one with a stone. */}
      <g transform={`translate(420 314) rotate(${lean()})`}>
        <ellipse
          cx={4}
          cy={30}
          rx={44}
          ry={6}
          fill={p.ink}
          opacity={p.dark ? 0.3 : 0.1}
        />
        <ellipse
          cx={-12}
          cy={2}
          rx={24}
          ry={21}
          fill="none"
          stroke={ids.url('gold')}
          strokeWidth={7}
        />
        <path
          d="M-32 -8Q-30 -18 -20 -20"
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.75}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <ellipse
          cx={17}
          cy={9}
          rx={22}
          ry={19}
          fill="none"
          stroke={ids.url('gold')}
          strokeWidth={6}
        />
        <path
          d="M-1 0Q1 -9 10 -10"
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.7}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        {/* The stone, in its setting on the first ring. */}
        <path d="M-19 -17L-5 -17L-9 -12H-15Z" fill={gold[2]} />
        <g filter={ids.url('glow')}>
          <path
            d="M-12 -38L-1 -28L-12 -17L-23 -28Z"
            fill={mix('#bfe2ff', p.glow, 0.12)}
            stroke={p.pale}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M-12 -38L-12 -17M-23 -28H-1"
          stroke={p.pale}
          strokeOpacity={0.6}
          strokeWidth={1}
        />
        <Sparkle
          x={-2}
          y={-40}
          size={6}
          color={speck}
          className="bxs-twinkle"
          delay={0.9}
        />
      </g>

      <g filter={ids.url('glow')}>
        <Sparkle
          x={370}
          y={92}
          size={12}
          color={p.warm}
          className="bxs-twinkle"
          delay={0.3}
        />
        <Sparkle
          x={140}
          y={104}
          size={9}
          color={p.dark ? p.pale : rose}
          className="bxs-twinkle"
          delay={1.4}
        />
        <Sparkle
          x={462}
          y={250}
          size={7}
          color={speck}
          className="bxs-twinkle"
          delay={2.2}
        />
      </g>
      <g className="save-the-date-hearts" opacity={0}>
        {rising.map((h, i) => (
          <path
            key={i}
            d={heart(h.s)}
            transform={`translate(${h.x} ${h.y})`}
            fill={i === 2 ? mix(rose, p.pale, 0.3) : rose}
          />
        ))}
      </g>
    </SceneFrame>
  );
}
