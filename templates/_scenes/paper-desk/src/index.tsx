/**
 * Paper desk: a writing desk by a window, for an assistant that works beside
 * the code you write. A laptop stands open on the desk with code on its
 * screen as abstract bars, a folded paper bird perched on its lid against
 * the window, a desk lamp on the left, and a mug and a small plant on the
 * right. The picture is square, and what the eye goes to sits in its middle
 * band, so at `fit="cover"` a panel about twice as wide as it is tall keeps
 * the laptop, the bird, the lamp and the mug. A dark palette puts the night
 * in the window, and a light one the sky by day. The paper bird is the
 * scene's hero, with no face: its trick, in a SceneButton, sends it
 * fluttering up off the lid and back. The seed writes the code and scatters
 * the stars in the window.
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
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 600;
const H = 600;

/** The desk's top, back edge to front edge, and the foot of its front. */
const DESK = { back: 372, front: 478, foot: 500, inset: 42 };

/** The window behind the desk, and the glass inside its frame. */
const WINDOW = { x: 170, y: 56, width: 260, height: 286 };
const GLASS = { x: 182, y: 68, width: 236, height: 262 };

/** The laptop's lid, as its corners: narrower at the top, tipped back. */
const LID = { left: 206, right: 394, top: 296, bottom: 432, inset: 8 };

/** Where the paper bird sits, on the lid's top edge. */
const PERCH = { x: 350, y: LID.top };

/** The night outside the window, in every dark palette. */
const OUTSIDE = ['#060a18', '#16224a'] as const;

/** A leaf's own color, which every palette's leaves start from. */
const LEAF = '#4f9d78';

const MOTION = [
  '.bxs-paper-desk .paper-desk-bird,.bxs-paper-desk .paper-desk-wing',
  '{transform-box:fill-box}',
  '.bxs-paper-desk .paper-desk-bird{transform-origin:50% 100%}',
  '.bxs-paper-desk .paper-desk-wing{transform-origin:30% 100%}',
  '[data-trick] .bxs-paper-desk .paper-desk-bird{animation:paper-desk-fly 1.4s ease-in-out}',
  '[data-trick] .bxs-paper-desk .paper-desk-wing{animation:paper-desk-flap 1.4s ease-in-out}',
  '[data-trick] .bxs-paper-desk .paper-desk-trail{animation:paper-desk-trail 1.4s ease-out}',
  '@keyframes paper-desk-fly{0%,100%{transform:translate(0,0) rotate(0)}',
  '22%{transform:translate(-10px,-56px) rotate(-8deg)}',
  '50%{transform:translate(-40px,-84px) rotate(5deg)}',
  '78%{transform:translate(-12px,-30px) rotate(-3deg)}',
  '92%{transform:translate(0,-4px) rotate(0)}}',
  '@keyframes paper-desk-flap{0%,100%{transform:rotate(0)}',
  '12%,36%,60%{transform:rotate(-38deg)}24%,48%,72%{transform:rotate(18deg)}86%{transform:rotate(-8deg)}}',
  '@keyframes paper-desk-trail{0%,15%{opacity:0}35%{opacity:1}100%{opacity:0}}',
].join('');

/**
 * What a paper edge is drawn in: the palette's glow against the night in the
 * window, and its ink against the sky by day, where a pale fold on a pale
 * sky would vanish.
 */
const edge = (p: Palette) =>
  p.dark
    ? { stroke: p.glow, strokeOpacity: 0.55 }
    : { stroke: p.ink, strokeOpacity: 0.4 };

/**
 * The paper bird, drawn from its perch at (0, 0): a body folded from two
 * facets, a tail, a neck and a beak, and a raised wing in a group of its own
 * so the trick can flap it. Lit facets are paper, shaded ones a fold darker.
 */
function PaperBird({ p }: { p: Palette }) {
  const lit = p.pale;
  const fold = shade(p.pale, -0.12);
  const deep = shade(p.pale, -0.26);
  const lines = edge(p);
  return (
    <g strokeLinejoin="round" strokeWidth={1.2} {...lines}>
      {/* The tail, sweeping up behind. */}
      <path d="M-30 0L-10 -26L-58 -30Z" fill={fold} />
      {/* The far wing, a sliver behind the body. */}
      <path d="M-6 -26L16 -24L-14 -54Z" fill={deep} />
      {/* The body: a lit facet over a shaded one, folded along the back. */}
      <path d="M-30 0L22 0L-10 -26Z" fill={fold} />
      <path d="M-10 -26L22 0L28 -20Z" fill={lit} />
      {/* The neck and the beak, pointing ahead. */}
      <path d="M18 -6L28 -20L44 -50L38 -24Z" fill={lit} />
      <path d="M44 -50L58 -46L42 -42Z" fill={fold} />
      {/* The near wing, raised, which the trick flaps. */}
      <g className="paper-desk-wing">
        <path d="M-12 -24L24 -20L2 -66Z" fill={lit} />
        <path d="M6 -22L2 -66" fill="none" stroke={deep} strokeOpacity={0.8} />
      </g>
    </g>
  );
}

