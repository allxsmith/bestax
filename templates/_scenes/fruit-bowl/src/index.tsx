/**
 * Fruit bowl: a wooden bowl heaped with tropical fruit, for a grocer's, a
 * market stall's or a juice bar's page. A pineapple stands tall in the
 * middle among bananas, oranges and a halved papaya, with a mango leaning on
 * the bowl and broad leaves fanned out behind, over a soft round glow. It
 * floats on no field of its own, so it sits on a page of either scheme. The
 * fruit keeps its own colors in every palette, mixed a little toward the
 * palette's glow, so it never turns blue or green. At rest the pineapple's
 * crown sways and the sparkles twinkle; its trick, in a SceneButton, makes
 * the pineapple hop and wave its leaves while sparkles burst round its
 * crown. The seed turns the leaves and the fruit a little and scatters the
 * sparkles and the papaya's seeds.
 */
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  cos,
  mix,
  n,
  paletteFor,
  polar,
  rad,
  random,
  rim,
  scatter,
  shade,
  sin,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 624;
const H = 448;

/** The pineapple: its middle, its half-width and half-height. */
const PX = 330;
const PY = 252;
const PRX = 44;
const PRY = 62;
/** Where the crown's blades start, and where the pineapple stands. */
const CROWN_Y = PY - 52;
const BASE_Y = PY + PRY;
/** The middle of the ring of sparkles the trick throws out round the crown. */
const BURST_Y = 160;

/** Where the bananas' stalk joins them, and each banana's tip and bow. */
const STALK: Point = [152, 320];
const BANANAS: readonly (readonly [number, number, number])[] = [
  [270, 250, -56],
  [290, 274, -50],
  [302, 302, -42],
];

/** The fruit's own colors, before the palette tints them. */
const FRUIT = {
  leaf: '#3f9a5c',
  leafLight: '#7cc96b',
  pineapple: '#f6b93b',
  pineappleShade: '#c9761f',
  crown: '#4fae62',
  banana: '#f7d84a',
  bananaShade: '#d9a520',
  stalk: '#5a3a1c',
  orange: '#f7962b',
  orangeShade: '#d8641a',
  mango: '#f4573c',
  mangoMid: '#f8a531',
  mangoGreen: '#9bc94f',
  papaya: '#a7c94a',
  papayaFlesh: '#f7843d',
  seed: '#2b1a12',
  wood: '#c98a54',
  woodShade: '#8a5530',
};

/**
 * Rest: the crown sways. Trick, while the SceneButton round it carries
 * `data-trick`: the pineapple hops, its crown waves, and a ring of sparkles
 * bursts out round the crown, hidden in its attributes at rest. The wave is
 * on a group inside the swaying one, so the two add up and the crown never
 * jumps as the trick starts or ends. Each part turns about a point of the
 * drawing's own, not its bounding box: the pineapple holds the crown, whose
 * sway would carry a box's center with it.
 */
const MOTION = [
  `.bxs-fruit-bowl .fruit-bowl-pineapple{transform-box:view-box;transform-origin:${PX}px ${BASE_Y}px}`,
  `.bxs-fruit-bowl .fruit-bowl-crown,.bxs-fruit-bowl .fruit-bowl-wave{transform-box:view-box;transform-origin:${PX}px ${CROWN_Y}px}`,
  '.bxs-fruit-bowl .fruit-bowl-crown{animation:fruit-bowl-sway 5s ease-in-out infinite}',
  `.bxs-fruit-bowl .fruit-bowl-burst{transform-box:view-box;transform-origin:${PX}px ${BURST_Y}px}`,
  '[data-trick] .bxs-fruit-bowl .fruit-bowl-pineapple{animation:fruit-bowl-hop 1.4s ease-in-out}',
  '[data-trick] .bxs-fruit-bowl .fruit-bowl-wave{animation:fruit-bowl-wave 1.4s ease-in-out}',
  '[data-trick] .bxs-fruit-bowl .fruit-bowl-burst{animation:fruit-bowl-burst 1.4s ease-out}',
  '@keyframes fruit-bowl-sway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}',
  '@keyframes fruit-bowl-hop{0%,100%{transform:translateY(0)}25%{transform:translateY(-34px) rotate(-4deg)}',
  '45%{transform:translateY(0) rotate(3deg)}62%{transform:translateY(-12px) rotate(-1deg)}80%{transform:translateY(0)}}',
  '@keyframes fruit-bowl-wave{0%,100%{transform:rotate(0)}20%{transform:rotate(-12deg)}40%{transform:rotate(10deg)}',
  '60%{transform:rotate(-7deg)}80%{transform:rotate(4deg)}}',
  '@keyframes fruit-bowl-burst{0%,10%{opacity:0;transform:scale(.5)}30%{opacity:1}100%{opacity:0;transform:scale(1.15)}}',
].join('');

