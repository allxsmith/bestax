/**
 * Shine card: a payment card that catches the light, for the fintech
 * templates. The card is invented, with a mark of its own and no card
 * network's. A band of light sweeps across it now and then, and its trick,
 * in a SceneButton, makes it shine.
 */
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  n,
  polar,
  random,
  rim,
  roundRect,
  shade,
  sin,
  smooth,
  subSeed,
  paletteFor,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 560;
const H = 400;
const CARD_W = 340;
const CARD_H = 214;
const CARD = roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 20);

/**
 * The slow sheen, and the trick, played while the SceneButton round the card
 * carries `data-trick`: the card hops and rocks, a bright band of light
 * crosses its face as it flares, and a ring of sparkles bursts out. Each part
 * of the trick starts hidden in its attributes, so the still frame leaves it
 * out.
 */
const MOTION = [
  '.bxs-shine-card .shine-card-sheen{animation:shine-card-sweep 7s ease-in-out infinite}',
  '.bxs-shine-card .shine-card-card,.bxs-shine-card .shine-card-burst',
  '{transform-box:fill-box;transform-origin:center}',
  '[data-trick] .bxs-shine-card .shine-card-card{animation:shine-card-hop 1.4s ease-in-out}',
  '[data-trick] .bxs-shine-card .shine-card-flash{animation:shine-card-flash 1.4s ease-in-out}',
  '[data-trick] .bxs-shine-card .shine-card-glare{animation:shine-card-glare 1.4s ease-in-out}',
  '[data-trick] .bxs-shine-card .shine-card-burst{animation:shine-card-burst 1.4s ease-out}',
  '@keyframes shine-card-sweep{0%{transform:translateX(-320px)}55%,100%{transform:translateX(360px)}}',
  '@keyframes shine-card-hop{0%,100%{transform:translateY(0) rotate(0)}',
  '25%{transform:translateY(-26px) rotate(-5deg)}50%{transform:translateY(0) rotate(3deg)}',
  '70%{transform:translateY(-6px) rotate(-1deg)}}',
  '@keyframes shine-card-flash{0%{opacity:0;transform:translateX(-300px)}15%,75%{opacity:1}',
  '90%,100%{opacity:0;transform:translateX(340px)}}',
  '@keyframes shine-card-glare{0%,100%{opacity:0}35%{opacity:.3}}',
  '@keyframes shine-card-burst{0%{opacity:0;transform:scale(.3)}25%{opacity:1}',
  '100%{opacity:0;transform:scale(1.15)}}',
].join('');

/** The ring of sparkles the trick throws out round the card. */
const BURST = Array.from({ length: 12 }, (_, i): Point => {
  const [x, y] = polar(0, 0, 1, i * 30 - 75);
  return [n(280 + x * 236), n(196 + y * 164)];
});

/** A band of color across the card, its top edge a gentle wave. */
function wave(seed: number, base: number, amp: number): string {
  const next = random(seed);
  const phase = next() * 6.28;
  const freq = between(next, 0.008, 0.016);
  const points: Point[] = [];
  for (let x = -200; x <= 200; x += 40) {
    points.push([x, base + amp * sin(phase + x * freq)]);
  }
  return `${smooth(points)}L200 140L-200 140Z`;
}

/** Where the sparkles round the card may not land: on the card. */
const onCard = (x: number, y: number) => x > 96 && x < 464 && y > 70 && y < 322;

