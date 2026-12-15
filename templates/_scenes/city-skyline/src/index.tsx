/**
 * City skyline: a city at night by the water, in three layers of towers
 * with lit windows, a moon, stars, and the city's reflection below. The
 * seed lays out the towers and lights the windows. The upper left of the sky
 * stays calm, for a headline.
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
  pick,
  random,
  rim,
  subSeed,
  paletteFor,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const WATER = 548;
const MOON = { x: 930, y: 140, r: 46 };

const MOTION = [
  '.bxs-city-skyline .city-skyline-shimmer{animation:city-skyline-shimmer 5s ease-in-out infinite}',
  '@keyframes city-skyline-shimmer{0%,100%{opacity:.55}50%{opacity:.25}}',
].join('');

type Roof = 'flat' | 'step' | 'spire' | 'dome' | 'mast';

interface Tower {
  x: number;
  width: number;
  top: number;
  roof: Roof;
}

/** A layer of towers across `from` to `to`, each `width` and `height` from the ranges. */
function towers(
  seed: number,
  from: number,
  to: number,
  width: [number, number],
  height: [number, number]
): Tower[] {
  const next = random(seed);
  const out: Tower[] = [];
  let x = from;
  while (x < to) {
    const w = n(between(next, width[0], width[1]));
    const h = between(next, height[0], height[1]);
    const roof = pick(next, [
      'flat',
      'flat',
      'step',
      'spire',
      'dome',
      'mast',
    ] as const);
    out.push({ x: n(x), width: w, top: n(WATER - h), roof });
    x += w + between(next, -6, 10);
  }
  return out;
}

/** A tower's outline, its roof included, as one path. */
function outline({ x, width, top, roof }: Tower): string {
  const right = n(x + width);
  const mid = n(x + width / 2);
  const r = 4;
  const body =
    `M${x} ${WATER}V${n(top + r)}Q${x} ${top} ${n(x + r)} ${top}` +
    `H${n(right - r)}Q${right} ${top} ${right} ${n(top + r)}V${WATER}Z`;
  switch (roof) {
    case 'step': {
      const inset = n(width * 0.2);
      return `${body}M${n(x + inset)} ${top}V${n(top - 22)}H${n(right - inset)}V${top}Z`;
    }
    case 'spire':
      return `${body}M${n(x + width * 0.3)} ${top}L${mid} ${n(top - width * 0.9)}L${n(right - width * 0.3)} ${top}Z`;
    case 'dome':
      return `${body}M${n(x + width * 0.15)} ${top}A${n(width * 0.35)} ${n(width * 0.3)} 0 0 1 ${n(right - width * 0.15)} ${top}Z`;
    case 'mast':
      return `${body}M${n(mid - 1.5)} ${top}V${n(top - 46)}H${n(mid + 1.5)}V${top}Z`;
    default:
      return body;
  }
}

/** The lit windows of `list`, as one path, and a few picked out to twinkle. */
function windows(
  seed: number,
  list: Tower[],
  density: number
): { lit: string; twinkle: [number, number][] } {
  const next = random(seed);
  let lit = '';
  const twinkle: [number, number][] = [];
  for (const t of list) {
    const cols = Math.floor((t.width - 8) / 12);
    const rows = Math.floor((WATER - t.top - 24) / 17);
    const left = t.x + (t.width - cols * 12 + 6) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const roll = next();
        if (roll > density) continue;
        const wx = n(left + c * 12);
        const wy = n(t.top + 14 + r * 17);
        if (roll < density * 0.04 && twinkle.length < 10)
          twinkle.push([wx, wy]);
        else lit += `M${wx} ${wy}h6v9h-6Z`;
      }
    }
  }
  return { lit, twinkle };
}

function Layer({
  list,
  fill,
  edge,
  palette,
  windowColor,
  windowOpacity,
  density,
  seed,
}: {
  list: Tower[];
  fill: string;
  edge: number;
  palette: Palette;
  windowColor: string;
  windowOpacity: number;
  density: number;
  seed: number;
}) {
  const { lit, twinkle } = windows(seed, list, density);
  return (
    <g>
      <path d={list.map(outline).join('')} fill={fill} />
      {edge > 0 ? (
        <path
          d={list
            .map(t => `M${n(t.x + t.width - 1)} ${WATER}V${t.top}`)
            .join('')}
          fill="none"
          {...rim(palette.glow, 1.5, edge)}
        />
      ) : null}
      <path d={lit} fill={windowColor} opacity={windowOpacity} />
      {twinkle.map(([x, y], i) => (
        <rect
          key={`${x}-${y}`}
          className="bxs-twinkle"
          style={{ animationDelay: `${n(i * 0.45)}s` }}
          x={x}
          y={y}
          width={6}
          height={9}
          fill={palette.pale}
          opacity={windowOpacity}
        />
      ))}
      {list
        .filter(t => t.roof === 'mast')
        .map((t, i) => (
          <circle
            key={t.x}
            className="bxs-pulse"
            style={{ animationDelay: `${n(i * 0.8)}s` }}
            cx={n(t.x + t.width / 2)}
            cy={n(t.top - 46)}
            r={3}
            fill="#ff6b6b"
          />
        ))}
    </g>
  );
}

const awayFromMoon = (x: number, y: number) => {
  const dx = x - MOON.x;
  const dy = y - MOON.y;
  return dx * dx + dy * dy < 100 * 100 || y > 380;
};