/** A pointed leaf from (0, 0) up to (0, -length), `width` across. */
const leafPath = (length: number, width: number): string =>
  `M0 0C${n(width * 0.62)} ${n(-length * 0.22)} ${n(width * 0.55)} ${n(-length * 0.72)} 0 ${n(-length)}` +
  `C${n(-width * 0.55)} ${n(-length * 0.72)} ${n(-width * 0.62)} ${n(-length * 0.22)} 0 0Z`;

/** A narrow spiky blade for the crown, from (0, 0) up to (0, -length). */
const bladePath = (length: number, width: number): string =>
  `M${n(-width / 2)} 0Q${n(-width * 0.35)} ${n(-length * 0.6)} 0 ${n(-length)}` +
  `Q${n(width * 0.35)} ${n(-length * 0.6)} ${n(width / 2)} 0Z`;

/** A banana: a crescent from (x1, y1) to (x2, y2), bowed by `bow`. */
function banana(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bow: number
): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.sqrt(dx * dx + dy * dy);
  const nx = -dy / length;
  const ny = dx / length;
  const outer: Point = [mx + nx * bow, my + ny * bow];
  const inner: Point = [mx + nx * bow * 0.12, my + ny * bow * 0.12];
  return (
    `M${n(x1)} ${n(y1)}Q${n(outer[0])} ${n(outer[1])} ${n(x2)} ${n(y2)}` +
    `Q${n(inner[0])} ${n(inner[1])} ${n(x1)} ${n(y1)}Z`
  );
}

/** The ridge along a banana, between its outer and inner curves. */
function ridge(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bow: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.sqrt(dx * dx + dy * dy);
  const cx = (x1 + x2) / 2 + (-dy / length) * bow * 0.74;
  const cy = (y1 + y2) / 2 + (dx / length) * bow * 0.74;
  return `M${n(x1 + dx * 0.08)} ${n(y1 + dy * 0.08)}Q${n(cx)} ${n(cy)} ${n(x2 - dx * 0.08)} ${n(y2 - dy * 0.08)}`;
}

