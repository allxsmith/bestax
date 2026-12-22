/**
 * Tape deck: a reel-to-reel recorder, for a tool that records something and
 * plays it back. Its tape leaves one reel, loops out over the deck and comes
 * back to the other, carrying three small cards marked with arrows, the
 * requests it recorded, among scattered lights. The deck is the scene's hero,
 * with no face: at rest its reels turn slowly, its meters flicker and the
 * cards bob. Its trick, in a SceneButton, plays the tape: the reels spin
 * fast, the meters swing, the play lamp lights and the cards hop.
 *
 * It draws no field of its own, so it stands on whatever panel a page gives
 * it, as a mascot does. The seed winds the reels, turns the cards and
 * scatters the lights.
 */
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  polar,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 720;
const H = 540;

/** The deck's case. */
const DECK = { x: 190, y: 196, width: 340, height: 270 };

/** The two reels' hubs, and a reel's radius. */
const REELS = [
  { x: 280, y: 286 },
  { x: 440, y: 286 },
] as const;
const REEL = 64;

/** The tape's loop out of the deck: off the left reel, over the top, back to the right one. */
const LOOP =
  'M232 244C150 196 116 84 236 62C338 44 382 128 470 100C560 72 642 130 598 206C576 242 524 246 490 252';

/** Where each card rides the loop, and how it leans there. */
const CARDS = [
  { x: 150, y: 142, lean: -14 },
  { x: 342, y: 76, lean: 6 },
  { x: 604, y: 158, lean: 12 },
] as const;

const MOTION = [
  '.bxs-tape-deck .tape-deck-reel{animation:tape-deck-spin 9s linear infinite;',
  'transform-box:fill-box;transform-origin:center}',
  '.bxs-tape-deck .tape-deck-needle{animation:tape-deck-needle 1.3s ease-in-out infinite alternate;',
  'transform-box:fill-box;transform-origin:50% 100%}',
  '.bxs-tape-deck .tape-deck-flow{animation:tape-deck-flow 2.4s linear infinite}',
  '.bxs-tape-deck .tape-deck-hop{transform-box:fill-box;transform-origin:center}',
  '@keyframes tape-deck-spin{to{transform:rotate(360deg)}}',
  '@keyframes tape-deck-needle{0%{transform:rotate(-24deg)}100%{transform:rotate(14deg)}}',
  '@keyframes tape-deck-flow{to{stroke-dashoffset:-44}}',
  '[data-trick] .bxs-tape-deck .tape-deck-reel{animation:tape-deck-play 1.4s cubic-bezier(.3,0,.3,1)}',
  '[data-trick] .bxs-tape-deck .tape-deck-needle{animation:tape-deck-swing .35s ease-in-out 4 alternate;',
  // The resting flicker's own delay, set on each needle, would cut the swing short.
  'animation-delay:0s!important}',
  // Short enough that the last card, which starts late, lands within the trick.
  '[data-trick] .bxs-tape-deck .tape-deck-hop{animation:tape-deck-hop 1.16s ease-in-out}',
  '[data-trick] .bxs-tape-deck .tape-deck-lamp{animation:tape-deck-lamp 1.4s ease-in-out}',
  '@keyframes tape-deck-play{to{transform:rotate(1080deg)}}',
  '@keyframes tape-deck-swing{0%{transform:rotate(-30deg)}100%{transform:rotate(34deg)}}',
  '@keyframes tape-deck-hop{0%,100%{transform:translateY(0) rotate(0)}',
  '30%{transform:translateY(-18px) rotate(8deg)}60%{transform:translateY(-6px) rotate(-6deg)}}',
  '@keyframes tape-deck-lamp{0%,100%{opacity:0}15%,85%{opacity:1}}',
].join('');

/** A reel at (x, y): its flange, the tape wound on it to `pack`, and its hub, which turns. */
function Reel({
  x,
  y,
  pack,
  turn,
  p,
  fill,
  tape,
}: {
  x: number;
  y: number;
  pack: number;
  turn: number;
  p: Palette;
  fill: string;
  tape: string;
}) {
  const metal = p.dark
    ? mix(p.pale, p.body[0], 0.3)
    : mix(p.pale, p.body[1], 0.18);
  return (
    <g>
      <circle cx={x} cy={y} r={REEL} fill={fill} {...rim(p.glow, 2, 0.5)} />
      <circle cx={x} cy={y} r={pack} fill={tape} />
      <circle
        cx={x}
        cy={y}
        r={n(pack - 6)}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.14}
        strokeWidth={1.5}
      />
      <g className="tape-deck-reel">
        <circle cx={x} cy={y} r={REEL - 5} fill={metal} opacity={0.92} />
        {[0, 120, 240].map(a => {
          const [hx, hy] = polar(x, y, 36, a + turn);
          return <circle key={a} cx={n(hx)} cy={n(hy)} r={16} fill={tape} />;
        })}
        <circle cx={x} cy={y} r={15} fill={shade(metal, -0.3)} />
        {[60, 180, 300].map(a => {
          const [hx, hy] = polar(x, y, 8, a + turn);
          return <circle key={a} cx={n(hx)} cy={n(hy)} r={2.5} fill={metal} />;
        })}
      </g>
    </g>
  );
}

