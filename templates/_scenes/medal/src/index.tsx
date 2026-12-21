/**
 * Medal: a medal hanging from a short ribbon, with a laurel wreath round its
 * face and a star at its center, for an anniversary, an award or a
 * celebration. It is drawn to read as a small logo as well as a large
 * picture: bold shapes, a clear rim and few fine lines, on no field of its
 * own, so it sits on a light page or a dark one. At rest it sways a little
 * on its ribbon; its trick, in a SceneButton, turns the medal edge on and
 * back, then sweeps a glint across its face. The seed places the sparkles
 * round it.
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
  polar,
  pt,
  random,
  rim,
  roundRect,
  shade,
  smooth,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 360;
const H = 360;
/** The medal's center and radii: the disc, its face inside the bevel. */
const CX = 180;
const CY = 230;
const R = 104;
const FACE = 82;
/** The ribbon, from the clasp down to the loop on the disc's top. */
const RIB_BOTTOM = CY - R - 10;
const RIB_TOP = RIB_BOTTOM - 66;
const LOOP = CY - R - 4;
const RIBBON = `M${CX - 50} ${RIB_TOP}H${CX + 50}L${CX + 16} ${RIB_BOTTOM}H${CX - 16}Z`;

/**
 * The sway at rest, from the clasp, and the trick, played while the
 * SceneButton round the medal carries `data-trick`: the medal turns edge on
 * and back to the same face, and only then does a band of light cross that
 * face, so the glint is never mirrored, while sparkles burst round it. Each
 * part of the trick starts hidden in its attributes. Each part turns about a
 * point of the drawing's own, not its bounding box: the disc holds the
 * glint, whose sweep would carry a box's center with it.
 */
const MOTION = [
  `.bxs-medal .medal-sway{transform-box:view-box;transform-origin:${CX}px ${RIB_TOP}px;animation:medal-sway 7s ease-in-out infinite}`,
  `.bxs-medal .medal-disc{transform-box:view-box;transform-origin:${CX}px ${CY}px}`,
  `.bxs-medal .medal-burst{transform-box:view-box;transform-origin:${CX}px ${CY}px}`,
  '[data-trick] .bxs-medal .medal-disc{animation:medal-turn 1.4s ease-in-out}',
  '[data-trick] .bxs-medal .medal-glint{animation:medal-glint 1.4s ease-in-out}',
  '[data-trick] .bxs-medal .medal-burst{animation:medal-burst 1.4s ease-out}',
  '@keyframes medal-sway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}',
  '@keyframes medal-turn{0%{transform:scaleX(1)}20%{transform:scaleX(.04)}40%,100%{transform:scaleX(1)}}',
  '@keyframes medal-glint{0%,42%{opacity:0;transform:translateX(-230px)}55%,82%{opacity:1}',
  '100%{opacity:0;transform:translateX(230px)}}',
  '@keyframes medal-burst{0%,38%{opacity:0;transform:scale(.4)}55%{opacity:1}100%{opacity:0;transform:scale(1.1)}}',
].join('');

/** A five-point star round (cx, cy), its points `outer` out and its waist `inner`. */
function star(cx: number, cy: number, outer: number, inner: number): string {
  const points: Point[] = [];
  for (let i = 0; i < 10; i++) {
    points.push(polar(cx, cy, i % 2 ? inner : outer, i * 36 - 90));
  }
  return `M${points.map(pt).join('L')}Z`;
}

/** A pointed leaf along +x, `long` from tip to tip and `wide` across. */
const leaf = (long: number, wide: number) =>
  `M${n(-long / 2)} 0Q0 ${n(-wide)} ${n(long / 2)} 0Q0 ${n(wide)} ${n(-long / 2)} 0Z`;

/** One branch of the wreath: its stem and leaves, from `from` to `to` degrees. */
function branch(from: number, to: number) {
  const count = 6;
  const radius = 62;
  const up = to > from ? 1 : -1;
  const stem: Point[] = [];
  const leaves: { x: number; y: number; angle: number; size: number }[] = [];
  for (let i = 0; i <= count; i++) {
    const at = from + ((to - from) * i) / count;
    stem.push(polar(CX, CY, radius, at));
    if (i === 0) continue;
    const size = 1 - i * 0.06;
    // Leaves pair along the stem, one leaning out and one in.
    for (const side of [-1, 1]) {
      const [x, y] = polar(CX, CY, radius + side * 9, at - up * 4);
      leaves.push({ x, y, angle: at + up * 90 + side * up * 28, size });
    }
  }
  return { stem: smooth(stem), leaves };
}

const LEFT = branch(112, 236);
const RIGHT = branch(68, -56);
const LEAF = leaf(28, 10);