export function FruitBowl(props: SceneProps) {
  const {
    seed = 1,
    label = 'A wooden bowl heaped with tropical fruit, a pineapple standing tall among bananas, oranges, a mango and a halved papaya, with leaves and sparkles round it.',
  } = props;
  const ids = useSceneIds('fruit-bowl', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const next = random(subSeed(seed, 1));
  const turn = () => n(between(next, -6, 6));
  /** A fruit color mixed a little toward the palette's glow. */
  const tint = (color: string) => mix(color, p.glow, p.dark ? 0.12 : 0.08);
  const edge = p.dark ? p.glow : mix(p.glow, p.ink, 0.2);
  // The sparkles sit on the page, not on a field of the scene's own, so on a
  // light palette they take the palette's gold and glow deepened, which read
  // on a white page, never its pale.
  const speck = p.dark ? p.pale : shade(p.warm, -0.3);
  const warmSpeck = p.dark ? p.warm : speck;
  const glowSpeck = p.dark ? p.glow : shade(p.glow, -0.15);

  const leaves = [
    { x: 196, y: 300, a: n(-58 + turn()), l: 200, w: 86 },
    { x: 250, y: 290, a: n(-26 + turn()), l: 220, w: 92 },
    { x: 382, y: 290, a: n(28 + turn()), l: 214, w: 90 },
    { x: 430, y: 300, a: n(60 + turn()), l: 190, w: 80 },
  ];
  const blades = [-62, -40, -20, -4, 12, 30, 50].map((a, i) => ({
    a: n(a + turn() / 2),
    l: [62, 84, 102, 112, 104, 86, 64][i],
  }));
  // The papaya's seeds, apart, each whole inside the dark hollow (26 by 11),
  // so their middles keep to an oval smaller by a seed's radius.
  const seedSpots = scatter(
    subSeed(seed, 4),
    16,
    { x: -19, y: -8, width: 38, height: 16 },
    {
      r: [2.2, 2.8],
      avoid: (x, y) => (x * x) / 361 + (y * y) / 64 >= 1,
      spacing: 5.6,
    }
  );
  const mangoTurn = n(-24 + turn());
  const papayaTurn = n(-14 + turn());
  const burst = [0, 1, 2, 3, 4, 5].map(i =>
    polar(PX, BURST_Y, 92, -170 + i * 32)
  );
  const onBowl = (x: number, y: number) =>
    x > 120 && x < 524 && y > 40 && y < 430;
  // A leaf, with a margin, in its own frame: up from its stalk, across its
  // width. The broad leaves reach past the bowl to either side, and a speck
  // there would sit half behind one.
  const onLeaf = (x: number, y: number) =>
    leaves.some(leaf => {
      const dx = x - leaf.x;
      const dy = y - leaf.y;
      const c = cos(rad(leaf.a));
      const s = sin(rad(leaf.a));
      const across = dx * c + dy * s;
      const along = dy * c - dx * s;
      return (
        along > -leaf.l - 10 &&
        along < 10 &&
        across > -leaf.w / 2 - 10 &&
        across < leaf.w / 2 + 10
      );
    });

  return (
    <SceneFrame
      {...props}
      name="fruit-bowl"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, p.dark ? 0.3 : 0.22],
            [0.6, p.glow, p.dark ? 0.08 : 0.06],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('disc')}
          cx={0.45}
          cy={0.4}
          stops={[
            [0, mix(p.warm, p.pale, 0.55), p.dark ? 0.35 : 0.75],
            [1, mix(p.warm, p.glow, 0.4), p.dark ? 0.18 : 0.4],
          ]}
        />
        <Linear
          id={ids.id('leaf')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, tint(FRUIT.leafLight)],
            [1, tint(FRUIT.leaf)],
          ]}
        />
        <Linear
          id={ids.id('blade')}
          stops={[
            [0, tint(shade(FRUIT.crown, 0.25))],
            [1, tint(shade(FRUIT.crown, -0.2))],
          ]}
        />
        <Linear
          id={ids.id('pineapple')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, tint(shade(FRUIT.pineapple, 0.2))],
            [0.55, tint(FRUIT.pineapple)],
            [1, tint(FRUIT.pineappleShade)],
          ]}
        />
        <Linear
          id={ids.id('banana')}
          stops={[
            [0, tint(shade(FRUIT.banana, 0.2))],
            [1, tint(FRUIT.bananaShade)],
          ]}
        />
        <Radial
          id={ids.id('orange')}
          cx={0.36}
          cy={0.32}
          r={0.7}
          stops={[
            [0, tint(shade(FRUIT.orange, 0.35))],
            [0.5, tint(FRUIT.orange)],
            [1, tint(FRUIT.orangeShade)],
          ]}
        />
        <Linear
          id={ids.id('mango')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, tint(FRUIT.mango)],
            [0.55, tint(FRUIT.mangoMid)],
            [1, tint(FRUIT.mangoGreen)],
          ]}
        />
        <Radial
          id={ids.id('flesh')}
          stops={[
            [0, tint(shade(FRUIT.papayaFlesh, 0.25))],
            [1, tint(FRUIT.papayaFlesh)],
          ]}
        />
        <Linear
          id={ids.id('wood')}
          stops={[
            [0, tint(shade(FRUIT.wood, 0.12))],
            [1, tint(FRUIT.woodShade)],
          ]}
        />
        <Linear
          id={ids.id('inside')}
          stops={[
            [0, tint(shade(FRUIT.woodShade, -0.35))],
            [1, tint(FRUIT.woodShade)],
          ]}
        />
        <clipPath id={ids.id('pine-clip')}>
          <ellipse cx={0} cy={0} rx={PRX} ry={PRY} />
        </clipPath>
        <Glow id={ids.id('glow')} blur={2.6} />
      </defs>

      <ellipse cx={312} cy={230} rx={300} ry={214} fill={ids.url('halo')} />
      <circle cx={312} cy={232} r={176} fill={ids.url('disc')} />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={20}
          box={{ x: 16, y: 16, width: 592, height: 400 }}
          palette={{ ...p, pale: speck, warm: warmSpeck, glow: glowSpeck }}
          options={{
            r: [1.2, 3],
            avoid: (x, y) => onBowl(x, y) || onLeaf(x, y),
            spacing: 36,
          }}
        />
      </g>
      <ellipse
        cx={318}
        cy={414}
        rx={176}
        ry={13}
        fill={p.ink}
        opacity={p.dark ? 0.35 : 0.16}
      />

      {/* Broad leaves fanned out behind the bowl. */}
      {leaves.map((leaf, i) => (
        <g
          key={i}
          transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.a})`}
        >
          <path
            d={leafPath(leaf.l, leaf.w)}
            fill={ids.url('leaf')}
            {...rim(edge, 1.2, 0.35)}
          />
          <path
            d={`M0 0Q4 ${n(-leaf.l * 0.5)} 0 ${n(-leaf.l * 0.94)}`}
            fill="none"
            stroke={tint(mix(FRUIT.leafLight, '#ffffff', 0.4))}
            strokeOpacity={0.6}
            strokeWidth={2}
          />
          {/* Side veins, shorter as the leaf narrows, so none runs past its edge. */}
          {[0.3, 0.48, 0.66].map(t => (
            <path
              key={t}
              d={`M1 ${n(-leaf.l * t)}L${n(leaf.w * 0.4 * (1 - t))} ${n(-leaf.l * (t + 0.1))}M-1 ${n(-leaf.l * t)}L${n(-leaf.w * 0.4 * (1 - t))} ${n(-leaf.l * (t + 0.1))}`}
              stroke={tint(mix(FRUIT.leafLight, '#ffffff', 0.3))}
              strokeOpacity={0.35}
              strokeWidth={1.5}
            />
          ))}
        </g>
      ))}

      {/* The bowl's dark inside, behind the fruit. */}
      <ellipse cx={312} cy={300} rx={168} ry={34} fill={ids.url('inside')} />

      {/* The pineapple, standing tall in the middle: the hero. */}
      <g className="fruit-bowl-pineapple">
        <g className="fruit-bowl-crown">
          <g className="fruit-bowl-wave">
            <g transform={`translate(${PX} ${CROWN_Y})`}>
              {blades.map((b, i) => (
                <path
                  key={i}
                  transform={`rotate(${b.a})`}
                  d={bladePath(b.l, 20)}
                  fill={ids.url('blade')}
                  {...rim(edge, 1, 0.35)}
                />
              ))}
            </g>
          </g>
        </g>
        <g transform={`translate(${PX} ${PY})`}>
          <ellipse
            cx={0}
            cy={0}
            rx={PRX}
            ry={PRY}
            fill={ids.url('pineapple')}
            {...rim(edge, 2, 0.6)}
          />
          <g clipPath={ids.url('pine-clip')}>
            {[-80, -56, -32, -8, 16, 40, 64].map(o => (
              <g key={o}>
                <path
                  d={`M${o - 60} -70L${o + 60} 70`}
                  stroke={tint(FRUIT.pineappleShade)}
                  strokeOpacity={0.55}
                  strokeWidth={2.2}
                />
                <path
                  d={`M${o + 60} -70L${o - 60} 70`}
                  stroke={tint(FRUIT.pineappleShade)}
                  strokeOpacity={0.55}
                  strokeWidth={2.2}
                />
              </g>
            ))}
            {[-48, -24, 0, 24, 48].map(y =>
              [-36, -12, 12, 36].map(x => (
                <circle
                  key={`${x}-${y}`}
                  cx={x + (y % 48 === 0 ? 0 : 12)}
                  cy={y}
                  r={2.2}
                  fill={tint(shade(FRUIT.pineapple, 0.55))}
                  opacity={0.8}
                />
              ))
            )}
            <ellipse
              cx={-16}
              cy={-22}
              rx={14}
              ry={30}
              fill="#ffffff"
              opacity={0.18}
            />
          </g>
        </g>
      </g>

      {/* An orange at the back right, with a leaf on its stalk. */}
      <g transform="translate(412 286)">
        <circle r={40} fill={ids.url('orange')} {...rim(edge, 1.2, 0.4)} />
        <circle cx={-12} cy={-13} r={9} fill="#ffffff" opacity={0.3} />
        <circle cx={6} cy={-38} r={3} fill={tint(shade(FRUIT.crown, -0.3))} />
        <path
          d={leafPath(30, 14)}
          fill={ids.url('leaf')}
          transform="translate(8 -38) rotate(62)"
        />
      </g>

      {/* An orange in front of the pineapple, half behind the bowl's front. */}
      <g transform="translate(290 318)">
        <circle r={32} fill={ids.url('orange')} {...rim(edge, 1.2, 0.4)} />
        <circle cx={-10} cy={-10} r={7} fill="#ffffff" opacity={0.3} />
      </g>

      {/* The bowl's front, in front of the fruit. */}
      <path
        d="M144 300C150 372 222 412 312 412C402 412 474 372 480 300C430 324 372 334 312 334C252 334 194 324 144 300Z"
        fill={ids.url('wood')}
        {...rim(edge, 2, 0.55)}
      />
      {[0.35, 0.6].map(t => (
        <path
          key={t}
          d={`M${n(170 + t * 10)} ${n(330 + t * 24)}C230 ${n(370 + t * 22)} 394 ${n(370 + t * 22)} ${n(454 - t * 10)} ${n(330 + t * 24)}`}
          fill="none"
          stroke={tint(shade(FRUIT.wood, 0.35))}
          strokeOpacity={0.35}
          strokeWidth={2}
        />
      ))}
      <path
        d="M144 300C194 324 252 334 312 334C372 334 430 324 480 300"
        fill="none"
        stroke={tint(shade(FRUIT.wood, 0.45))}
        strokeOpacity={0.8}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* A hand of bananas draped over the left of the rim, from one stalk. */}
      {BANANAS.map(([x2, y2, bow], i) => (
        <g key={i}>
          <path
            d={banana(STALK[0], STALK[1], x2, y2, bow)}
            fill={ids.url('banana')}
            {...rim(tint(shade(FRUIT.bananaShade, -0.25)), 1.4, 0.7)}
          />
          <path
            d={ridge(STALK[0], STALK[1], x2, y2, bow)}
            fill="none"
            stroke={tint(FRUIT.bananaShade)}
            strokeOpacity={0.7}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <circle cx={x2} cy={y2} r={3} fill={tint(FRUIT.stalk)} />
        </g>
      ))}
      <path
        d={`M${STALK[0]} ${STALK[1]}L${STALK[0] - 14} ${STALK[1] + 10}`}
        stroke={tint(FRUIT.stalk)}
        strokeWidth={9}
        strokeLinecap="round"
      />

      {/* The halved papaya, leaning on the bowl's front lip. */}
      <g transform={`translate(404 330) rotate(${papayaTurn})`}>
        <ellipse
          cx={0}
          cy={0}
          rx={62}
          ry={34}
          fill={tint(FRUIT.papaya)}
          {...rim(edge, 1.4, 0.5)}
        />
        <ellipse cx={0} cy={0} rx={54} ry={27} fill={ids.url('flesh')} />
        <ellipse
          cx={4}
          cy={0}
          rx={26}
          ry={11}
          fill={tint(shade(FRUIT.papayaFlesh, -0.3))}
        />
        {seedSpots.map((s, i) => (
          <circle
            key={i}
            cx={n(4 + s.x)}
            cy={s.y}
            r={s.r}
            fill={tint(FRUIT.seed)}
          />
        ))}
        <ellipse
          cx={-26}
          cy={-10}
          rx={14}
          ry={5}
          fill="#ffffff"
          opacity={0.3}
        />
      </g>

      {/* The mango, leaning on the bowl's right side. */}
      <g transform={`translate(480 378) rotate(${mangoTurn})`}>
        <ellipse
          cx={0}
          cy={0}
          rx={46}
          ry={31}
          fill={ids.url('mango')}
          {...rim(edge, 1.2, 0.45)}
        />
        <ellipse
          cx={-14}
          cy={-12}
          rx={15}
          ry={7}
          fill="#ffffff"
          opacity={0.3}
        />
        <path
          d="M40 -8q8 -6 12 -2"
          stroke={tint(shade(FRUIT.mangoGreen, -0.4))}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      </g>

      {/* An orange in front, by the bowl's left side. */}
      <g transform="translate(206 356)">
        <circle r={34} fill={ids.url('orange')} {...rim(edge, 1.2, 0.45)} />
        <circle cx={-10} cy={-11} r={7} fill="#ffffff" opacity={0.3} />
        <circle cx={2} cy={-32} r={2.6} fill={tint(shade(FRUIT.crown, -0.3))} />
      </g>

      {/* Two sparkles on the glow, either side of the crown, clear of the
          leaves as the scattered ones are. */}
      <g filter={ids.url('glow')}>
        <Sparkle
          x={398}
          y={150}
          size={12}
          color={speck}
          className="bxs-twinkle"
          delay={0.5}
        />
        <Sparkle
          x={248}
          y={146}
          size={9}
          color={warmSpeck}
          className="bxs-twinkle"
          delay={1.7}
        />
      </g>
      <g className="fruit-bowl-burst" filter={ids.url('glow')} opacity={0}>
        {burst.map(([x, y], i) => (
          <Sparkle
            key={i}
            x={x}
            y={y}
            size={8 + (i % 3) * 3}
            color={i % 2 ? warmSpeck : glowSpeck}
          />
        ))}
      </g>
    </SceneFrame>
  );
}