export function PaperDesk(props: SceneProps) {
  const {
    seed = 1,
    label = 'A laptop on a writing desk by a window, with a folded paper bird perched on its lid, a desk lamp, a mug and a small plant.',
  } = props;
  const ids = useSceneIds('paper-desk', props.idPrefix);
  const p = paletteFor(props, 'slate');
  const wood = mix(p.body[2], p.ink, 0.35);
  const frame = mix(p.body[2], p.ink, 0.5);
  const steel = mix(p.body[1], p.field[0], 0.25);
  const leaf = mix(LEAF, p.glow, 0.2);
  const marks = p.dark ? p.pale : p.ink;

  // The code on the screen: nine lines of bars, indented and sized by the
  // seed, each bar a token in one of the palette's accents.
  const next = random(subSeed(seed, 1));
  const tones = [p.glow, p.warm, p.pale, p.body[0]];
  const code = Array.from({ length: 9 }, (_, line) => {
    const indent = line === 0 || line === 8 ? 0 : Math.floor(next() * 3);
    let x = LID.left + 24 + indent * 14;
    const tokens = 1 + Math.floor(next() * 3);
    return Array.from({ length: tokens }, () => {
      const width = n(between(next, 12, 44));
      const token = {
        x: n(x),
        width,
        color: tones[Math.floor(next() * tones.length)],
      };
      x += width + 6;
      return token;
    }).filter(token => token.x + token.width < LID.right - 22);
  });

  // Steam from the mug, each wisp on its own beat.
  const wisp = random(subSeed(seed, 2));
  const steam = [0, 1, 2].map(i => ({
    x: n(456 + i * 9 + between(wisp, -2, 2)),
    delay: n(i * 1.4 + between(wisp, 0, 0.4)),
  }));

  // The glints the bird leaves on its way up.
  const trail = [
    { x: 330, y: 262, size: 5 },
    { x: 312, y: 236, size: 4 },
    { x: 296, y: 218, size: 6 },
    { x: 322, y: 206, size: 3.5 },
  ];

  return (
    <SceneFrame
      {...props}
      name="paper-desk"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Radial
          id={ids.id('wall')}
          cy={0.45}
          stops={[
            [0, p.field[2]],
            [0.55, p.field[1]],
            [1, p.field[0]],
          ]}
        />
        <Linear
          id={ids.id('outside')}
          stops={
            p.dark
              ? [
                  [0, OUTSIDE[0]],
                  [1, OUTSIDE[1]],
                ]
              : [
                  [0, mix(p.glow, p.pale, 0.7)],
                  [1, mix(p.field[0], p.pale, 0.5)],
                ]
          }
        />
        <Linear
          id={ids.id('desk')}
          stops={[
            [0, mix(wood, p.ink, 0.25)],
            [1, shade(wood, 0.12)],
          ]}
        />
        <Linear
          id={ids.id('under')}
          stops={[
            [0, mix(wood, p.ink, 0.5)],
            [1, p.field[0]],
          ]}
        />
        <Linear
          id={ids.id('screen')}
          stops={[
            [0, mix(p.ink, p.body[2], 0.45)],
            [1, mix(p.ink, p.body[2], 0.2)],
          ]}
        />
        <Linear
          id={ids.id('metal')}
          stops={[
            [0, shade(steel, 0.25)],
            [1, shade(steel, -0.15)],
          ]}
        />
        <Linear
          id={ids.id('mug')}
          stops={[
            [0, p.body[0]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('pot')}
          stops={[
            [0, mix(p.body[1], p.warm, 0.3)],
            [1, mix(p.body[2], p.warm, 0.15)],
          ]}
        />
        <Linear
          id={ids.id('beam')}
          stops={[
            [0, p.warm, 0.42],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('screenlight')}
          stops={[
            [0, p.glow, 0.28],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('lamplight')}
          stops={[
            [0, p.warm, 0.55],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('edge')}
          r={0.71}
          stops={[
            [0.6, p.field[0], 0],
            [0.84, p.field[0], 0.75],
            [1, p.field[0]],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      {/* The wall, lit round the window and fading to the field's first
          color at every edge. */}
      <rect width={W} height={H} fill={ids.url('wall')} />

      {/* The window, with the night and its stars outside. */}
      <path
        d={roundRect(WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height, 12)}
        fill={frame}
        {...rim(p.glow, 1.5, 0.35)}
      />
      <path
        d={roundRect(GLASS.x, GLASS.y, GLASS.width, GLASS.height, 6)}
        fill={ids.url('outside')}
      />
      {p.dark ? (
        <>
          <Stars
            seed={subSeed(seed, 3)}
            count={30}
            box={{
              x: GLASS.x + 6,
              y: GLASS.y + 6,
              width: GLASS.width - 12,
              height: 220,
            }}
            palette={p}
            options={{
              r: [0.5, 1.5],
              spacing: 14,
              // Clear of the moon and of the bird on the lid.
              avoid: (x, y) =>
                (x - 226) * (x - 226) + (y - 112) * (y - 112) < 30 * 30 ||
                (x > 280 && y > 214),
            }}
          />
          <path
            d="M222 94A20 20 0 1 0 240 126A15 15 0 1 1 222 94Z"
            fill={p.pale}
            opacity={0.9}
          />
        </>
      ) : (
        <g fill={p.pale} opacity={0.9}>
          <path d="M214 150Q216 134 232 136Q240 122 256 130Q272 128 272 144Q282 148 276 158H214Q204 156 214 150Z" />
          <path d="M326 104Q330 92 342 96Q350 86 362 94Q374 94 372 106H326Q320 106 326 104Z" />
        </g>
      )}
      <g fill={frame}>
        <rect
          x={WINDOW.x + WINDOW.width / 2 - 3}
          y={GLASS.y}
          width={6}
          height={GLASS.height}
        />
        <rect x={GLASS.x} y={176} width={GLASS.width} height={6} />
      </g>
      <rect
        x={WINDOW.x - 12}
        y={WINDOW.y + WINDOW.height - 4}
        width={WINDOW.width + 24}
        height={10}
        rx={3}
        fill={shade(frame, 0.12)}
        {...rim(p.glow, 1, 0.3)}
      />

      {/* The screen's light on the wall. */}
      <ellipse
        cx={300}
        cy={370}
        rx={170}
        ry={110}
        fill={ids.url('screenlight')}
      />

      {/* The desk: its legs, its top seen from a little above, and its front. */}
      <g fill={ids.url('under')}>
        <rect x={74} y={DESK.foot - 4} width={18} height={H - DESK.foot + 4} />
        <rect x={508} y={DESK.foot - 4} width={18} height={H - DESK.foot + 4} />
      </g>
      <path
        d={`M${DESK.inset} ${DESK.back}H${W - DESK.inset}L${W - 20} ${DESK.front}H20Z`}
        fill={ids.url('desk')}
      />
      <path
        d={`M${DESK.inset} ${DESK.back}H${W - DESK.inset}`}
        stroke={p.glow}
        strokeOpacity={0.3}
        strokeWidth={1.5}
      />
      <path
        d={roundRect(20, DESK.front, W - 40, DESK.foot - DESK.front, 4)}
        fill={shade(wood, -0.22)}
      />
      <path
        d={`M20 ${DESK.front}H${W - 20}`}
        stroke={p.warm}
        strokeOpacity={0.25}
        strokeWidth={1.5}
      />

      {/* The lamp's light, falling on the desk and the notebook under it. */}
      <path
        d="M148 272L186 256L262 458H70Z"
        fill={ids.url('beam')}
        opacity={p.dark ? 0.55 : 0.4}
      />
      <ellipse
        cx={166}
        cy={452}
        rx={110}
        ry={20}
        fill={ids.url('lamplight')}
        opacity={0.6}
      />

      {/* A notebook with a pencil, lying at the front of the desk. */}
      <path
        d="M62 470L82 438H196L184 470Z"
        fill={mix(p.pale, p.body[0], 0.2)}
        transform="translate(4 4)"
        opacity={0.5}
      />
      <path
        d="M62 470L82 438H196L184 470Z"
        fill={mix(p.body[1], p.warm, 0.12)}
        {...rim(p.glow, 1, 0.35)}
      />
      <path d="M64 474L62 470H184L186 474Z" fill={p.pale} opacity={0.85} />
      <path
        d="M150 438L140 470"
        stroke={shade(p.body[1], -0.3)}
        strokeWidth={3}
      />
      <path
        d="M98 462L152 446"
        stroke={p.warm}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d="M152 446L160 444"
        stroke={p.ink}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* The lamp: a weighted base, two arms and a shade turned to the desk. */}
      <g fill={ids.url('metal')} {...rim(p.glow, 1.2, 0.4)}>
        <ellipse cx={92} cy={412} rx={36} ry={8} />
        <path d="M78 416Q78 400 92 400Q106 400 106 416Z" />
        <path d="M89 404L63 322L71 318L97 402Z" />
        <path d="M63 318L126 262L132 270L71 326Z" />
        <circle cx={67} cy={322} r={7} />
        <circle cx={129} cy={266} r={6} />
        <path d="M116 254L150 238L188 258L148 278Z" />
      </g>
      <g filter={ids.url('glow')}>
        <path d="M148 278L188 258L186 264Q170 278 150 282Z" fill={p.warm} />
      </g>
      <circle cx={170} cy={272} r={30} fill={ids.url('lamplight')} />

      {/* The plant, in its pot. */}
      <g fill={leaf}>
        <path d="M534 348C514 330 506 300 512 276C528 296 536 322 534 348Z" />
        <path d="M534 348C540 318 556 294 576 286C570 312 556 334 534 348Z" />
        <path
          d="M534 348C532 316 538 282 552 262C556 292 548 322 534 348Z"
          fill={shade(leaf, 0.15)}
        />
        <path
          d="M534 348C520 340 500 334 490 318C512 316 526 328 534 348Z"
          fill={shade(leaf, -0.15)}
        />
      </g>
      <path
        d="M512 346H556L550 392H518Z"
        fill={ids.url('pot')}
        {...rim(p.glow, 1.2, 0.4)}
      />
      <rect
        x={508}
        y={342}
        width={52}
        height={8}
        rx={3}
        fill={mix(p.body[1], p.warm, 0.4)}
      />

      {/* The mug, with its steam. */}
      {steam.map(s => (
        <path
          key={s.x}
          className="bxs-rise"
          style={{ animationDelay: `${s.delay}s` }}
          d={`M${s.x} 372Q${s.x - 7} 360 ${s.x} 348Q${s.x + 7} 336 ${s.x} 324`}
          fill="none"
          stroke={marks}
          strokeOpacity={0.3}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      <path
        d="M488 386Q508 386 508 398Q508 410 488 410"
        fill="none"
        stroke={p.body[1]}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M440 378H490V408Q490 418 480 418H450Q440 418 440 408Z"
        fill={ids.url('mug')}
        {...rim(p.glow, 1.2, 0.45)}
      />
      <ellipse
        cx={465}
        cy={378}
        rx={25}
        ry={4}
        fill={mix(p.ink, p.warm, 0.25)}
      />

      {/* The laptop: its lid with code on the screen, and its base. */}
      <path
        d={`M${LID.left} ${LID.bottom}L${LID.left + 8} ${LID.top}H${LID.right - 8}L${LID.right} ${LID.bottom}Z`}
        fill={ids.url('metal')}
        {...rim(p.glow, 1.5, 0.55)}
      />
      <path
        d={`M${LID.left + LID.inset} ${LID.bottom - 6}L${LID.left + LID.inset + 7} ${LID.top + LID.inset}H${LID.right - LID.inset - 7}L${LID.right - LID.inset} ${LID.bottom - 6}Z`}
        fill={ids.url('screen')}
      />
      {code.map((line, i) =>
        line.map(token => (
          <rect
            key={`${i}-${token.x}`}
            x={token.x}
            y={LID.top + 22 + i * 11}
            width={token.width}
            height={5}
            rx={2.5}
            fill={token.color}
            opacity={0.85}
          />
        ))
      )}
      <rect
        className="bxs-twinkle"
        x={LID.left + 24}
        y={LID.top + 22 + 9 * 11}
        width={8}
        height={6}
        rx={1}
        fill={p.glow}
      />
      <path
        d={`M${LID.left - 30} ${LID.bottom}H${LID.right + 30}L${LID.right + 40} ${LID.bottom + 8}Q${LID.right + 40} ${LID.bottom + 12} ${LID.right + 34} ${LID.bottom + 12}H${LID.left - 34}Q${LID.left - 40} ${LID.bottom + 12} ${LID.left - 40} ${LID.bottom + 8}Z`}
        fill={ids.url('metal')}
        {...rim(p.glow, 1.2, 0.45)}
      />

      {/* The paper bird on the lid, which the trick sends up and back. */}
      <g className="paper-desk-trail" opacity={0}>
        {trail.map(t => (
          <Sparkle
            key={t.x}
            x={t.x}
            y={t.y}
            size={t.size}
            color={p.dark ? p.pale : p.warm}
          />
        ))}
      </g>
      <g transform={`translate(${PERCH.x} ${PERCH.y})`}>
        <g className="paper-desk-bird">
          <PaperBird p={p} />
        </g>
      </g>

      {/* Every edge fades into the field's first color, the panel the
          scene sits in, so the picture has no seam with it. */}
      <rect width={W} height={H} fill={ids.url('edge')} />
    </SceneFrame>
  );
}