export function CitySkyline(props: SceneProps) {
  const {
    seed = 1,
    label = 'A city skyline by the water: three layers of towers with lit windows and a light on each mast, a moon and stars over them, and the towers and the moon reflected in the water below.',
  } = props;
  const ids = useSceneIds('city-skyline', props.idPrefix);
  const p = paletteFor(props, 'night');
  const far = towers(subSeed(seed, 1), -20, W + 20, [44, 90], [110, 230]);
  const middle = towers(subSeed(seed, 2), -10, W + 10, [54, 112], [70, 290]);
  const nearLeft = towers(subSeed(seed, 3), -30, 230, [70, 110], [250, 360]);
  const nearRight = towers(
    subSeed(seed, 4),
    980,
    W + 30,
    [70, 110],
    [230, 340]
  );
  const farFill = mix(p.field[2], p.body[1], 0.45);
  const midFill = mix(p.body[2], p.ink, 0.35);
  const nearFill = mix(p.body[2], p.ink, 0.7);
  const layerFill = (part: string, color: string) => (
    <Linear
      id={ids.id(part)}
      stops={[
        [0, mix(color, p.body[0], 0.18)],
        [0.6, color],
        [1, mix(color, p.ink, 0.4)],
      ]}
    />
  );

  // The moon's path across the water: short strokes, narrower the further.
  const glitter: string[] = [];
  for (let k = 0; k < 9; k++) {
    const y = WATER + 10 + k * 13;
    const half = 34 - k * 3;
    glitter.push(`M${n(MOON.x - half)} ${y}H${n(MOON.x + half)}`);
  }

  return (
    <SceneFrame
      {...props}
      name="city-skyline"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('moon-glow')}
          stops={[
            [0, p.pale, 0.35],
            [0.4, p.warm, 0.1],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('moon')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={[
            [0, p.pale],
            [1, mix(p.pale, p.warm, 0.45)],
          ]}
        />
        <Linear
          id={ids.id('water')}
          stops={[
            [0, mix(p.field[2], p.body[2], 0.5)],
            [1, p.ink],
          ]}
        />
        <Linear
          id={ids.id('haze')}
          stops={[
            [0, p.glow, 0],
            [1, p.glow, 0.16],
          ]}
        />
        {layerFill('far', farFill)}
        {layerFill('middle', midFill)}
        {layerFill('near', nearFill)}
        <Glow id={ids.id('glow')} blur={4} />
      </defs>

      <Stars
        seed={subSeed(seed, 5)}
        count={120}
        box={{ x: 0, y: 0, width: W, height: 400 }}
        palette={p}
        options={{ r: [0.5, 1.8], avoid: awayFromMoon, spacing: 14 }}
      />
      <circle cx={MOON.x} cy={MOON.y} r={170} fill={ids.url('moon-glow')} />
      <g filter={ids.url('glow')}>
        <circle
          cx={MOON.x}
          cy={MOON.y}
          r={MOON.r}
          fill={ids.url('moon')}
          {...rim(p.pale, 2, 0.5)}
        />
      </g>
      <g fill={p.ink} opacity={0.08}>
        <circle cx={MOON.x - 14} cy={MOON.y - 10} r={9} />
        <circle cx={MOON.x + 16} cy={MOON.y + 12} r={12} />
        <circle cx={MOON.x + 4} cy={MOON.y - 24} r={5} />
      </g>

      <rect y={WATER - 160} width={W} height={160} fill={ids.url('haze')} />
      <Layer
        list={far}
        fill={ids.url('far')}
        edge={0}
        palette={p}
        windowColor={p.pale}
        windowOpacity={0.3}
        density={0.18}
        seed={subSeed(seed, 6)}
      />
      <g id={ids.id('front')}>
        <Layer
          list={middle}
          fill={ids.url('middle')}
          edge={0.35}
          palette={p}
          windowColor={p.warm}
          windowOpacity={0.85}
          density={0.3}
          seed={subSeed(seed, 7)}
        />
        <Layer
          list={[...nearLeft, ...nearRight]}
          fill={ids.url('near')}
          edge={0.5}
          palette={p}
          windowColor={mix(p.warm, p.pale, 0.4)}
          windowOpacity={0.9}
          density={0.22}
          seed={subSeed(seed, 8)}
        />
      </g>

      <rect y={WATER} width={W} height={H - WATER} fill={ids.url('water')} />
      <use
        href={`#${ids.id('front')}`}
        transform={`translate(0 ${WATER * 2}) scale(1 -1)`}
        opacity={0.22}
      />
      <line
        x1={0}
        y1={WATER}
        x2={W}
        y2={WATER}
        stroke={p.glow}
        strokeOpacity={0.45}
        strokeWidth={1.5}
      />
      <path
        className="city-skyline-shimmer"
        d={glitter.join('')}
        stroke={mix(p.pale, p.warm, 0.3)}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.55}
      />
      <g stroke={p.pale} strokeOpacity={0.07} strokeWidth={2}>
        {[0, 1, 2, 3, 4, 5].map(k => (
          <line
            key={k}
            x1={n(60 + k * 170)}
            y1={WATER + 24 + k * 18}
            x2={n(200 + k * 170)}
            y2={WATER + 24 + k * 18}
          />
        ))}
      </g>
    </SceneFrame>
  );
}
