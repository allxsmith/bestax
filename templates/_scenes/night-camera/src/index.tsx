/**
 * Night camera: a film camera seen from the front, standing on a soft glow,
 * for a photographer's page. The lens fills the middle and holds what the
 * camera is looking at: a peak, the moon and a band of light in the sky. The
 * strap runs behind it and curls on the floor, before discs of light out of
 * focus. The camera keeps to the middle, so a square or a wide crop holds it
 * whole. The band of light sways, the glint on the glass drifts and the
 * sparkles twinkle. The seed scatters the stars, the discs and the grain of
 * the body.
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
  paletteFor,
  polar,
  random,
  rim,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1000;
const H = 700;

/** The middle of the lens, which every ring is drawn round. */
const LENS = { x: 500, y: 382 };
/** The glass: what it holds is cut to this circle. */
const GLASS = 96;

const MOTION = [
  '.bxs-night-camera .night-camera-sway{animation:night-camera-sway 7s ease-in-out infinite}',
  '@keyframes night-camera-sway{0%,100%{transform:translateX(-5px)}50%{transform:translateX(6px)}}',
  '.bxs-night-camera .night-camera-glint{transform-origin:0 0;',
  'animation:night-camera-glint 8s ease-in-out infinite}',
  '@keyframes night-camera-glint{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}',
].join('');

