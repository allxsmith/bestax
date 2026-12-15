/**
 * Stargazer: a friendly round telescope on a short tripod, standing on a
 * hilltop and peering up and to the left at a constellation that climbs
 * like a rising line chart, for analytics, data and insight pages. It is a
 * hero's backdrop and its mascot at once: the left half of the frame stays
 * calm sky for a headline, and the telescope stands just right of the middle,
 * so a phone's crop of the frame keeps it whole. The seed scatters the stars,
 * nudges the constellation's points and moves the comet. Its trick, in a
 * SceneButton, tilts the telescope up as a shooting star runs along the
 * constellation and its last star flares.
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
  blob,
  mix,
  n,
  paletteFor,
  random,
  rim,
  shade,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** Where the tripod holds the telescope, and which way it points. */
const MOUNT: Point = [695, 368];
const AIM = -120;

const HILL = 'M430 675C500 510 600 432 710 426C830 420 1010 460 1220 530V675Z';
const FAR_HILL =
  'M830 675C880 486 980 446 1080 446C1150 446 1200 460 1220 470V675Z';

/** The barrel, drawn along +x from the mount: tapered, rounded at the back. */
const BARREL =
  'M-38 -31L76 -39Q84 -39 84 -31V31Q84 39 76 39L-38 31Q-46 31 -46 23' +
  'V-23Q-46 -31 -38 -31Z';

/** The tripod's three short legs, from the yoke to the feet. */
const LEGS = 'M688 382L660 432M696 384V438M704 382L733 430';

/** The constellation's points before the seed nudges them: a rising line. */
const RISE: readonly Point[] = [
  [608, 217],
  [712, 166],
  [800, 182],
  [888, 114],
  [990, 98],
  [1108, 46],
];

const PLANET: Point = [1122, 404];

/** Rounded bushes on the hill: where each sits, and its size. */
const BUSHES: readonly (readonly [number, number, number])[] = [
  [552, 526, 16],
  [588, 514, 11],
  [1000, 476, 14],
  [1150, 530, 18],
];

/**
 * The trick, played while the SceneButton round the scene carries
 * `data-trick`: the telescope hops and tilts up, a shooting star runs along
 * the constellation, and the last star flares as it arrives. The tilting
 * group sits inside the group that places the barrel, so it turns about the
 * mount, and every part of the trick starts hidden in its attributes.
 */
const MOTION = [
  '.bxs-stargazer .stargazer-tilt{transform-box:view-box;transform-origin:0 0}',
  '.bxs-stargazer .stargazer-flare{transform-box:fill-box;transform-origin:center}',
  '[data-trick] .bxs-stargazer .stargazer-hop{animation:stargazer-hop 1.4s ease-in-out}',
  '[data-trick] .bxs-stargazer .stargazer-tilt{animation:stargazer-tilt 1.4s ease-in-out}',
  '[data-trick] .bxs-stargazer .stargazer-streak{animation:stargazer-streak 1.4s ease-in}',
  '[data-trick] .bxs-stargazer .stargazer-flare{animation:stargazer-flare 1.4s ease-out}',
  '@keyframes stargazer-hop{0%,40%,100%{transform:translateY(0)}20%{transform:translateY(-16px)}}',
  '@keyframes stargazer-tilt{0%,100%{transform:rotate(0)}25%,80%{transform:rotate(16deg)}}',
  '@keyframes stargazer-streak{0%{opacity:0;stroke-dashoffset:90}8%,60%{opacity:1}',
  '70%,100%{opacity:0;stroke-dashoffset:-600}}',
  '@keyframes stargazer-flare{0%,50%{opacity:0;transform:scale(.6)}',
  '65%{opacity:1;transform:scale(1.4)}100%{opacity:0;transform:scale(1)}}',
].join('');

/** The constellation for `seed`: each point nudged, the first kept in line with the aim. */
function constellation(seed: number): Point[] {
  const next = random(seed);
  return RISE.map(([x, y], i) => {
    if (i === 0) return [x, y];
    return [n(x + between(next, -12, 12)), n(y + between(next, -12, 12))];
  });
}

/** Whether (x, y) is somewhere a background star would clash with what is drawn there. */
function crowded(points: readonly Point[]) {
  return (x: number, y: number) => {
    if (x > 500 && y > 390) return true;
    const near = (px: number, py: number, r: number) => {
      const dx = x - px;
      const dy = y - py;
      return dx * dx + dy * dy < r * r;
    };
    return (
      near(670, 320, 130) ||
      near(PLANET[0], PLANET[1], 56) ||
      points.some(([px, py]) => near(px, py, 20))
    );
  };
}

