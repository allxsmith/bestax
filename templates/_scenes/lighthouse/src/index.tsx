/**
 * Lighthouse: a lighthouse on a headland above the sea, its beam reaching
 * across pages and chat bubbles that float in the sky, for an assistant or a
 * help center that finds answers. The lighthouse and the pages sit on the
 * right, and the beam fades before it reaches the left half, which stays calm
 * sky for a headline. The lantern sits near the frame's vertical middle, so a
 * short panel keeps it. At rest the beam sweeps slowly; its trick, in a
 * SceneButton, turns the beam onto a page, which lights up. The seed nudges
 * the pages, and scatters the stars and the waves.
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
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const SEA = 512;

/**
 * How far the headland, the lighthouse and the pages sit below where they
 * are drawn, which puts the lantern near the frame's vertical middle, so a
 * short panel at fit="cover" keeps it.
 */
const DROP = 36;

/** The lantern, where the beam starts, and the beam's resting heading. */
const LANTERN = { x: 960, y: 238 };
const HEADING = 184;

/** How far the beam reaches, and how wide it opens at its end. */
const REACH = 236;
const SPREAD = 30;

/** The tower, tapering from its base to the gallery. */
const TOWER = { top: 266, base: 456, topHalf: 16, baseHalf: 26 };

/** A band of the tower between two heights, following its taper. */
function band(top: number, bottom: number): string {
  const half = (y: number) =>
    TOWER.topHalf +
    ((y - TOWER.top) * (TOWER.baseHalf - TOWER.topHalf)) /
      (TOWER.base - TOWER.top);
  return (
    `M${n(LANTERN.x - half(bottom))} ${bottom}L${n(LANTERN.x - half(top))} ${top}` +
    `H${n(LANTERN.x + half(top))}L${n(LANTERN.x + half(bottom))} ${bottom}Z`
  );
}

/** The headland's ridge, from the water's edge up past the lighthouse. */
const RIDGE =
  'M650 675C672 606 716 540 790 512C850 490 880 462 920 452' +
  'C960 446 1010 446 1060 436C1120 424 1170 428 1220 420';
const HEADLAND = `${RIDGE}V675Z`;