export function ShineCard(props: SceneProps) {
  const {
    seed = 1,
    label = 'An invented payment card with a chip, a sparkle mark of its own and a band of light across its face, tilted over a soft glow among sparkles.',
  } = props;
  const ids = useSceneIds('shine-card', props.idPrefix);
  const p = paletteFor(props, 'night');
  const tilt = n(between(random(subSeed(seed, 1)), -11, -4));
  const edge = shade(p.warm, -0.5);

  return (
    <SceneFrame
      {...props}
      name="shine-card"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, 0.3],
            [0.6, p.glow, 0.08],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('face')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, p.body[0]],
            [0.5, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('chip')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, shade(p.warm, 0.5)],
            [0.5, p.warm],
            [1, shade(p.warm, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('sheen')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.pale, 0],
            [0.5, p.pale, 0.5],
            [1, p.pale, 0],
          ]}
        />
        <Linear
          id={ids.id('flash')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.pale, 0],
            [0.5, p.pale, 0.9],
            [1, p.pale, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.4} />
        <clipPath id={ids.id('card')}>
          <path d={CARD} />
        </clipPath>
      </defs>

      <ellipse cx={280} cy={200} rx={270} ry={190} fill={ids.url('halo')} />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={22}
          box={{ x: 20, y: 20, width: 520, height: 360 }}
          palette={p}
          options={{ r: [1.2, 3.2], avoid: onCard, spacing: 32 }}
        />
      </g>
      <ellipse cx={280} cy={356} rx={150} ry={12} fill={p.ink} opacity={0.22} />

      <g transform={`translate(280 196) rotate(${tilt})`}>
        <g className="shine-card-card">
          <path
            d={CARD}
            transform="translate(14 16) rotate(5)"
            fill={shade(p.body[2], -0.25)}
            fillOpacity={0.75}
            {...rim(p.glow, 2, 0.3)}
          />
          <path d={CARD} fill={ids.url('face')} />
          <g clipPath={ids.url('card')}>
            <path
              d={wave(subSeed(seed, 3), 30, 18)}
              fill={p.glow}
              opacity={0.16}
            />
            <path
              d={wave(subSeed(seed, 4), 62, 12)}
              fill={p.pale}
              opacity={0.08}
            />
            <Stars
              seed={subSeed(seed, 5)}
              count={18}
              box={{ x: -160, y: -100, width: 320, height: 110 }}
              palette={p}
              twinkle={false}
              options={{ r: [0.6, 1.4], spacing: 16 }}
            />
            <g className="shine-card-sheen">
              <rect
                x={-90}
                y={-200}
                width={70}
                height={400}
                transform="rotate(24)"
                fill={ids.url('sheen')}
              />
            </g>
            <g className="shine-card-flash" opacity={0}>
              <rect
                x={-60}
                y={-220}
                width={120}
                height={440}
                transform="rotate(24)"
                fill={ids.url('flash')}
              />
            </g>
            <path
              className="shine-card-glare"
              d={CARD}
              fill={p.pale}
              opacity={0}
            />
          </g>
          <path d={CARD} fill="none" {...rim(p.glow, 2.5)} />

          <rect
            x={-132}
            y={-40}
            width={50}
            height={38}
            rx={8}
            fill={ids.url('chip')}
            stroke={edge}
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
          <path
            d="M-132 -21H-114M-100 -21H-82M-107 -40V-2M-114 -30V-12H-100V-30Z"
            fill="none"
            stroke={edge}
            strokeOpacity={0.55}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <path
            d="M-66 -31Q-60 -21 -66 -11M-58 -36Q-49 -21 -58 -6M-50 -41Q-38 -21 -50 -1"
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.75}
            strokeWidth={2.5}
            strokeLinecap="round"
          />

          <circle
            cx={126}
            cy={-70}
            r={18}
            fill="none"
            stroke={p.warm}
            strokeWidth={2.5}
          />
          <Sparkle x={126} y={-70} size={12} color={p.warm} />

          <g fill={p.pale} opacity={0.8}>
            {[0, 1, 2, 3].map(group =>
              [0, 1, 2, 3].map(dot => (
                <circle
                  key={`${group}-${dot}`}
                  cx={-132 + group * 70 + dot * 12}
                  cy={30}
                  r={3.4}
                />
              ))
            )}
          </g>
          <rect
            x={-132}
            y={60}
            width={118}
            height={9}
            rx={4.5}
            fill={p.pale}
            opacity={0.55}
          />
          <rect
            x={74}
            y={60}
            width={58}
            height={9}
            rx={4.5}
            fill={p.pale}
            opacity={0.55}
          />
        </g>
        <g filter={ids.url('glow')}>
          <Sparkle
            x={158}
            y={-96}
            size={14}
            color={p.pale}
            className="bxs-twinkle"
            delay={0.4}
          />
        </g>
      </g>
      <g className="shine-card-burst" filter={ids.url('glow')} opacity={0}>
        {BURST.map(([x, y], i) => (
          <Sparkle
            key={i}
            x={x}
            y={y}
            size={10 + (i % 3) * 4}
            color={i % 2 ? p.warm : p.glow}
          />
        ))}
      </g>
    </SceneFrame>
  );
}
