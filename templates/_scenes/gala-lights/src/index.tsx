/**
 * Gala lights: soft round lights out of focus, the way a camera sees a room
 * of candles and strings of bulbs, at three depths: wide faint disks far
 * back, smaller disks with a brighter edge in the middle, and sharp specks
 * and sparkles close by.
 *
 * It draws no field: the page's own background shows through, so the
 * palette has to suit that background. A template passes a dark palette on
 * its dark pages, where the lights glow, and a light one, such as `sunlit`
 * or `day`, on its light pages, where they are deeper and fainter so words
 * over them stay easy to read, as the kit's day and dusk palettes pair up.
 * The default, `night`, is for a dark page, and barely shows on a white one.
 *
 * The middle half
 * of the frame, where a hero's words and a table run, holds only far soft
 * disks, out of focus, so no sharp light sits on a line of text, and a
 * phone's tall crop, which shows only that band, still has its lights. They
 * drift slowly, and
 * hold still under reduced motion. The seed places every light.
 */
import {
  Glow,
  Radial,
  SceneFrame,
  Sparkle,
  between,
  mix,
  n,
  paletteFor,
  random,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
  type Speck,
} from '../scene-kit';

const W = 1280;
const H = 800;

/**
 * The middle band a hero's words and its table run down. It holds only far
 * soft disks, at reduced strength: no rimmed disk, speck or sparkle reaches
 * into it, so none ever sits on a line of text. They are what a phone's tall
 * crop shows, so the band keeps enough of them to read as lights.
 */
const MIDDLE: readonly [number, number] = [W * 0.25, W * 0.75];
const inMiddle = (x: number) => x > MIDDLE[0] && x < MIDDLE[1];
/**
 * How far each motion carries a light, which its margin from the band adds,
 * so nothing reaches into the band while it moves: the kit's `bxs-drift`
 * slides a disk 24px, `bxs-pulse` swells it to 1.08 times its size, the far
 * disks' own float slides them 20px, and the glow round the specks and
 * sparkles reaches about three times its blur past their edge.
 */
const DRIFT = 24;
const PULSE = 1.08;
const FLOAT = 20;
const BLUR = 2.2;
const HALO = 3 * BLUR;

/** Whether a light reaching `reach` either side of `x` stays clear of the band. */
const clear = (x: number, reach: number) =>
  x + reach < MIDDLE[0] || x - reach > MIDDLE[1];

/** A slow float of its own for the far lights, slower than the kit's drift. */
const MOTION = [
  '.bxs-gala-lights .gala-lights-float{animation:gala-lights-float 24s ease-in-out infinite}',
  '@keyframes gala-lights-float{0%,100%{transform:translate(0,0)}50%{transform:translate(-20px,-16px)}}',
].join('');

/** How each depth is drawn: its gradient, how strong, and how it moves. */
type Depth = 'far' | 'mid' | 'near';

/** A light: a speck from the kit's scatter, marked faint in the middle band. */
type Light = Speck & { faint?: boolean };