/** A page or a chat bubble floating in the sky: where, how big, and which. */
interface Card {
  kind: 'page' | 'bubble';
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The cards before the seed nudges them. The first is the one the beam finds. */
const CARDS: readonly Card[] = [
  { kind: 'page', x: 790, y: 262, w: 62, h: 82 },
  { kind: 'bubble', x: 690, y: 168, w: 78, h: 42 },
  { kind: 'bubble', x: 1090, y: 300, w: 70, h: 38 },
  { kind: 'page', x: 1112, y: 150, w: 48, h: 64 },
  { kind: 'bubble', x: 866, y: 124, w: 60, h: 34 },
  { kind: 'page', x: 664, y: 324, w: 44, h: 58 },
];

/** The heading from the lantern to the first card, which the trick turns to. */
const FOUND = 172;

const MOTION = [
  '.bxs-lighthouse .lighthouse-sweep,.bxs-lighthouse .lighthouse-find',
  '{transform-box:view-box;transform-origin:0 0}',
  '.bxs-lighthouse .lighthouse-sweep{animation:lighthouse-sweep 9s ease-in-out infinite}',
  '@keyframes lighthouse-sweep{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}',
  // The sweep holds where it is while the trick turns the beam, and goes on
  // from there after, so the beam never jumps.
  '[data-trick] .bxs-lighthouse .lighthouse-sweep{animation-play-state:paused}',
  '[data-trick] .bxs-lighthouse .lighthouse-find{animation:lighthouse-find 1.4s ease-in-out}',
  '[data-trick] .bxs-lighthouse .lighthouse-lit{animation:lighthouse-lit 1.4s ease-out}',
  `@keyframes lighthouse-find{0%,100%{transform:rotate(0)}35%,80%{transform:rotate(${FOUND - HEADING}deg)}}`,
  '@keyframes lighthouse-lit{0%,30%{opacity:0}45%,80%{opacity:1}100%{opacity:0}}',
].join('');

/** A card's outline: a page with a folded corner, or a bubble with a tail. */
function cardPath({ kind, x, y, w, h }: Card): string {
  const left = n(x - w / 2);
  const top = n(y - h / 2);
  if (kind === 'page') {
    const fold = n(w * 0.26);
    return (
      `M${left} ${top}H${n(left + w - fold)}L${n(left + w)} ${n(top + fold)}` +
      `V${n(top + h)}H${left}Z`
    );
  }
  return (
    roundRect(left, top, w, h, n(h * 0.32)) +
    `M${n(left + w * 0.22)} ${n(top + h - 1)}L${n(left + w * 0.14)} ${n(top + h + 10)}` +
    `L${n(left + w * 0.38)} ${n(top + h - 1)}Z`
  );
}

/** A card's lines of text, as short strokes. */
function cardLines({ kind, x, y, w, h }: Card): string {
  const left = x - w / 2 + 8;
  const rows = kind === 'page' ? Math.floor((h - 16) / 10) : 2;
  const top = y - h / 2 + (kind === 'page' ? 14 : h / 2 - 5);
  let d = '';
  for (let i = 0; i < rows; i++) {
    const width = (w - 16) * (i === rows - 1 ? 0.55 : i % 2 ? 0.8 : 1);
    d += `M${n(left)} ${n(top + i * 10)}H${n(left + width)}`;
  }
  return d;
}

function CardShape({
  card,
  p,
  delay,
  lit = false,
}: {
  card: Card;
  p: Palette;
  delay: number;
  lit?: boolean;
}) {
  return (
    <g className="bxs-bob" style={{ animationDelay: `${delay}s` }}>
      <path
        d={cardPath(card)}
        fill={p.pale}
        fillOpacity={lit ? 0.92 : p.dark ? 0.1 : 0.6}
        {...rim(lit ? p.warm : p.glow, 1.5, lit ? 0.9 : 0.55)}
      />
      {/* Its lines are pale in a dark sky, and ink in a light one. */}
      <path
        d={cardLines(card)}
        stroke={lit ? shade(p.warm, -0.35) : p.dark ? p.pale : p.ink}
        strokeOpacity={lit ? 0.8 : p.dark ? 0.4 : 0.35}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

export function Lighthouse(props: SceneProps) {
  const {
    seed = 1,
    label = 'A lighthouse on a headland above the sea, its beam reaching across pages and chat bubbles that float under the stars.',
  } = props;
  const ids = useSceneIds('lighthouse', props.idPrefix);
  const p = paletteFor(props, 'night');
  const next = random(subSeed(seed, 1));
  const cards = CARDS.map((card, i) =>
    i === 0
      ? card
      : {
          ...card,
          x: n(card.x + between(next, -10, 10)),
          y: n(card.y + between(next, -10, 10)),
        }
  );
  const delays = cards.map((_, i) => n(i * 0.9));
  const rock = mix(p.field[2], p.ink, 0.45);
  const stripe = mix(p.pale, p.body[0], 0.2);
  const waves = random(subSeed(seed, 2));
  const crests = Array.from({ length: 14 }, () => ({
    x: n(between(waves, 20, 1180)),
    y: n(between(waves, SEA + 16, H - 16)),
    w: n(between(waves, 30, 90)),
  }));

  return (
    <SceneFrame
      {...props}
      name="lighthouse"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('sea')}
          stops={[
            [0, mix(p.field[2], p.body[2], 0.35)],
            [1, p.ink],
          ]}
        />
        <Linear
          id={ids.id('rock')}
          stops={[
            [0, shade(rock, 0.12)],
            [1, shade(rock, -0.35)],
          ]}
        />
        <Linear
          id={ids.id('beam')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.warm, 0.6],
            [0.55, p.warm, 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('lantern')}
          stops={[
            [0, p.warm, 0.6],
            [0.4, p.warm, 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('lit')}
          stops={[
            [0, p.warm, 0.5],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      {/* The sky: a thin scatter on the calm left, more over the right. */}
      <Stars
        seed={subSeed(seed, 3)}
        count={44}
        box={{ x: 0, y: 0, width: 600, height: SEA - 40 }}
        palette={p}
        options={{ r: [0.5, 1.2], spacing: 26 }}
      />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 4)}
          count={60}
          box={{ x: 600, y: 0, width: 600, height: 420 }}
          palette={p}
          options={{
            r: [0.6, 2],
            spacing: 18,
            avoid: (x, y) =>
              cards.some(
                c =>
                  Math.abs(x - c.x) < c.w / 2 + 14 &&
                  Math.abs(y - c.y - DROP) < c.h / 2 + 14
              ),
          }}
        />
      </g>

      {/* The sea and its waves. */}
      <rect y={SEA} width={W} height={H - SEA} fill={ids.url('sea')} />
      <path
        d={`M0 ${SEA}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      <g
        stroke={p.pale}
        strokeOpacity={0.14}
        strokeWidth={2}
        strokeLinecap="round"
      >
        {crests.map((c, i) => (
          <path key={i} d={`M${c.x} ${c.y}h${c.w}`} />
        ))}
      </g>

      <g transform={`translate(0 ${DROP})`}>
        {/* The pages and bubbles; the first lights up when the beam finds it. */}
        {cards.map((card, i) => (
          <CardShape key={i} card={card} p={p} delay={delays[i]} />
        ))}
        <g className="lighthouse-lit" opacity={0}>
          <circle
            cx={cards[0].x}
            cy={cards[0].y}
            r={70}
            fill={ids.url('lit')}
          />
          <CardShape card={cards[0]} p={p} delay={delays[0]} lit />
          <g filter={ids.url('glow')}>
            <Sparkle
              x={cards[0].x + cards[0].w / 2}
              y={cards[0].y - cards[0].h / 2}
              size={14}
              color={p.pale}
            />
          </g>
        </g>

        {/* The beam, placed at the lantern; it sweeps, and turns in the trick. */}
        <g
          transform={`translate(${LANTERN.x} ${LANTERN.y}) rotate(${HEADING})`}
        >
          <g className="lighthouse-sweep">
            <g className="lighthouse-find">
              <path
                d={`M0 -6L${REACH} -${SPREAD}L${REACH} ${SPREAD}L0 6Z`}
                fill={ids.url('beam')}
              />
              <path
                d={`M0 -2L${REACH * 0.8} -8L${REACH * 0.8} 8L0 2Z`}
                fill={ids.url('beam')}
              />
            </g>
          </g>
        </g>

        {/* The headland, and the rocks at its foot. */}
        <path d={HEADLAND} fill={ids.url('rock')} />
        <path d={RIDGE} fill="none" {...rim(p.glow, 2, 0.45)} />
        <g fill={shade(rock, -0.15)} {...rim(p.glow, 1, 0.3)}>
          <path d={blob(652, 602, 20, 12, [0, 0.12, 0.2, 0.05, 0.1, 0.18])} />
          <path d={blob(690, 620, 14, 9, [0.1, 0, 0.18, 0.08, 0.15, 0])} />
        </g>

        {/* The lighthouse: a striped tower, its gallery, the lantern and the roof. */}
        <path
          d={band(TOWER.top, TOWER.base)}
          fill={stripe}
          {...rim(p.glow, 2, 0.6)}
        />
        <g fill={p.body[1]}>
          {[
            [292, 322],
            [350, 388],
            [428, 456],
          ].map(([top, bottom]) => (
            <path key={top} d={band(top, bottom)} />
          ))}
        </g>
        <path
          d={roundRect(951, 418, 18, 38, 8)}
          fill={p.ink}
          {...rim(p.warm, 1, 0.5)}
        />
        <circle cx={960} cy={338} r={5} fill={p.warm} opacity={0.85} />
        <path
          d={roundRect(926, 258, 68, 9, 3)}
          fill={shade(p.body[2], -0.2)}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d="M930 258V246H990V258M942 258V246M954 258V246M966 258V246M978 258V246"
          fill="none"
          stroke={p.glow}
          strokeOpacity={0.55}
          strokeWidth={1.5}
        />
        <circle
          className="bxs-pulse"
          cx={LANTERN.x}
          cy={LANTERN.y}
          r={64}
          fill={ids.url('lantern')}
        />
        <path
          d={roundRect(944, 222, 32, 26, 3)}
          fill={mix(p.warm, p.pale, 0.35)}
          filter={ids.url('glow')}
          {...rim(p.glow, 1.5, 0.7)}
        />
        <path
          d="M952 222V248M968 222V248"
          stroke={shade(p.body[2], -0.2)}
          strokeWidth={2}
        />
        <path
          d="M938 224Q960 198 982 224Z"
          fill={p.body[1]}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d="M960 206V196"
          stroke={p.glow}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={960} cy={194} r={2.5} fill={p.warm} />
      </g>
    </SceneFrame>
  );
}
