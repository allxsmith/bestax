/**
 * Key shield: the auth kit's mascot, a friendly shield holding a gold key.
 * It bobs, its sparkles twinkle, and its trick, in a SceneButton, spins the
 * key in a burst of light.
 */
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  polar,
  mix,
  n,
  random,
  rim,
  shade,
  subSeed,
  paletteFor,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 480;
const H = 480;

const SHIELD =
  'M240 92C292 92 332 100 366 116C374 120 378 128 378 138V214' +
  'C378 300 322 364 240 404C158 364 102 300 102 214V138' +
  'C102 128 106 120 114 116C148 100 188 92 240 92Z';

const BEVEL =
  'M240 114C286 114 320 121 350 135C354 137 356 141 356 147V214' +
  'C356 289 308 343 240 380C172 343 124 289 124 214V147' +
  'C124 141 126 137 130 135C160 121 194 114 240 114Z';

const SHEEN =
  'M134 150C168 130 210 122 252 124C212 136 178 156 154 192C144 206 134 198 134 150Z';

const KEY_BOW =
  'M150 284A34 34 0 1 1 150 352A34 34 0 1 1 150 284Z' +
  'M150 304A14 14 0 1 0 150 332A14 14 0 1 0 150 304Z';

const KEY_BLADE =
  'M184 309H354Q360 309 360 315V352H348V340H336V356H322V327H184Z';

/**
 * The trick, played while the SceneButton round the shield carries
 * `data-trick`: the shield hops and shuts its eyes in a grin, the key spins a
 * full turn, a ring of sparkles bursts out and the glow flares. Each part
 * starts hidden or at rest in its attributes, so the still frame leaves the
 * trick out.
 */
const MOTION = [
  '.bxs-key-shield .key-shield-key,.bxs-key-shield .key-shield-burst',
  '{transform-box:fill-box;transform-origin:center}',
  '[data-trick] .bxs-key-shield .key-shield-hop{animation:key-shield-hop 1.4s ease-in-out}',
  '[data-trick] .bxs-key-shield .key-shield-key',
  '{animation:key-shield-spin 1.4s cubic-bezier(.45,0,.25,1)}',
  '[data-trick] .bxs-key-shield .key-shield-burst{animation:key-shield-burst 1.4s ease-out}',
  '[data-trick] .bxs-key-shield .key-shield-flash,[data-trick] .bxs-key-shield .key-shield-grin',
  '{animation:key-shield-show 1.4s ease-in-out}',
  '[data-trick] .bxs-key-shield .key-shield-eyes{animation:key-shield-hide 1.4s ease-in-out}',
  '@keyframes key-shield-hop{0%,55%,80%,100%{transform:translateY(0)}',
  '30%{transform:translateY(-28px)}68%{transform:translateY(-10px)}}',
  '@keyframes key-shield-spin{0%{transform:rotate(0) scale(1)}',
  '50%{transform:rotate(200deg) scale(1.2)}85%,100%{transform:rotate(360deg) scale(1)}}',
  '@keyframes key-shield-burst{0%{opacity:0;transform:scale(.3)}25%{opacity:1}',
  '100%{opacity:0;transform:scale(1.2)}}',
  '@keyframes key-shield-show{0%,100%{opacity:0}10%,80%{opacity:1}}',
  '@keyframes key-shield-hide{0%,100%{opacity:1}10%,80%{opacity:0}}',
].join('');

/** The ring of sparkles the trick throws out from the shield. */
const BURST = Array.from({ length: 10 }, (_, i) =>
  polar(240, 250, 176, i * 36 - 90)
);

/** Where the sparkles round the shield may not land: on the shield itself. */
const onShield = (x: number, y: number) => {
  const dx = (x - 240) / 168;
  const dy = (y - 250) / 196;
  return dx * dx + dy * dy < 1;
};

