/**
 * Reading nook: a corner to read in. An armchair stands under a floor lamp
 * between a tall arched window and a wall of books, with a cup steaming on a
 * side table, a plant by the window and a few books stacked on the floor.
 * The open book on the chair's cushion is the scene's hero: its pages glow,
 * the top one lifts as if about to turn, and small lights rise from it.
 *
 * The chair sits in the middle of the frame, so a tall box at `fit="cover"`,
 * such as a sign-in page's art panel, keeps the chair, the book and the lamp
 * and trims the window and the shelves. A dark palette puts a moon and stars
 * in the window, and a light one clouds. The seed shelves the books, picks
 * what stands among them, and places the stars or clouds and the lights.
 */
import {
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
  pick,
  rad,
  random,
  rim,
  roundRect,
  shade,
  sin,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const FLOOR = 560;

/** The window: its box, and the arch its glass and its frame share. */
const WIN = { x: 96, y: 76, width: 260, height: 394 };
const ARCH = `M${WIN.x} ${WIN.y + 130}A130 130 0 0 1 ${WIN.x + WIN.width} ${WIN.y + 130}V${WIN.y + WIN.height}H${WIN.x}Z`;

/** The bookcase, and how tall each of its shelves is. */
const CASE = { x: 852, y: 74, width: 300, height: 486 };
const SHELF = 118;

/** Where the open book lies: the foot of its spine, on the cushion. */
const BOOK = { x: 610, y: 478 };

/** The plant's own green, which every palette's leaves start from. */
const LEAF = '#4f9a6a';

const MOTION = [
  '.bxs-reading-nook .reading-nook-page{animation:reading-nook-page 7s ease-in-out infinite;',
  'transform-box:fill-box;transform-origin:0 100%}',
  '@keyframes reading-nook-page{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}',
].join('');

/** One thing standing on a shelf. */
type Item =
  | {
      kind: 'book';
      x: number;
      w: number;
      h: number;
      color: string;
      lean: number;
    }
  | { kind: 'stack'; x: number; w: number; colors: string[] }
  | { kind: 'pot'; x: number; w: number };

/** A shelf's books, from its seed: mostly upright, now and then a stack or a pot. */
function shelve(
  seed: number,
  colors: readonly string[],
  from: number,
  to: number
) {
  const next = random(seed);
  const items: Item[] = [];
  let x = from;
  let extra = false;
  while (x < to - 16) {
    const roll = next();
    if (!extra && roll > 0.86 && x + 56 < to && x > from + 30) {
      extra = true;
      if (next() > 0.5) {
        items.push({
          kind: 'stack',
          x,
          w: 52,
          colors: [pick(next, colors), pick(next, colors), pick(next, colors)],
        });
        x += 58;
      } else {
        items.push({ kind: 'pot', x, w: 34 });
        x += 42;
      }
      continue;
    }
    const w = Math.round(between(next, 14, 28));
    const h = Math.round(between(next, 58, 92));
    const prev = items[items.length - 1];
    const upright = prev?.kind === 'book' && !prev.lean ? prev : undefined;
    const lean = roll < 0.1 && x > from + 30 && upright ? -9 : 0;
    // A leaning book reaches back over this much shelf by the height where it
    // meets the upright book before it, so it stands that far on and rests there.
    if (lean && upright) {
      x += Math.round(Math.min(h, upright.h) * sin(rad(-lean))) - 3;
    }
    if (x + w > to) break;
    items.push({
      kind: 'book',
      x,
      w,
      h,
      color: pick(next, colors),
      lean,
    });
    x += w + 3;
  }
  return items;
}

/** What one shelf holds, drawn standing on the board at `y`. */
function ShelfItems({ items, y, p }: { items: Item[]; y: number; p: Palette }) {
  return (
    <g>
      {items.map((item, i) => {
        if (item.kind === 'stack') {
          return (
            <g key={i}>
              {item.colors.map((color, k) => (
                <rect
                  key={k}
                  x={item.x + k * 3}
                  y={y - 14 * (k + 1)}
                  width={item.w - k * 6}
                  height={13}
                  rx={2}
                  fill={color}
                />
              ))}
            </g>
          );
        }
        if (item.kind === 'pot') {
          const cx = item.x + item.w / 2;
          const leaf = mix(LEAF, p.glow, 0.2);
          return (
            <g key={i}>
              <path
                d={`M${cx} ${y - 24}C${cx - 22} ${y - 40} ${cx - 20} ${y - 62} ${cx - 8} ${y - 70}C${cx - 4} ${y - 54} ${cx - 2} ${y - 40} ${cx} ${y - 24}Z`}
                fill={leaf}
              />
              <path
                d={`M${cx} ${y - 24}C${cx + 22} ${y - 36} ${cx + 22} ${y - 54} ${cx + 12} ${y - 62}C${cx + 6} ${y - 50} ${cx + 2} ${y - 38} ${cx} ${y - 24}Z`}
                fill={shade(leaf, -0.18)}
              />
              <path
                d={`M${cx - 13} ${y - 26}H${cx + 13}L${cx + 10} ${y}H${cx - 10}Z`}
                fill={mix(p.warm, p.body[1], 0.35)}
              />
            </g>
          );
        }
        return (
          <g
            key={i}
            transform={
              item.lean
                ? `rotate(${item.lean} ${n(item.x + item.w)} ${y})`
                : undefined
            }
          >
            <rect
              x={item.x}
              y={n(y - item.h)}
              width={item.w}
              height={item.h}
              rx={2}
              fill={item.color}
            />
            <rect
              x={n(item.x + 3)}
              y={n(y - item.h + 9)}
              width={n(item.w - 6)}
              height={3}
              rx={1.5}
              fill={p.pale}
              opacity={0.4}
            />
            <rect
              x={n(item.x + 3)}
              y={n(y - 16)}
              width={n(item.w - 6)}
              height={2}
              rx={1}
              fill={p.pale}
              opacity={0.22}
            />
          </g>
        );
      })}
    </g>
  );
}

export function ReadingNook(props: SceneProps) {
  const p = paletteFor(props, 'night');
  const ids = useSceneIds('reading-nook', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'An armchair under a floor lamp between an arched window and shelves of books, with an open book glowing on its cushion and a cup steaming on a side table.';

  const wall = p.dark
    ? mix(p.field[1], p.body[2], 0.35)
    : mix(p.field[0], p.body[0], 0.2);
  const floor = p.dark
    ? shade(p.field[0], -0.1)
    : mix(p.field[2], p.body[2], 0.28);
  const trim = p.dark ? shade(wall, 0.25) : mix(p.pale, wall, 0.2);
  const wood = p.dark ? shade(p.body[2], -0.25) : shade(p.body[2], -0.1);
  const caseBack = p.dark ? shade(wall, -0.4) : mix(wall, p.body[2], 0.5);
  const board = p.dark ? shade(wall, 0.16) : mix(wall, p.body[2], 0.75);
  const leaf = mix(LEAF, p.glow, 0.2);
  const sky = p.dark
    ? ([p.field[0], mix(p.field[0], p.field[2], 0.7)] as const)
    : ([mix(p.body[0], p.pale, 0.55), mix(p.pale, p.warm, 0.12)] as const);
  const hill = p.dark
    ? shade(p.field[0], -0.25)
    : mix(mix(LEAF, p.pale, 0.35), p.glow, 0.15);
  const spines = [
    p.body[0],
    p.body[1],
    p.warm,
    p.glow,
    mix(p.body[0], p.pale, 0.4),
    shade(p.warm, -0.3),
    mix(p.glow, p.body[1], 0.5),
  ];

  const shelves = [0, 1, 2, 3].map(row => ({
    y: CASE.y + SHELF * (row + 1) - 8,
    items: shelve(
      subSeed(seed, 10 + row),
      spines,
      CASE.x + 14,
      CASE.x + CASE.width - 14
    ),
  }));

  const cloudNext = random(subSeed(seed, 2));
  const clouds = [0, 1].map(i => ({
    x: n(WIN.x + 70 + i * 120 + between(cloudNext, -20, 20)),
    y: n(WIN.y + 110 + i * 70 + between(cloudNext, -14, 14)),
    bumps: [0, 1, 2, 3, 4, 5, 6].map(() => n(between(cloudNext, -0.12, 0.22))),
  }));

  const lightNext = random(subSeed(seed, 3));
  const lights = [0, 1, 2, 3, 4, 5].map(i => ({
    x: n(BOOK.x - 62 + i * 25 + between(lightNext, -6, 6)),
    y: n(BOOK.y - 78 - between(lightNext, 0, 52)),
    size: n(between(lightNext, 5, 10)),
    color:
      i % 3 === 0 ? p.warm : i % 3 === 1 ? p.glow : p.dark ? p.pale : p.warm,
    delay: n(i * 0.7),
  }));

  const pageInk = mix(p.ink, p.glow, 0.35);
  const half = (side: 1 | -1) =>
    `M${BOOK.x + side * 84} ${BOOK.y - 22}` +
    `C${BOOK.x + side * 56} ${BOOK.y - 40} ${BOOK.x + side * 22} ${BOOK.y - 40} ${BOOK.x} ${BOOK.y - 26}` +
    `V${BOOK.y}` +
    `C${BOOK.x + side * 22} ${BOOK.y - 12} ${BOOK.x + side * 56} ${BOOK.y - 12} ${BOOK.x + side * 84} ${BOOK.y + 4}Z`;

  return (
    <SceneFrame
      {...props}
      name="reading-nook"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('wall')}
          stops={[
            [0, shade(wall, p.dark ? -0.18 : 0.12)],
            [1, wall],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, floor],
            [1, shade(floor, p.dark ? -0.3 : -0.12)],
          ]}
        />
        <Linear
          id={ids.id('sky')}
          stops={[
            [0, sky[0]],
            [1, sky[1]],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, p.dark ? 0.5 : 0.4],
            [0.5, p.warm, p.dark ? 0.13 : 0.12],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('cone')}
          stops={[
            [0, p.warm, p.dark ? 0.2 : 0.16],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('book')}
          stops={[
            [0, p.glow, 0.75],
            [0.45, p.glow, 0.2],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('chair')}
          stops={[
            [0, p.body[0]],
            [0.55, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('arm')}
          stops={[
            [0, mix(p.body[0], p.body[1], 0.5)],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('cushion')}
          stops={[
            [0, shade(p.body[0], 0.16)],
            [1, p.body[0]],
          ]}
        />
        <Linear
          id={ids.id('page')}
          stops={[
            [0, p.pale],
            [1, mix(p.pale, p.glow, 0.3)],
          ]}
        />
        <Linear
          id={ids.id('shade')}
          stops={[
            [0, shade(p.warm, 0.15)],
            [1, shade(p.warm, -0.22)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={6} strength={1.5} />
        <Glow id={ids.id('soft')} blur={3} strength={1.2} />
        <clipPath id={ids.id('win')}>
          <path d={ARCH} />
        </clipPath>
      </defs>

      {/* The room. */}
      <rect width={W} height={H} fill={ids.url('wall')} />
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <rect
        y={FLOOR - 12}
        width={W}
        height={12}
        fill={shade(wall, p.dark ? 0.1 : -0.1)}
      />
      <rect
        y={FLOOR - 2}
        width={W}
        height={4}
        fill={shade(wall, -0.3)}
        opacity={0.6}
      />

      {/* The window, and what is outside it. */}
      <g clipPath={ids.url('win')}>
        <rect
          x={WIN.x}
          y={WIN.y}
          width={WIN.width}
          height={WIN.height}
          fill={ids.url('sky')}
        />
        {p.dark ? (
          <g>
            <Stars
              seed={subSeed(seed, 1)}
              count={44}
              box={{ x: WIN.x, y: WIN.y, width: WIN.width, height: 300 }}
              palette={p}
              options={{
                r: [0.8, 2.2],
                spacing: 12,
                avoid: (x, y) =>
                  (x - WIN.x - 182) * (x - WIN.x - 182) +
                    (y - WIN.y - 112) * (y - WIN.y - 112) <
                  52 * 52,
              }}
            />
            <path
              d={`M${WIN.x + 196} ${WIN.y + 80}A36 36 0 1 0 ${WIN.x + 214} ${WIN.y + 134}A30 30 0 1 1 ${WIN.x + 196} ${WIN.y + 80}Z`}
              fill={p.pale}
              filter={ids.url('soft')}
            />
          </g>
        ) : (
          <g>
            {clouds.map((c, i) => (
              <g
                key={i}
                className="bxs-drift"
                style={{ animationDelay: `${i * -6}s` }}
              >
                <path
                  d={blob(c.x, c.y, 46, 16, c.bumps)}
                  fill={p.pale}
                  opacity={0.9}
                />
              </g>
            ))}
          </g>
        )}
        <path
          d={`M${WIN.x} ${WIN.y + 330}C${WIN.x + 70} ${WIN.y + 296} ${WIN.x + 150} ${WIN.y + 326} ${WIN.x + 260} ${WIN.y + 290}V${WIN.y + 394}H${WIN.x}Z`}
          fill={hill}
        />
        <path
          d={`M${WIN.x} ${WIN.y + 362}C${WIN.x + 90} ${WIN.y + 340} ${WIN.x + 180} ${WIN.y + 372} ${WIN.x + 260} ${WIN.y + 350}V${WIN.y + 394}H${WIN.x}Z`}
          fill={shade(hill, -0.2)}
        />
      </g>
      <path
        d={`M${WIN.x + 130} ${WIN.y}V${WIN.y + WIN.height}M${WIN.x} ${WIN.y + 240}H${WIN.x + WIN.width}`}
        stroke={trim}
        strokeWidth={7}
      />
      <path
        d={ARCH}
        fill="none"
        stroke={trim}
        strokeWidth={14}
        strokeLinejoin="round"
      />
      <path
        d={ARCH}
        fill="none"
        stroke={p.ink}
        strokeOpacity={p.dark ? 0 : 0.12}
        strokeWidth={1.5}
      />
      <rect
        x={WIN.x - 26}
        y={WIN.y + WIN.height}
        width={WIN.width + 52}
        height={16}
        rx={4}
        fill={shade(trim, p.dark ? 0.08 : -0.06)}
      />
      {/* The window's light across the floor. */}
      <path
        d={`M${WIN.x + 10} ${FLOOR}H${WIN.x + WIN.width - 10}L${WIN.x + WIN.width - 90} ${H}H${WIN.x - 130}Z`}
        fill={p.pale}
        opacity={p.dark ? 0.06 : 0.3}
      />

      {/* A small picture on the wall. */}
      <rect x={640} y={112} width={124} height={92} rx={4} fill={wood} />
      <rect
        x={649}
        y={121}
        width={106}
        height={74}
        rx={2}
        fill={mix(sky[0], p.pale, p.dark ? 0.12 : 0.5)}
      />
      <path
        d="M649 195L684 150L708 176L728 158L755 195Z"
        fill={mix(p.body[1], wall, 0.3)}
      />
      <circle cx={733} cy={140} r={8} fill={p.warm} opacity={0.9} />

      {/* The bookcase. */}
      <rect
        x={CASE.x}
        y={CASE.y}
        width={CASE.width}
        height={CASE.height}
        rx={8}
        fill={caseBack}
      />
      {shelves.map(({ y, items }) => (
        <g key={y}>
          <ShelfItems items={items} y={y} p={p} />
          <rect
            x={CASE.x + 8}
            y={y}
            width={CASE.width - 16}
            height={9}
            rx={2}
            fill={board}
          />
        </g>
      ))}
      <rect
        x={CASE.x}
        y={CASE.y}
        width={CASE.width}
        height={CASE.height}
        rx={8}
        fill="none"
        stroke={board}
        strokeWidth={8}
      />

      {/* The plant by the window. */}
      <g>
        {[-34, -16, 2, 20, 38].map((angle, i) => (
          <ellipse
            key={angle}
            cx={70}
            cy={466}
            rx={13}
            ry={74}
            transform={`rotate(${angle} 70 548)`}
            fill={i % 2 ? shade(leaf, -0.18) : leaf}
          />
        ))}
        <path
          d="M38 546H102L94 604Q93 610 87 610H53Q47 610 46 604Z"
          fill={mix(p.warm, p.body[1], 0.4)}
        />
        <rect
          x={34}
          y={540}
          width={72}
          height={12}
          rx={4}
          fill={mix(p.warm, p.body[1], 0.25)}
        />
      </g>

      {/* The lamp's light on the wall and down over the chair. */}
      <ellipse cx={520} cy={320} rx={330} ry={290} fill={ids.url('lamp')} />
      <path d="M446 216H566L716 566H318Z" fill={ids.url('cone')} />

      {/* The rug. */}
      <ellipse
        cx={610}
        cy={614}
        rx={350}
        ry={40}
        fill={mix(p.body[2], p.warm, p.dark ? 0.2 : 0.35)}
        opacity={p.dark ? 0.8 : 0.7}
      />
      <ellipse
        cx={610}
        cy={614}
        rx={312}
        ry={31}
        fill="none"
        stroke={p.warm}
        strokeOpacity={p.dark ? 0.4 : 0.7}
        strokeWidth={3}
        strokeDasharray="10 12"
      />
      <ellipse cx={610} cy={598} rx={176} ry={16} fill={p.ink} opacity={0.3} />

      {/* The floor lamp. */}
      <ellipse cx={440} cy={602} rx={38} ry={9} fill={wood} />
      <path
        d="M440 600V262C440 198 466 170 506 168"
        fill="none"
        stroke={wood}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <ellipse
        cx={506}
        cy={216}
        rx={58}
        ry={8}
        fill={p.warm}
        filter={ids.url('glow')}
        className="bxs-twinkle"
        style={{ animationDuration: '6s' }}
      />
      <path
        d="M470 150H542Q548 150 550 156L572 208Q574 214 568 214H444Q438 214 440 208L462 156Q464 150 470 150Z"
        fill={ids.url('shade')}
        {...rim(p.pale, 2, 0.35)}
      />

      {/* The armchair. */}
      <path
        d={roundRect(475, 292, 270, 244, 66)}
        fill={ids.url('chair')}
        {...rim(p.glow, 2, p.dark ? 0.35 : 0.2)}
      />
      <path
        d="M528 322Q610 302 692 322"
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.16}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path d={roundRect(512, 438, 196, 92, 26)} fill={ids.url('cushion')} />
      <path d={roundRect(446, 398, 86, 174, 40)} fill={ids.url('arm')} />
      <path d={roundRect(688, 398, 86, 174, 40)} fill={ids.url('arm')} />
      <path
        d="M462 420Q489 404 516 420M704 420Q731 404 758 420"
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.18}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <rect x={470} y={566} width={18} height={32} rx={6} fill={wood} />
      <rect x={732} y={566} width={18} height={32} rx={6} fill={wood} />

      {/* The open book, glowing on the cushion. */}
      <ellipse
        cx={BOOK.x}
        cy={BOOK.y - 44}
        rx={150}
        ry={110}
        fill={ids.url('book')}
        className="bxs-pulse"
      />
      <path
        d={`M${BOOK.x - 90} ${BOOK.y - 14}L${BOOK.x} ${BOOK.y - 2}L${BOOK.x + 90} ${BOOK.y - 14}V${BOOK.y + 6}L${BOOK.x} ${BOOK.y + 10}L${BOOK.x - 90} ${BOOK.y + 6}Z`}
        fill={p.dark ? p.body[2] : shade(p.body[2], -0.1)}
        {...rim(p.glow, 1.5, 0.5)}
      />
      <g filter={ids.url('glow')}>
        <path d={half(-1)} fill={ids.url('page')} />
        <path d={half(1)} fill={ids.url('page')} />
      </g>
      <path
        d={`M${BOOK.x} ${BOOK.y - 26}V${BOOK.y}`}
        stroke={pageInk}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      {[0, 1, 2].map(i => (
        <path
          key={i}
          d={
            `M${BOOK.x - 70} ${BOOK.y - 20 + i * 7}Q${BOOK.x - 42} ${BOOK.y - 33 + i * 7} ${BOOK.x - 12} ${BOOK.y - 22 + i * 7}` +
            `M${BOOK.x + 12} ${BOOK.y - 22 + i * 7}Q${BOOK.x + 42} ${BOOK.y - 33 + i * 7} ${BOOK.x + (i === 2 ? 48 : 70)} ${BOOK.y - (i === 2 ? 27 : 20) + i * 7}`
          }
          fill="none"
          stroke={pageInk}
          strokeOpacity={0.3}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ))}
      <path
        className="reading-nook-page"
        d={`M${BOOK.x} ${BOOK.y - 26}C${BOOK.x + 18} ${BOOK.y - 54} ${BOOK.x + 46} ${BOOK.y - 64} ${BOOK.x + 72} ${BOOK.y - 58}L${BOOK.x + 64} ${BOOK.y - 38}C${BOOK.x + 42} ${BOOK.y - 42} ${BOOK.x + 18} ${BOOK.y - 36} ${BOOK.x} ${BOOK.y - 20}Z`}
        fill={p.pale}
        stroke={pageInk}
        strokeOpacity={0.25}
        strokeWidth={1}
      />
      {lights.map((light, i) => (
        <g
          key={i}
          className="bxs-rise"
          style={{ animationDelay: `${light.delay}s` }}
        >
          <Sparkle
            x={light.x}
            y={light.y}
            size={light.size}
            color={light.color}
          />
        </g>
      ))}

      {/* The side table, with a cup steaming on it. */}
      <ellipse cx={846} cy={600} rx={46} ry={8} fill={wood} />
      <rect x={838} y={480} width={16} height={120} rx={5} fill={wood} />
      <rect
        x={784}
        y={468}
        width={124}
        height={14}
        rx={7}
        fill={shade(wood, p.dark ? 0.38 : 0.12)}
      />
      <path
        d="M846 436q20 2 20 13t-20 11"
        fill="none"
        stroke={p.warm}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M806 426H850V452Q850 468 834 468H822Q806 468 806 452Z"
        fill={p.warm}
        {...rim(p.pale, 1.5, 0.4)}
      />
      <ellipse cx={828} cy={427} rx={22} ry={4} fill={shade(p.warm, -0.3)} />
      {[0, 1, 2].map(i => (
        <path
          key={i}
          className="bxs-rise"
          style={{ animationDelay: `${n(i * 1.3)}s` }}
          d={`M${816 + i * 12} 414q-8 -14 0 -28q8 -14 0 -28`}
          fill="none"
          stroke={p.dark ? p.pale : p.ink}
          strokeOpacity={p.dark ? 0.55 : 0.3}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}

      {/* Books stacked on the floor. */}
      {[0, 1, 2].map(i => (
        <g key={i}>
          <rect
            x={986 - i * 7 + (i === 1 ? 12 : 0)}
            y={586 - i * 22}
            width={128 + i * 6}
            height={21}
            rx={3}
            fill={spines[(i * 2 + ((seed | 0) % 3) + 3) % spines.length]}
          />
          <rect
            x={994 - i * 7 + (i === 1 ? 12 : 0)}
            y={594 - i * 22}
            width={30}
            height={4}
            rx={2}
            fill={p.pale}
            opacity={0.4}
          />
        </g>
      ))}
    </SceneFrame>
  );
}