export function GalaLights(props: SceneProps) {
  const {
    seed = 1,
    label = 'Soft round lights drifting at different depths, with small sparkles among them.',
  } = props;
  const ids = useSceneIds('gala-lights', props.idPrefix);
  const p = paletteFor(props, 'night');

  // On a dark palette the lights are the warm accent and its paler mix; on a
  // light one they are deepened, so they read as warm light on a pale page.
  const tones = p.dark
    ? [p.warm, mix(p.warm, p.pale, 0.25), shade(p.warm, 0.12)]
    : [shade(p.warm, -0.22), shade(p.warm, -0.1), shade(p.warm, -0.32)];
  const strength: Record<Depth, [number, number]> = p.dark
    ? { far: [0.18, 0.34], mid: [0.3, 0.5], near: [0.75, 1] }
    : { far: [0.1, 0.18], mid: [0.13, 0.24], near: [0.45, 0.7] };

  const far: Light[] = [
    // A side disk's soft edge may reach into the band, never its core.
    ...scatter(
      subSeed(seed, 1),
      10,
      { x: -60, y: -60, width: W + 120, height: H + 120 },
      {
        r: [90, 170],
        avoid: inMiddle,
        spacing: 180,
      }
    ).filter(s => clear(s.x, s.r * 0.55 + FLOAT)),
    ...scatter(
      subSeed(seed, 2),
      6,
      { x: MIDDLE[0], y: -40, width: MIDDLE[1] - MIDDLE[0], height: H + 80 },
      {
        r: [90, 150],
        spacing: 200,
      }
    ).map(s => ({ ...s, faint: true })),
  ];
  const mid: Light[] = scatter(
    subSeed(seed, 3),
    16,
    { x: 0, y: 0, width: W, height: H },
    {
      r: [26, 58],
      avoid: inMiddle,
      spacing: 84,
    }
  ).filter(s => clear(s.x, s.r * PULSE + DRIFT));
  const near: Light[] = scatter(
    subSeed(seed, 5),
    34,
    { x: 0, y: 0, width: W, height: H },
    {
      r: [1.6, 4.2],
      avoid: inMiddle,
      spacing: 32,
    }
  ).filter(s => clear(s.x, s.r + HALO));
  const sparkles = scatter(
    subSeed(seed, 7),
    8,
    { x: 24, y: 30, width: W - 48, height: H - 60 },
    {
      r: [9, 16],
      avoid: inMiddle,
      spacing: 140,
    }
  ).filter(s => clear(s.x, s.r + HALO));

  const next = random(subSeed(seed, 8));
  const tone = (s: Light) => tones[Math.floor(s.tint * 10) % tones.length];
  // A far disk in the middle band is drawn at most of the strength of its depth.
  const opacity = (s: Light, depth: Depth) =>
    n(
      between(() => s.tint, strength[depth][0], strength[depth][1]) *
        (s.faint ? 0.7 : 1)
    );

  return (
    <SceneFrame
      {...props}
      name="gala-lights"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        {tones.map((c, i) => (
          <g key={i}>
            <Radial
              id={ids.id(`far-${i}`)}
              stops={[
                [0, c, 1],
                [0.55, c, 0.8],
                [1, c, 0],
              ]}
            />
            <Radial
              id={ids.id(`mid-${i}`)}
              stops={[
                [0, c, 0.75],
                [0.85, c, 1],
                [1, c, 0],
              ]}
            />
          </g>
        ))}
        <Glow id={ids.id('glow')} blur={BLUR} strength={1.6} />
      </defs>

      {/*
        Each light's strength sits on a group round it, and its motion on the
        light itself: the kit's pulse and twinkle animate opacity, which would
        override an opacity on the same element while they play.
      */}
      <g>
        {far.map((s, i) => (
          <g key={i} opacity={opacity(s, 'far')}>
            <circle
              className="gala-lights-float"
              style={{ animationDelay: `-${n(s.delay * 5)}s` }}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={ids.url(`far-${tones.indexOf(tone(s))}`)}
            />
          </g>
        ))}
      </g>
      <g>
        {mid.map((s, i) => (
          <g key={i} opacity={opacity(s, 'mid')}>
            <circle
              className={i % 3 === 0 ? 'bxs-pulse' : 'bxs-drift'}
              style={{ animationDelay: `-${n(s.delay * 3)}s` }}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={ids.url(`mid-${tones.indexOf(tone(s))}`)}
            />
          </g>
        ))}
      </g>
      <g filter={ids.url('glow')}>
        {near.map((s, i) => (
          <g key={i} opacity={opacity(s, 'near')}>
            <circle
              className={i % 3 === 0 ? 'bxs-twinkle' : undefined}
              style={
                i % 3 === 0 ? { animationDelay: `${s.delay}s` } : undefined
              }
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={p.dark ? mix(tone(s), p.pale, 0.3) : tone(s)}
            />
          </g>
        ))}
        {sparkles.map((s, i) => (
          <Sparkle
            key={i}
            x={s.x}
            y={s.y}
            size={s.r}
            color={i % 3 === 2 && p.dark ? p.pale : tones[i % 2]}
            className="bxs-twinkle"
            delay={n(between(next, 0, 3))}
          />
        ))}
      </g>
    </SceneFrame>
  );
}