export function KeyShield(props: SceneProps) {
  const {
    seed = 1,
    label = 'A friendly shield with a smiling face holding a key in both hands, ringed by sparkles on a soft glow.',
  } = props;
  const ids = useSceneIds('key-shield', props.idPrefix);
  const p = paletteFor(props, 'night');
  const tilt = n(between(random(subSeed(seed, 1)), -6, 6));
  const cheek = mix(p.warm, '#ff6f91', 0.55);
  const keyEdge = shade(p.warm, -0.5);

  return (
    <SceneFrame
      {...props}
      name="key-shield"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, 0.34],
            [0.55, p.glow, 0.1],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('body')}
          stops={[
            [0, p.body[0]],
            [0.55, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('key')}
          stops={[
            [0, shade(p.warm, 0.45)],
            [0.5, p.warm],
            [1, shade(p.warm, -0.25)],
          ]}
        />
        <Radial
          id={ids.id('flash')}
          stops={[
            [0, p.glow, 0.7],
            [0.5, p.glow, 0.25],
            [1, p.glow, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.6} />
        <clipPath id={ids.id('inside')}>
          <path d={BEVEL} />
        </clipPath>
      </defs>

      <circle cx={240} cy={238} r={214} fill={ids.url('halo')} />
      <circle
        className="key-shield-flash"
        cx={240}
        cy={238}
        r={230}
        fill={ids.url('flash')}
        opacity={0}
      />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={26}
          box={{ x: 24, y: 24, width: 432, height: 420 }}
          palette={p}
          options={{ r: [1.2, 3.4], avoid: onShield, spacing: 30 }}
        />
      </g>
      <ellipse cx={240} cy={446} rx={104} ry={11} fill={p.ink} opacity={0.22} />

      <g className="key-shield-hop">
        <g className="bxs-bob">
          <path d={SHIELD} fill={ids.url('body')} {...rim(p.glow, 3)} />
          <path
            d={BEVEL}
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.2}
            strokeWidth={2}
          />
          <g clipPath={ids.url('inside')}>
            <Stars
              seed={subSeed(seed, 3)}
              count={14}
              box={{ x: 140, y: 126, width: 200, height: 56 }}
              palette={p}
              options={{ r: [0.8, 1.9], spacing: 14 }}
            />
          </g>
          <path d={SHEEN} fill={p.pale} opacity={0.16} />

          <g className="key-shield-eyes">
            <ellipse cx={198} cy={208} rx={16} ry={18} fill={p.pale} />
            <ellipse cx={282} cy={208} rx={16} ry={18} fill={p.pale} />
            <circle cx={201} cy={212} r={8.5} fill={p.ink} />
            <circle cx={285} cy={212} r={8.5} fill={p.ink} />
            <circle cx={197} cy={207} r={3} fill={p.pale} />
            <circle cx={281} cy={207} r={3} fill={p.pale} />
          </g>
          <path
            className="key-shield-grin"
            d="M184 214Q198 194 212 214M268 214Q282 194 296 214"
            fill="none"
            stroke={p.pale}
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0}
          />
          <ellipse
            cx={172}
            cy={240}
            rx={14}
            ry={8}
            fill={cheek}
            opacity={0.5}
          />
          <ellipse
            cx={308}
            cy={240}
            rx={14}
            ry={8}
            fill={cheek}
            opacity={0.5}
          />
          <path
            d="M214 244Q240 270 266 244"
            fill="none"
            stroke={p.ink}
            strokeWidth={5}
            strokeLinecap="round"
          />

          <g transform={`rotate(${tilt} 240 318)`}>
            <path
              d="M112 244C92 292 150 334 202 322M368 244C388 292 330 334 278 322"
              fill="none"
              stroke={p.glow}
              strokeOpacity={0.65}
              strokeWidth={24}
              strokeLinecap="round"
            />
            <path
              d="M112 244C92 292 150 334 202 322M368 244C388 292 330 334 278 322"
              fill="none"
              stroke={p.body[0]}
              strokeWidth={18}
              strokeLinecap="round"
            />
            <g className="key-shield-key">
              <path
                d={KEY_BOW}
                fillRule="evenodd"
                fill={ids.url('key')}
                stroke={keyEdge}
                strokeOpacity={0.6}
                strokeWidth={2}
              />
              <path
                d={KEY_BLADE}
                fill={ids.url('key')}
                stroke={keyEdge}
                strokeOpacity={0.6}
                strokeWidth={2}
                strokeLinejoin="round"
              />
              <rect
                x={186}
                y={303}
                width={10}
                height={30}
                rx={4}
                fill={shade(p.warm, 0.2)}
                stroke={keyEdge}
                strokeOpacity={0.6}
                strokeWidth={2}
              />
            </g>
            <circle
              cx={212}
              cy={320}
              r={15}
              fill={p.body[0]}
              {...rim(p.glow, 2.5)}
            />
            <circle
              cx={296}
              cy={320}
              r={15}
              fill={p.body[0]}
              {...rim(p.glow, 2.5)}
            />
            <g filter={ids.url('glow')}>
              <Sparkle
                x={140}
                y={296}
                size={11}
                color={p.pale}
                className="bxs-twinkle"
                delay={0.6}
              />
            </g>
          </g>
        </g>
      </g>
      <g className="key-shield-burst" filter={ids.url('glow')} opacity={0}>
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