/** A meter at (x, y): a small window with a scale and a needle that flickers. */
function Meter({
  x,
  y,
  p,
  delay,
}: {
  x: number;
  y: number;
  p: Palette;
  delay: number;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={56}
        height={36}
        rx={6}
        fill={mix(p.pale, p.warm, 0.25)}
      />
      <path
        d={`M${x + 9} ${y + 22}A22 22 0 0 1 ${x + 47} ${y + 22}`}
        fill="none"
        stroke={p.ink}
        strokeOpacity={0.5}
        strokeWidth={2}
        strokeDasharray="3 4"
      />
      <path
        className="tape-deck-needle"
        style={{ animationDelay: `${delay}s` }}
        d={`M${x + 28} ${y + 31}V${y + 9}`}
        stroke={shade(p.warm, -0.45)}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <circle cx={x + 28} cy={y + 31} r={3.5} fill={p.ink} opacity={0.7} />
    </g>
  );
}

export function TapeDeck(props: SceneProps) {
  const p = paletteFor(props, 'night');
  const ids = useSceneIds('tape-deck', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'A reel-to-reel tape deck whose tape loops out over it, carrying three small cards marked with arrows, among scattered lights.';

  const next = random(subSeed(seed, 1));
  const turns = [n(between(next, 0, 120)), n(between(next, 0, 120))];
  const packs = [n(between(next, 44, 54)), n(between(next, 30, 40))];
  const leans = CARDS.map(c => n(c.lean + between(next, -5, 5)));

  const tape = p.warm;
  const tapeDark = mix(p.warm, p.ink, 0.62);
  const panel = p.dark ? shade(p.body[2], -0.35) : shade(p.body[2], -0.1);
  const card = p.dark ? mix(p.field[2], p.body[1], 0.45) : p.pale;
  const cardInk = p.dark ? p.pale : p.ink;
  // The scene stands on the page's own panel, so on a light one its lights
  // take a darker shade than the palette's white.
  const sky = p.dark ? p : { ...p, pale: mix(p.body[1], p.field[1], 0.3) };
  const onDeck = (x: number, y: number) =>
    (x > DECK.x - 30 && x < DECK.x + DECK.width + 30 && y > DECK.y - 30) ||
    CARDS.some(
      c => x > c.x - 70 && x < c.x + 70 && y > c.y - 52 && y < c.y + 52
    );

  return (
    <SceneFrame
      {...props}
      name="tape-deck"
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
            [0.55, p.glow, 0.08],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('body')}
          stops={[
            [0, p.body[0]],
            [0.5, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('plate')}
          stops={[
            [0, shade(panel, 0.12)],
            [1, panel],
          ]}
        />
        <Radial
          id={ids.id('flange')}
          stops={[
            [0, mix(p.body[1], p.ink, 0.55)],
            [0.8, mix(p.body[2], p.ink, 0.4)],
            [1, mix(p.body[1], p.pale, 0.15)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} strength={1.5} />
      </defs>

      <ellipse cx={360} cy={280} rx={340} ry={250} fill={ids.url('halo')} />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={30}
          box={{ x: 16, y: 16, width: W - 32, height: H - 60 }}
          palette={sky}
          options={{ r: [1.2, 3.4], avoid: onDeck, spacing: 34 }}
        />
      </g>
      <ellipse cx={360} cy={486} rx={190} ry={11} fill={p.ink} opacity={0.22} />

      {/* The tape's loop, and the cards riding it. */}
      <path
        d={LOOP}
        fill="none"
        stroke={tapeDark}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        d={LOOP}
        fill="none"
        stroke={tape}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        className="tape-deck-flow"
        d={LOOP}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.7}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="10 34"
      />
      {CARDS.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${leans[i]})`}>
          <g className="bxs-bob" style={{ animationDelay: `${n(i * -1.7)}s` }}>
            <g
              className="tape-deck-hop"
              style={{ animationDelay: `${n(i * 0.12)}s` }}
            >
              <rect
                x={-48}
                y={-30}
                width={96}
                height={60}
                rx={10}
                fill={card}
                {...rim(p.dark ? p.glow : p.ink, 2, p.dark ? 0.7 : 0.3)}
              />
              <path
                d={
                  i === 1
                    ? 'M-34 -8H-12M-18 -15L-11 -8L-18 -1M-12 10H-34M-28 3L-35 10L-28 17'
                    : i === 0
                      ? 'M-34 0H-10M-18 -8L-10 0L-18 8'
                      : 'M-10 0H-34M-26 -8L-34 0L-26 8'
                }
                fill="none"
                stroke={i === 2 ? p.warm : p.glow}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x={0}
                y={-14}
                width={34}
                height={6}
                rx={3}
                fill={cardInk}
                opacity={0.75}
              />
              <rect
                x={0}
                y={-2}
                width={24}
                height={6}
                rx={3}
                fill={cardInk}
                opacity={0.4}
              />
              <rect
                x={0}
                y={10}
                width={30}
                height={6}
                rx={3}
                fill={cardInk}
                opacity={0.4}
              />
            </g>
          </g>
        </g>
      ))}

      {/* The deck. */}
      <rect
        x={DECK.x + 34}
        y={DECK.y + DECK.height - 6}
        width={40}
        height={18}
        rx={6}
        fill={panel}
      />
      <rect
        x={DECK.x + DECK.width - 74}
        y={DECK.y + DECK.height - 6}
        width={40}
        height={18}
        rx={6}
        fill={panel}
      />
      <path
        d={roundRect(DECK.x, DECK.y, DECK.width, DECK.height, 26)}
        fill={ids.url('body')}
        {...rim(p.glow, 3)}
      />
      <path
        d={roundRect(DECK.x + 14, DECK.y + 14, DECK.width - 28, 176, 16)}
        fill={ids.url('plate')}
      />
      <path
        d={`M${DECK.x + 30} ${DECK.y + 9}H${DECK.x + 190}`}
        stroke={p.pale}
        strokeOpacity={0.3}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* The tape's path through the heads. */}
      <path
        d={`M${n(REELS[0].x - packs[0] + 4)} ${REELS[0].y + 16}L302 372H418L${n(REELS[1].x + packs[1] - 4)} ${REELS[1].y + 16}`}
        fill="none"
        stroke={tape}
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Reel
        x={REELS[0].x}
        y={REELS[0].y}
        pack={packs[0]}
        turn={turns[0]}
        p={p}
        fill={ids.url('flange')}
        tape={tapeDark}
      />
      <Reel
        x={REELS[1].x}
        y={REELS[1].y}
        pack={packs[1]}
        turn={turns[1]}
        p={p}
        fill={ids.url('flange')}
        tape={tapeDark}
      />
      <circle cx={302} cy={372} r={8} fill={mix(p.pale, p.body[0], 0.3)} />
      <circle cx={418} cy={372} r={8} fill={mix(p.pale, p.body[0], 0.3)} />
      <rect
        x={332}
        y={358}
        width={56}
        height={24}
        rx={6}
        fill={mix(p.pale, p.body[1], 0.35)}
      />
      <rect
        x={344}
        y={364}
        width={10}
        height={14}
        rx={2}
        fill={p.ink}
        opacity={0.55}
      />
      <rect
        x={366}
        y={364}
        width={10}
        height={14}
        rx={2}
        fill={p.ink}
        opacity={0.55}
      />

      {/* The controls. */}
      {[0, 1, 2].map(i => (
        <g key={i}>
          <circle
            cx={226 + i * 34}
            cy={426}
            r={12}
            fill={shade(p.body[2], -0.3)}
          />
          <circle
            cx={226 + i * 34}
            cy={424}
            r={10}
            fill={i === 0 ? p.warm : mix(p.pale, p.body[0], 0.45)}
          />
        </g>
      ))}
      <path d="M222 419L232 424L222 429Z" fill={p.ink} opacity={0.6} />
      <rect
        x={255}
        y={419}
        width={10}
        height={10}
        rx={1.5}
        fill={p.ink}
        opacity={0.45}
      />
      <path
        d="M290 419V429M298 419V429"
        stroke={p.ink}
        strokeOpacity={0.45}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={340} cy={425} r={6} fill={shade(p.body[2], -0.35)} />
      <circle
        className="tape-deck-lamp"
        cx={340}
        cy={425}
        r={6}
        fill={p.glow}
        filter={ids.url('glow')}
        opacity={0}
      />
      <Meter x={376} y={406} p={p} delay={0} />
      <Meter x={444} y={406} p={p} delay={-0.6} />
    </SceneFrame>
  );
}