/**
 * The sparkles the trick throws out, each [degrees, distance, size] from the
 * disc's center. At the end of the burst they stand 1.1 times as far out and
 * as large, all inside the frame, none below the disc, where the frame has
 * no room, and none on the clasp or the ribbon above it.
 */
const BURST: readonly (readonly [number, number, number])[] = [
  [0, 136, 13],
  [30, 136, 9],
  [60, 115, 13],
  [120, 115, 9],
  [150, 136, 13],
  [180, 136, 9],
  [210, 136, 13],
  [240, 136, 9],
  [300, 136, 9],
  [330, 136, 13],
];

/** Where the sparkles round the medal may not land: on it or its ribbon. */
const onMedal = (x: number, y: number) => {
  const dx = x - CX;
  const dy = y - CY;
  return (
    dx * dx + dy * dy < (R + 24) * (R + 24) ||
    (x > CX - 80 && x < CX + 80 && y < RIB_BOTTOM + 20)
  );
};

export function Medal(props: SceneProps) {
  const {
    seed = 1,
    label = 'A medal hanging from a short ribbon, a laurel wreath round its face and a star at its center, among sparkles on a soft glow.',
  } = props;
  const ids = useSceneIds('medal', props.idPrefix);
  // A class that only moves the medal, left off a still one: a moving medal
  // elsewhere on the page writes these rules for every medal on it.
  const moves = (name: string) => (props.still ? undefined : name);
  const p = paletteFor(props, 'night');
  const gold = p.warm;
  const deep = shade(gold, -0.42);
  // A light palette edges the medal in its ink, so the rim reads on a light page.
  const edge = p.dark ? p.glow : mix(p.ink, gold, 0.35);
  // The specks round the medal sit on the page, not on a field of the scene's
  // own, so the stars and the gold sparkles take the gold, which reads on a
  // light page and a dark one, never the palette's pale. The rim and the glow
  // sparkles take the palette's glow, which a dark palette keeps bright, so a
  // light page passes a light palette, whose glow is deep enough to read
  // there and which edges the rim in its ink.
  const speck = p.dark ? gold : shade(gold, -0.15);
  const next = random(subSeed(seed, 1));
  const sparkles = [
    [58, 112, 14, speck],
    [304, 84, 11, p.glow],
    [312, 292, 13, gold],
    [46, 300, 10, p.glow],
  ].map(([x, y, size, color]) => ({
    x: n((x as number) + between(next, -14, 14)),
    y: n((y as number) + between(next, -14, 14)),
    size: n((size as number) * between(next, 0.85, 1.15)),
    color: color as string,
  }));

  return (
    <SceneFrame
      {...props}
      name="medal"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, gold, p.dark ? 0.34 : 0.26],
            [0.55, gold, 0.1],
            [1, gold, 0],
          ]}
        />
        <Linear
          id={ids.id('rim')}
          from={[0.15, 0]}
          to={[0.85, 1]}
          stops={[
            [0, shade(gold, 0.55)],
            [0.45, gold],
            [1, shade(gold, -0.38)],
          ]}
        />
        <Radial
          id={ids.id('face')}
          cx={0.38}
          cy={0.32}
          r={0.75}
          stops={[
            [0, shade(gold, 0.35)],
            [0.6, gold],
            [1, shade(gold, -0.22)],
          ]}
        />
        <Linear
          id={ids.id('star')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={[
            [0, shade(gold, 0.7)],
            [0.55, shade(gold, 0.2)],
            [1, shade(gold, -0.15)],
          ]}
        />
        <Linear
          id={ids.id('ribbon-left')}
          stops={[
            [0, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('ribbon-right')}
          stops={[
            [0, p.body[0]],
            [1, p.body[1]],
          ]}
        />
        <Linear
          id={ids.id('glint')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.pale, 0],
            [0.5, p.pale, 0.85],
            [1, p.pale, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.6} />
        <clipPath id={ids.id('disc')}>
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>
      </defs>

      {/* The halo ends inside the frame, so its edge is never cut flat. */}
      <ellipse cx={CX} cy={CY - 16} rx={176} ry={144} fill={ids.url('halo')} />
      <g filter={ids.url('glow')}>
        {/* A still medal draws no motion class at all, the kit's twinkle
            or its own (see `moves`), since another scene on the page that
            moves writes its motion rules for the whole page. */}
        <Stars
          seed={subSeed(seed, 2)}
          count={7}
          twinkle={!props.still}
          box={{ x: 20, y: 20, width: 320, height: 320 }}
          palette={{ ...p, pale: speck }}
          options={{
            r: [1.6, 3.2],
            // Clear of the medal, and of each sparkle placed round it.
            avoid: (x, y) =>
              onMedal(x, y) ||
              sparkles.some(
                s =>
                  (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y) <
                  (s.size + 16) * (s.size + 16)
              ),
            spacing: 40,
          }}
        />
        {sparkles.map((s, i) => (
          <Sparkle
            key={i}
            x={s.x}
            y={s.y}
            size={s.size}
            color={s.color}
            className={moves('bxs-twinkle')}
            delay={props.still ? undefined : n(i * 0.9)}
          />
        ))}
      </g>

      <g className={moves('medal-sway')}>
        {/* The clasp, and the ribbon folded down the middle, with its stripe. */}
        <path d={RIBBON} fill={ids.url('ribbon-right')} />
        <path
          d={`M${CX - 50} ${RIB_TOP}H${CX}V${RIB_BOTTOM}H${CX - 16}Z`}
          fill={ids.url('ribbon-left')}
        />
        <path
          d={`M${CX - 10} ${RIB_TOP}H${CX + 10}L${CX + 4} ${RIB_BOTTOM}H${CX - 4}Z`}
          fill={gold}
          opacity={0.92}
        />
        <path
          d={`M${CX - 38} ${RIB_TOP}L${CX - 12} ${RIB_BOTTOM}M${CX + 38} ${RIB_TOP}L${CX + 12} ${RIB_BOTTOM}`}
          stroke={p.pale}
          strokeOpacity={0.35}
          strokeWidth={3}
        />
        <path d={RIBBON} fill="none" {...rim(edge, 2, p.dark ? 0.45 : 0.55)} />
        <path
          d={roundRect(CX - 66, RIB_TOP - 18, 132, 24, 10)}
          fill={ids.url('rim')}
          {...rim(edge, 2.5, p.dark ? 0.6 : 0.7)}
        />
        <circle
          cx={CX}
          cy={LOOP}
          r={14}
          fill="none"
          stroke={ids.url('rim')}
          strokeWidth={8}
        />
        <circle
          cx={CX}
          cy={LOOP}
          r={14}
          fill="none"
          stroke={deep}
          strokeOpacity={0.35}
          strokeWidth={1.5}
        />

        <g className={moves('medal-disc')}>
          {/* The disc: a bevelled rim round a raised face. */}
          <circle cx={CX} cy={CY} r={R} fill={ids.url('rim')} />
          <circle cx={CX} cy={CY} r={FACE + 6} fill={deep} opacity={0.45} />
          <circle cx={CX} cy={CY} r={FACE} fill={ids.url('face')} />
          <circle
            cx={CX}
            cy={CY}
            r={FACE - 3}
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.4}
            strokeWidth={2}
          />

          {/* The wreath, pressed into the face. */}
          {[LEFT, RIGHT].map((b, i) => (
            <g key={i}>
              <path
                d={b.stem}
                fill="none"
                stroke={deep}
                strokeOpacity={0.7}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
              {b.leaves.map((l, j) => (
                <path
                  key={j}
                  d={LEAF}
                  transform={`translate(${n(l.x)} ${n(l.y)}) rotate(${n(l.angle)}) scale(${n(l.size)})`}
                  fill={deep}
                  fillOpacity={0.85}
                />
              ))}
            </g>
          ))}

          {/* The star, raised above the face. */}
          <path d={star(CX + 3, CY + 4, 41, 17)} fill={deep} opacity={0.5} />
          <path
            d={star(CX, CY, 41, 17)}
            fill={ids.url('star')}
            stroke={deep}
            strokeOpacity={0.85}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          {/* A highlight on the upper left of the rim, and the luminous edge. */}
          <path
            d={`M${pt(polar(CX, CY, R - 7, 196))}A${R - 7} ${R - 7} 0 0 1 ${pt(polar(CX, CY, R - 7, 284))}`}
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.6}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill="none"
            {...rim(edge, 3, p.dark ? 0.6 : 0.7)}
          />

          <g clipPath={ids.url('disc')}>
            <g className={moves('medal-glint')} opacity={0}>
              <rect
                x={CX - 34}
                y={CY - 160}
                width={68}
                height={320}
                transform={`rotate(24 ${CX} ${CY})`}
                fill={ids.url('glint')}
              />
            </g>
          </g>
        </g>
      </g>

      <g className={moves('medal-burst')} filter={ids.url('glow')} opacity={0}>
        {BURST.map(([degrees, distance, size], i) => {
          const [x, y] = polar(CX, CY, distance, degrees);
          return (
            <Sparkle
              key={i}
              x={n(x)}
              y={n(y)}
              size={size}
              color={i % 2 ? p.glow : gold}
            />
          );
        })}
      </g>
    </SceneFrame>
  );
}