export function Stargazer(props: SceneProps) {
  const {
    seed = 1,
    label = 'A friendly round telescope with a smiling face on a hilltop, peering up at a rising constellation of linked stars, by a ringed planet and a comet.',
  } = props;
  const ids = useSceneIds('stargazer', props.idPrefix);
  const p = paletteFor(props, 'night');
  const points = constellation(subSeed(seed, 1));
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  const [bx, by] = points[points.length - 1];
  const next = random(subSeed(seed, 2));
  const comet: Point = [n(between(next, 930, 990)), n(between(next, 236, 276))];
  const tilt = n(between(next, -14, 14));
  const hill = mix(p.field[2], p.ink, 0.35);
  const farHill = mix(p.field[2], p.body[2], 0.5);
  const leg = mix(p.body[2], p.ink, 0.3);
  const legLight = mix(p.body[1], p.glow, 0.25);
  const bush = mix(hill, p.body[2], 0.3);
  const cheek = mix(p.warm, '#ff6f91', 0.55);

  return (
    <SceneFrame
      {...props}
      name="stargazer"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('body')}
          stops={[
            [0, p.body[0]],
            [0.55, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('brass')}
          stops={[
            [0, shade(p.warm, 0.45)],
            [0.5, p.warm],
            [1, shade(p.warm, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('hill')}
          stops={[
            [0, shade(hill, 0.12)],
            [1, shade(hill, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('planet')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, mix(p.warm, p.pale, 0.35)],
            [1, shade(p.warm, -0.45)],
          ]}
        />
        <Linear
          id={ids.id('comet')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.pale, 0.75],
            [1, p.pale, 0],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, 0.55],
            [0.45, p.glow, 0.16],
            [1, p.glow, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.6} />
      </defs>

      {/* The calm left half: a thin scatter of small stars, no sparkles. */}
      <Stars
        seed={subSeed(seed, 3)}
        count={46}
        box={{ x: 0, y: 0, width: 560, height: 560 }}
        palette={p}
        options={{ r: [0.5, 1.2], spacing: 26 }}
      />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 4)}
          count={70}
          box={{ x: 560, y: 0, width: 640, height: 400 }}
          palette={p}
          options={{ r: [0.6, 2.2], avoid: crowded(points), spacing: 18 }}
        />
      </g>

      {/* The comet, faint, drifting. */}
      <g className="bxs-drift">
        <path
          d={`M${comet[0]} ${n(comet[1] - 2.5)}L${n(comet[0] + 150)} ${n(comet[1] - 40)}L${comet[0]} ${n(comet[1] + 2.5)}Z`}
          fill={ids.url('comet')}
          opacity={0.7}
        />
        <circle
          cx={comet[0]}
          cy={comet[1]}
          r={3.5}
          fill={p.pale}
          filter={ids.url('glow')}
        />
      </g>

      {/* The constellation: a rising line of linked stars, the last the brightest. */}
      <circle cx={bx} cy={by} r={64} fill={ids.url('halo')} />
      <path
        d={line}
        fill="none"
        stroke={p.glow}
        strokeOpacity={0.5}
        strokeWidth={2}
        strokeLinejoin="round"
        filter={ids.url('glow')}
      />
      <g filter={ids.url('glow')}>
        {points.slice(0, -1).map(([x, y], i) => (
          <circle
            key={i}
            className="bxs-twinkle"
            style={{ animationDelay: `${n(i * 0.6)}s` }}
            cx={x}
            cy={y}
            r={3.6 + (i % 2) * 1.2}
            fill={p.pale}
          />
        ))}
        <circle cx={bx} cy={by} r={6} fill={p.pale} />
        <g className="bxs-pulse">
          <Sparkle x={bx} y={by} size={20} color={p.pale} />
        </g>
        <path
          className="stargazer-streak"
          d={line}
          fill="none"
          stroke={p.glow}
          strokeOpacity={0.6}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray="90 1200"
          strokeDashoffset={90}
          opacity={0}
        />
        <path
          className="stargazer-streak"
          d={line}
          fill="none"
          stroke={p.pale}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray="90 1200"
          strokeDashoffset={90}
          opacity={0}
        />
        <g className="stargazer-flare" opacity={0}>
          <circle cx={bx} cy={by} r={34} fill={ids.url('halo')} />
          <Sparkle x={bx} y={by} size={40} color={p.warm} />
        </g>
      </g>

      {/* A ringed planet, low in the corner. */}
      <g transform={`rotate(${tilt} ${PLANET[0]} ${PLANET[1]})`}>
        <ellipse
          cx={PLANET[0]}
          cy={PLANET[1]}
          rx={38}
          ry={9}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.35}
          strokeWidth={3}
        />
        <circle
          cx={PLANET[0]}
          cy={PLANET[1]}
          r={20}
          fill={ids.url('planet')}
          {...rim(p.glow, 1.5, 0.5)}
        />
        <path
          d={`M${PLANET[0] - 38} ${PLANET[1]}A38 9 0 0 0 ${PLANET[0] + 38} ${PLANET[1]}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.75}
          strokeWidth={3}
        />
      </g>

      {/* The hills. */}
      <path d={FAR_HILL} fill={farHill} opacity={0.85} />
      <path d={HILL} fill={ids.url('hill')} />
      <path
        d="M430 675C500 510 600 432 710 426C830 420 1010 460 1220 530"
        fill="none"
        {...rim(p.glow, 2, 0.45)}
      />
      <ellipse cx={698} cy={436} rx={62} ry={8} fill={p.ink} opacity={0.35} />
      <g fill={bush} {...rim(p.glow, 1.5, 0.3)}>
        {BUSHES.map(([x, y, r], i) => (
          <path
            key={i}
            d={blob(x, y, r * 1.5, r, [0, 0.15, 0.05, 0.2, 0, 0.1, 0.18, 0.06])}
          />
        ))}
      </g>

      {/* The telescope on its tripod, which hops in the trick. */}
      <g className="stargazer-hop">
        {/* The tripod: short, stubby legs on round feet, and the yoke. */}
        <g fill="none" strokeLinecap="round">
          <path d={LEGS} stroke={leg} strokeWidth={15} />
          <path d={LEGS} stroke={legLight} strokeWidth={5} />
        </g>
        <g fill={leg} {...rim(p.glow, 1.5, 0.5)}>
          <ellipse cx={659} cy={435} rx={12} ry={6} />
          <ellipse cx={696} cy={441} rx={12} ry={6} />
          <ellipse cx={734} cy={433} rx={12} ry={6} />
        </g>
        <path
          d="M676 382Q676 352 696 352Q716 352 716 382Z"
          fill={leg}
          {...rim(p.glow, 1.5, 0.5)}
        />

        {/* The telescope, placed on its mount and aimed; it tilts within. */}
        <g transform={`translate(${MOUNT[0]} ${MOUNT[1]}) rotate(${AIM})`}>
          <g className="stargazer-tilt">
            <rect
              x={-62}
              y={-15}
              width={18}
              height={30}
              rx={7}
              fill={ids.url('brass')}
              {...rim(shade(p.warm, -0.5), 1.5, 0.6)}
            />
            <path d={BARREL} fill={ids.url('body')} {...rim(p.glow, 2.5)} />
            <path
              d="M-36 -21L76 -28"
              stroke={p.pale}
              strokeOpacity={0.22}
              strokeWidth={7}
              strokeLinecap="round"
            />
            <rect
              x={-31}
              y={-32}
              width={9}
              height={64}
              rx={3}
              fill={ids.url('brass')}
            />
            <rect
              x={82}
              y={-45}
              width={22}
              height={90}
              rx={9}
              fill={ids.url('brass')}
              {...rim(shade(p.warm, -0.5), 1.5, 0.6)}
            />
            <ellipse
              cx={104}
              cy={0}
              rx={6}
              ry={37}
              fill={mix(p.glow, p.pale, 0.5)}
            />
            <rect x={14} y={36} width={8} height={10} fill={leg} />
            <path
              d="M-6 50H40"
              stroke={leg}
              strokeWidth={14}
              strokeLinecap="round"
            />
            <path
              d="M-6 50H40"
              stroke={p.glow}
              strokeOpacity={0.45}
              strokeWidth={2}
              strokeLinecap="round"
              transform="translate(0 5)"
            />

            {/* The face, turned back upright on the barrel. */}
            <g transform={`translate(30 0) rotate(${-AIM})`}>
              <ellipse cx={-13} cy={-4} rx={10} ry={11} fill={p.pale} />
              <ellipse cx={13} cy={-4} rx={10} ry={11} fill={p.pale} />
              <circle cx={-16} cy={-8} r={5.5} fill={p.ink} />
              <circle cx={10} cy={-8} r={5.5} fill={p.ink} />
              <circle cx={-18} cy={-10.5} r={2} fill={p.pale} />
              <circle cx={8} cy={-10.5} r={2} fill={p.pale} />
              <ellipse
                cx={-23}
                cy={11}
                rx={6.5}
                ry={4}
                fill={cheek}
                opacity={0.55}
              />
              <ellipse
                cx={23}
                cy={11}
                rx={6.5}
                ry={4}
                fill={cheek}
                opacity={0.55}
              />
              <path
                d="M-9 11Q0 19 9 11"
                fill="none"
                stroke={p.ink}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
            </g>
          </g>
        </g>
      </g>
    </SceneFrame>
  );
}