/** An arc round (0, 0), clockwise from one angle to another. */
const arc = (r: number, from: number, to: number) => {
  const [ax, ay] = polar(0, 0, r, from);
  const [bx, by] = polar(0, 0, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${n(ax)} ${n(ay)}A${r} ${r} 0 ${large} 1 ${n(bx)} ${n(by)}`;
};

/** Short strokes all round (0, 0), from `inner` out to `outer`. */
const ticks = (count: number, inner: number, outer: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i * 360) / count + turn;
    const [ax, ay] = polar(0, 0, inner, a);
    const [bx, by] = polar(0, 0, outer, a);
    return `M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}`;
  }).join('');

/** The camera's outline: its plates, and the hump of the viewfinder. */
const PLATE =
  'M250 268Q250 236 282 236H398L424 178Q432 158 454 158H546Q568 158 576 178L602 236H718Q750 236 750 268V290H250Z';
const HUMP = 'M398 236L424 178Q432 158 454 158H546Q568 158 576 178L602 236Z';

/** The strap: from one lug to the floor and behind the body, then out of the
 * other side in a loose curl and up to the other lug. */
const STRAPS = [
  'M700 536C770 520 838 602 906 588C964 574 958 506 900 502C846 498 838 452 850 404C864 344 830 276 748 276',
  'M252 276C176 270 116 322 112 402C108 474 142 548 214 560C262 568 300 548 330 520',
];

export function NightCamera(props: SceneProps) {
  const {
    seed = 1,
    label = 'A camera standing with its strap curled beside it, a peak and the moon caught in its lens, with stars round it.',
  } = props;
  const ids = useSceneIds('night-camera', props.idPrefix);
  const p = paletteFor(props, 'night');
  // Pale marks vanish on a light field, so there they take a deeper color.
  const sky = p.dark ? p : { ...p, pale: p.body[0], warm: p.body[1] };
  const metal = p.dark
    ? mix(p.body[0], p.pale, 0.42)
    : mix(p.body[0], p.pale, 0.55);
  const hide = mix(p.body[2], p.ink, p.dark ? 0.5 : 0.3);
  const barrel = mix(p.ink, '#000000', 0.25);
  const strap = mix(shade(p.warm, -0.42), p.body[2], 0.16);
  const band = p.glow;

  const behind = random(subSeed(seed, 2));
  const discs = Array.from({ length: 15 }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: n(left ? between(behind, 20, 330) : between(behind, 670, 980)),
      y: n(between(behind, 70, 560)),
      r: n(between(behind, 16, 58)),
      warm: behind() > 0.62,
      opacity: n(between(behind, 0.07, 0.2)),
    };
  });

  // The grain of the leather, as one path of dots.
  const pits = random(subSeed(seed, 3));
  let grain = '';
  for (let y = 298; y < 500; y += 9) {
    for (let x = 258; x < 746; x += 11) {
      const px = x + between(pits, -3, 3);
      const py = y + between(pits, -2.5, 2.5);
      const away =
        (px - LENS.x) * (px - LENS.x) + (py - LENS.y) * (py - LENS.y);
      if (away > 156 * 156) grain += `M${Math.round(px)} ${Math.round(py)}h.1`;
    }
  }

  const clearOf = (x: number, y: number) =>
    (x > 226 && x < 774 && y > 134 && y < 580) || y > 560;

  return (
    <SceneFrame
      {...props}
      name="night-camera"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, p.dark ? 0.5 : 0.42],
            [0.45, p.glow, 0.2],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          stops={[
            [0, p.dark ? p.glow : p.pale, p.dark ? 0.4 : 0.9],
            [1, p.dark ? p.glow : p.pale, 0],
          ]}
        />
        <Radial
          id={ids.id('shadow')}
          stops={[
            [0, p.ink, p.dark ? 0.8 : 0.5],
            [0.6, p.ink, p.dark ? 0.5 : 0.24],
            [1, p.ink, 0],
          ]}
        />
        <Linear
          id={ids.id('plate')}
          stops={[
            [0, shade(metal, 0.42)],
            [0.4, metal],
            [0.85, shade(metal, -0.3)],
            [1, shade(metal, -0.45)],
          ]}
        />
        <Linear
          id={ids.id('across')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.ink, 0.42],
            [0.22, p.ink, 0],
            [0.6, p.pale, 0.12],
            [0.8, p.ink, 0],
            [1, p.ink, 0.46],
          ]}
        />
        <Linear
          id={ids.id('hump')}
          stops={[
            [0, shade(metal, 0.62)],
            [0.3, shade(metal, 0.1)],
            [1, shade(metal, -0.28)],
          ]}
        />
        <Linear
          id={ids.id('hide')}
          stops={[
            [0, shade(hide, 0.14)],
            [0.5, hide],
            [1, shade(hide, -0.4)],
          ]}
        />
        <Linear
          id={ids.id('knob')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, -0.5)],
            [0.3, shade(metal, 0.5)],
            [0.55, metal],
            [1, shade(metal, -0.55)],
          ]}
        />
        <Linear
          id={ids.id('ring')}
          from={[0.15, 0]}
          to={[0.85, 1]}
          stops={[
            [0, shade(metal, 0.6)],
            [0.35, shade(metal, -0.2)],
            [0.6, shade(metal, -0.55)],
            [1, shade(metal, 0.25)],
          ]}
        />
        <Linear
          id={ids.id('barrel')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={[
            [0, mix(barrel, p.body[1], 0.5)],
            [0.4, barrel],
            [1, mix(barrel, p.body[1], 0.22)],
          ]}
        />
        <Linear
          id={ids.id('air')}
          stops={[
            [0, mix(p.ink, p.body[2], 0.45)],
            [0.5, mix(p.body[2], p.glow, 0.2)],
            [0.72, mix(p.body[1], p.glow, 0.55)],
            [1, mix(p.ink, p.body[2], 0.5)],
          ]}
        />
        <Linear
          id={ids.id('band')}
          from={[0, 1]}
          to={[0, 0]}
          stops={[
            [0, band, 0.95],
            [0.3, band, 0.5],
            [1, p.body[0], 0],
          ]}
        />
        <Radial
          id={ids.id('bowl')}
          stops={[
            [0.5, p.ink, 0],
            [0.82, p.ink, 0.4],
            [1, '#000000', 0.88],
          ]}
        />
        <Linear
          id={ids.id('strap')}
          stops={[
            [0, shade(strap, 0.24)],
            [0.6, strap],
            [1, shade(strap, -0.42)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} />
        <filter
          id={ids.id('blur')}
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation={3} />
        </filter>
        <clipPath id={ids.id('glass')}>
          <circle r={GLASS} />
        </clipPath>
      </defs>

      <Stars
        seed={subSeed(seed, 1)}
        count={72}
        box={{ x: 0, y: 0, width: W, height: 560 }}
        palette={sky}
        options={{ r: [0.7, 1.9], spacing: 26, avoid: clearOf }}
      />

      {/* Lights out of focus, the glow, and the floor it falls on. */}
      <g>
        {discs.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={d.r}
            fill={d.warm ? p.warm : p.glow}
            fillOpacity={d.opacity}
            stroke={d.warm ? p.warm : p.glow}
            strokeOpacity={n(d.opacity * 1.5)}
            strokeWidth={1.6}
          />
        ))}
      </g>
      <ellipse cx={500} cy={350} rx={450} ry={330} fill={ids.url('halo')} />
      <ellipse cx={500} cy={590} rx={480} ry={78} fill={ids.url('pool')} />
      <ellipse cx={500} cy={562} rx={326} ry={34} fill={ids.url('shadow')} />

      {/* The strap, its far side first. */}
      <g fill="none" strokeLinecap="round">
        {STRAPS.map(d => (
          <g key={d}>
            <path
              d={d}
              transform="translate(6 12)"
              stroke={p.ink}
              strokeOpacity={p.dark ? 0.4 : 0.18}
              strokeWidth={28}
              filter={ids.url('blur')}
            />
            <path d={d} stroke={ids.url('strap')} strokeWidth={28} />
            <path
              d={d}
              stroke={shade(strap, 0.55)}
              strokeOpacity={0.75}
              strokeWidth={19}
              strokeDasharray="1.6 9"
              strokeLinecap="butt"
            />
            <path d={d} stroke={ids.url('strap')} strokeWidth={15.5} />
          </g>
        ))}
      </g>
      <g fill={ids.url('knob')}>
        <rect x={228} y={262} width={30} height={30} rx={8} />
        <rect x={742} y={262} width={30} height={30} rx={8} />
      </g>

      {/* The controls on the top plate, behind its edge. */}
      <g>
        <rect
          x={276}
          y={214}
          width={58}
          height={26}
          rx={5}
          fill={ids.url('knob')}
        />
        <rect
          x={284}
          y={202}
          width={42}
          height={14}
          rx={4}
          fill={ids.url('knob')}
        />
        <rect x={296} y={186} width={18} height={18} rx={5} fill={p.warm} />
        <path
          d="M282 218V236M290 218V236M298 218V236M306 218V236M314 218V236M322 218V236M329 218V236"
          stroke={p.ink}
          strokeOpacity={0.45}
          strokeWidth={2}
        />
        <rect
          x={650}
          y={206}
          width={72}
          height={32}
          rx={6}
          fill={ids.url('knob')}
        />
        <rect
          x={658}
          y={196}
          width={56}
          height={12}
          rx={4}
          fill={ids.url('knob')}
        />
        <path
          d="M657 211V234M665 211V234M673 211V234M681 211V234M689 211V234M697 211V234M705 211V234M714 211V234"
          stroke={p.ink}
          strokeOpacity={0.45}
          strokeWidth={2}
        />
        <rect
          x={456}
          y={144}
          width={88}
          height={16}
          rx={4}
          fill={ids.url('knob')}
        />
        <rect
          x={468}
          y={138}
          width={64}
          height={8}
          rx={3}
          fill={shade(metal, -0.5)}
        />
      </g>

      {/* The body: leather between two metal plates. */}
      <rect
        x={250}
        y={250}
        width={500}
        height={308}
        rx={34}
        fill={ids.url('plate')}
      />
      <rect x={250} y={290} width={500} height={218} fill={ids.url('hide')} />
      <path
        d={grain}
        fill="none"
        stroke={shade(hide, 0.42)}
        strokeOpacity={0.5}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path d={PLATE} fill={ids.url('plate')} />
      <path d={HUMP} fill={ids.url('hump')} />
      <path
        d="M446 226L460 186Q463 178 472 178H528Q537 178 540 186L554 226Z"
        fill={p.ink}
        fillOpacity={0.24}
      />
      <path
        d="M250 291H750M250 507H750"
        stroke={p.ink}
        strokeOpacity={0.6}
        strokeWidth={3}
      />
      <path
        d="M250 294.5H750M250 510.5H750"
        stroke={shade(metal, 0.6)}
        strokeOpacity={0.5}
        strokeWidth={1.6}
      />
      <rect
        x={250}
        y={250}
        width={500}
        height={308}
        rx={34}
        fill={ids.url('across')}
      />
      <path
        d="M262 262Q266 240 284 239H399L426 180Q433 161 455 161H545Q567 161 574 180L601 239H716Q734 240 738 262"
        fill="none"
        stroke={shade(metal, 0.8)}
        strokeOpacity={0.85}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* A window, a lamp and a lever on its face. */}
      <rect x={652} y={252} width={62} height={28} rx={7} fill={barrel} />
      <path d="M658 274L676 256H698L680 274Z" fill={p.glow} fillOpacity={0.6} />
      <circle cx={300} cy={266} r={9} fill={barrel} />
      <circle
        cx={300}
        cy={266}
        r={5.5}
        fill={p.warm}
        filter={ids.url('glow')}
      />
      <g>
        <rect
          x={294}
          y={334}
          width={22}
          height={74}
          rx={11}
          fill={p.ink}
          fillOpacity={0.45}
        />
        <rect
          x={291}
          y={330}
          width={20}
          height={72}
          rx={10}
          fill={ids.url('knob')}
        />
        <circle cx={301} cy={344} r={15} fill={ids.url('ring')} />
        <circle cx={301} cy={344} r={6} fill={shade(metal, -0.4)} />
      </g>
      <circle cx={696} cy={350} r={16} fill={ids.url('ring')} />
      <circle cx={696} cy={350} r={9} fill={barrel} />

      {/* The lens, ring by ring. */}
      <ellipse
        cx={510}
        cy={404}
        rx={166}
        ry={158}
        fill={p.ink}
        fillOpacity={0.42}
        filter={ids.url('blur')}
      />
      <g transform={`translate(${LENS.x} ${LENS.y})`}>
        <circle r={158} fill={ids.url('ring')} />
        <circle r={150} fill={ids.url('barrel')} />
        <path
          d={ticks(96, 137, 148)}
          stroke={mix(barrel, p.body[0], 0.55)}
          strokeWidth={3.6}
          fill="none"
        />
        <path
          d={arc(143, 200, 330)}
          stroke={p.pale}
          strokeOpacity={0.22}
          strokeWidth={12}
          fill="none"
        />
        <circle r={134} fill={ids.url('ring')} />
        <circle r={129} fill={ids.url('barrel')} />
        <path
          d={ticks(48, 121, 126)}
          stroke={p.pale}
          strokeOpacity={0.6}
          strokeWidth={1.6}
          fill="none"
        />
        <path
          d={ticks(8, 116, 126, 22.5)}
          stroke={p.warm}
          strokeWidth={3}
          fill="none"
        />
        <circle r={110} fill="none" stroke={ids.url('ring')} strokeWidth={5} />
        <circle r={104} fill={barrel} />

        {/* What it is looking at. */}
        <g clipPath={ids.url('glass')}>
          <circle r={GLASS} fill={ids.url('air')} />
          <g fill={p.pale} fillOpacity={0.85}>
            <circle cx={-52} cy={-52} r={1.6} />
            <circle cx={-20} cy={-72} r={1.3} />
            <circle cx={12} cy={-58} r={1.8} />
            <circle cx={64} cy={-28} r={1.4} />
            <circle cx={-72} cy={-22} r={1.3} />
          </g>
          <g className="night-camera-sway">
            <path
              d="M-112 -4C-84 -26 -62 8 -34 -8C-6 -24 14 -2 44 -18C70 -32 88 -14 112 -26V-86H-112Z"
              fill={ids.url('band')}
            />
            <path
              d="M-112 -4C-84 -26 -62 8 -34 -8C-6 -24 14 -2 44 -18C70 -32 88 -14 112 -26"
              fill="none"
              stroke={shade(band, 0.35)}
              strokeOpacity={0.8}
              strokeWidth={2.4}
            />
          </g>
          <circle
            cx={38}
            cy={-44}
            r={13}
            fill={p.dark ? p.pale : shade(p.warm, 0.5)}
            filter={ids.url('glow')}
          />
          <path
            d="M-110 48L-74 14L-56 26L-14 -28L6 -4L18 -12L52 24L70 12L110 50V110H-110Z"
            fill={mix(p.body[1], p.ink, 0.2)}
          />
          <path
            d="M-14 -28L6 -4L18 -12L52 24L34 26L22 14L12 30L0 8L-8 18Z"
            fill={mix(p.body[2], p.ink, 0.5)}
          />
          <path
            d="M-14 -28L-32 -5L-24 -2L-20 8L-12 -4L-6 6L-8 -16Z"
            fill={p.pale}
            fillOpacity={0.9}
          />
          <path
            d="M-74 14L-88 27L-78 26L-72 34L-66 20Z"
            fill={p.pale}
            fillOpacity={0.65}
          />
          <path
            d="M-110 52Q-60 36 -10 50T110 46V110H-110Z"
            fill={mix(p.ink, p.body[2], 0.18)}
          />
          <circle r={GLASS} fill={ids.url('bowl')} />
          {/* The curve of the glass, and the coating on it. */}
          <path
            d={arc(84, 20, 118)}
            stroke={p.glow}
            strokeOpacity={0.5}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={arc(72, 40, 96)}
            stroke={p.warm}
            strokeOpacity={0.5}
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
          />
          <g className="night-camera-glint">
            <path
              d="M-78 -24C-70 -56 -46 -76 -16 -80C-34 -62 -50 -46 -58 -20C-62 -8 -80 -10 -78 -24Z"
              fill={p.pale}
              fillOpacity={0.5}
            />
            <ellipse
              cx={-6}
              cy={-76}
              rx={7}
              ry={4}
              fill={p.pale}
              fillOpacity={0.6}
            />
            <circle cx={50} cy={54} r={7} fill={p.pale} fillOpacity={0.32} />
            <circle cx={38} cy={66} r={3.5} fill={p.warm} fillOpacity={0.6} />
          </g>
        </g>
        <circle r={GLASS} fill="none" {...rim(p.glow, 2.4, 0.75)} />
        <path
          d={arc(156, 208, 296)}
          stroke={p.pale}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
          filter={ids.url('glow')}
        />
        <path
          d={arc(156, 40, 92)}
          stroke={p.glow}
          strokeWidth={2.6}
          strokeLinecap="round"
          fill="none"
          filter={ids.url('glow')}
        />
      </g>

      <Sparkle
        x={446}
        y={312}
        size={30}
        color={p.pale}
        className="bxs-twinkle"
      />
      <Sparkle
        x={186}
        y={146}
        size={20}
        color={sky.warm}
        className="bxs-twinkle"
        delay={0.8}
      />
      <Sparkle
        x={826}
        y={170}
        size={24}
        color={p.glow}
        className="bxs-twinkle"
        delay={1.6}
      />
      <Sparkle
        x={724}
        y={88}
        size={13}
        color={sky.warm}
        className="bxs-twinkle"
        delay={2.4}
      />
      <Sparkle
        x={66}
        y={330}
        size={13}
        color={p.glow}
        className="bxs-twinkle"
        delay={3}
      />
    </SceneFrame>
  );
}
