/**
 * School story: the picture over a school's news story, one for each kind of
 * story in KINDS below: a concert, a first day, a classroom garden, a book
 * fair, the library and a kite day. Nobody is in any of them.
 *
 * What a story is about sits in its picture's middle band, so a box at
 * `fit="cover"` three times as wide as it is tall still shows it. The seed
 * picks the books' colors and sizes and moves the small details.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  kindOf,
  mix,
  n,
  paletteFor,
  pick,
  random,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';
import { BERRY, CREAM, Kite, LEAF } from '../meadow-kit';

const W = 1200;
const H = 675;
/** Where a room's floor, table or shelf meets what's behind it. */
const FLOOR = 500;
const WOOD = '#b98153';

const KINDS = {
  concert:
    'A stage between drawn curtains, five music stands in a row under two spotlights and notes rising over them.',
  hooks:
    'Four small backpacks on a row of coat hooks, over a bench with rain boots under it.',
  garden:
    'A shelf of seedlings in pots under a long grow light, with a watering can at the end.',
  books:
    'A table of stacked books under a string of bunting, some of them standing open.',
  library:
    'Two bookcases on either side of a window with a low sun in it, and a reading lamp.',
  kites: 'Four kites on their strings over a field of low hills.',
} as const;

export type SchoolStoryKind = keyof typeof KINDS;

export interface SchoolStoryProps extends SceneProps {
  kind?: SchoolStoryKind;
}

interface Drawing {
  p: Palette;
  ids: SceneIds;
  seed: number;
}

/** A color as the light leaves it: itself by day, sunk into the field at night. */
const lit = (p: Palette, color: string, by = 0.42) =>
  p.dark ? mix(color, p.field[1], by) : color;

/** A wall in a pale tint of `color` by day, and a deep one at night. */
const tint = (p: Palette, color: string) =>
  p.dark ? mix(color, p.field[0], 0.76) : mix(color, '#ffffff', 0.76);

const bookColors = (p: Palette) =>
  [BERRY, p.warm, p.body[0], LEAF, p.body[1], CREAM, '#8d6bc2'].map(color =>
    lit(p, color, 0.34)
  );

/** A wall, and a floor or a table's top along the bottom. */
function Room({
  p,
  ids,
  wall,
  floor = WOOD,
}: Omit<Drawing, 'seed'> & { wall: string; floor?: string }) {
  const paint = tint(p, wall);
  const wood = lit(p, floor, 0.55);
  return (
    <>
      <defs>
        <Linear
          id={ids.id('wall')}
          stops={[
            [0, shade(paint, p.dark ? -0.12 : 0.25)],
            [1, paint],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, shade(wood, 0.12)],
            [1, shade(wood, -0.2)],
          ]}
        />
      </defs>
      <rect width={W} height={H} fill={ids.url('wall')} />
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <rect y={FLOOR} width={W} height={8} fill={shade(wood, 0.3)} />
    </>
  );
}

function Note({
  x,
  y,
  s,
  color,
  pair,
  delay,
}: {
  x: number;
  y: number;
  s: number;
  color: string;
  pair?: boolean;
  delay: number;
}) {
  return (
    <g transform={`translate(${n(x)} ${n(y)}) scale(${n(s)})`}>
      <g className="bxs-bob" style={{ animationDelay: `${n(delay)}s` }}>
        <ellipse rx={11} ry={8} transform="rotate(-20)" fill={color} />
        <path d="M9 -3V-52" stroke={color} strokeWidth={4.5} />
        {pair ? (
          <>
            <ellipse
              cx={42}
              cy={-8}
              rx={11}
              ry={8}
              transform="rotate(-20 42 -8)"
              fill={color}
            />
            <path d="M51 -11V-60" stroke={color} strokeWidth={4.5} />
            <path d="M7 -54L53 -62V-48L7 -40Z" fill={color} />
          </>
        ) : (
          <path
            d="M8 -54Q12 -40 26 -32Q34 -24 27 -10Q26 -24 8 -34Z"
            fill={color}
          />
        )}
      </g>
    </g>
  );
}

/** One side's curtain, its folds falling from the top edge. */
function Curtain({ p, x, flip }: { p: Palette; x: number; flip?: boolean }) {
  const cloth = lit(p, BERRY, 0.25);
  return (
    <g transform={flip ? `translate(${x} 0) scale(-1 1)` : undefined}>
      {[0, 1, 2, 3, 4].map(i => (
        <path
          key={i}
          d={`M${i * 48} 0H${i * 48 + 50}Q${i * 44 + 56} 300 ${i * 40 + 42} ${FLOOR + 14}Q${i * 40 + 20} ${FLOOR + 26} ${i * 40} ${FLOOR + 14}Q${i * 44 + 6} 300 ${i * 48} 0Z`}
          fill={shade(cloth, i % 2 ? -0.16 : 0.04)}
        />
      ))}
      <path
        d="M0 372Q104 404 206 366V386Q104 424 0 392Z"
        fill={lit(p, p.warm, 0.2)}
      />
    </g>
  );
}

function Concert({ p, ids, seed }: Drawing) {
  const next = random(subSeed(seed, 1));
  const metal = p.dark ? mix(p.pale, p.field[1], 0.45) : p.ink;
  const beam = p.dark ? 0.34 : 0.5;
  const notes = [350, 462, 590, 716, 838].map((x, i) => ({
    x,
    y: between(next, 196, 262) + (i % 2 ? 34 : 0),
    s: between(next, 0.95, 1.25),
    delay: between(next, 0, 4),
  }));
  return (
    <>
      <Room p={p} ids={ids} wall={p.warm} />
      <defs>
        <Linear
          id={ids.id('beam')}
          stops={[
            [0, p.dark ? p.warm : '#ffffff', beam],
            [1, p.dark ? p.warm : '#ffffff', 0],
          ]}
        />
      </defs>
      <path d={`M330 0H400L640 ${FLOOR + 40}H270Z`} fill={ids.url('beam')} />
      <path d={`M800 0H870L930 ${FLOOR + 40}H560Z`} fill={ids.url('beam')} />
      <ellipse
        cx={600}
        cy={FLOOR + 30}
        rx={330}
        ry={34}
        fill={p.warm}
        fillOpacity={0.28}
      />
      {[360, 480, 600, 720, 840].map((x, i) => {
        const y = FLOOR + 10 + (i % 2 ? 0 : 14);
        return (
          <g key={x}>
            <path
              d={`M${x} ${y - 96}V${y - 14}M${x} ${y - 20}L${x - 26} ${y}M${x} ${y - 20}L${x + 26} ${y}`}
              stroke={metal}
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
            <g transform={`rotate(-5 ${x} ${y - 120})`}>
              <rect
                x={x - 44}
                y={y - 158}
                width={88}
                height={62}
                rx={5}
                fill={metal}
              />
              <path
                d={`M${x - 36} ${y - 164}H${x - 2}V${y - 106}H${x - 36}ZM${x + 2} ${y - 164}H${x + 36}V${y - 106}H${x + 2}Z`}
                fill={lit(p, '#ffffff', 0.16)}
              />
              <path
                d={[150, 138, 126]
                  .map(
                    up =>
                      `M${x - 30} ${y - up}H${x - 8}M${x + 8} ${y - up}H${x + 30}`
                  )
                  .join('')}
                stroke={metal}
                strokeWidth={2.5}
                strokeOpacity={0.45}
              />
            </g>
          </g>
        );
      })}
      {notes.map((note, i) => (
        <Note
          key={note.x}
          {...note}
          pair={i % 2 === 0}
          color={[BERRY, p.body[1], LEAF, p.body[0], BERRY]
            .map(color => (p.dark ? shade(color, 0.42) : color))
            .at(i)!}
        />
      ))}
      <Curtain p={p} x={0} />
      <Curtain p={p} x={W} flip />
    </>
  );
}

function Backpack({
  p,
  x,
  color,
  patch,
  sway,
}: {
  p: Palette;
  x: number;
  color: string;
  patch: string;
  sway: number;
}) {
  const cloth = lit(p, color, 0.3);
  const y = 238;
  return (
    <g transform={`rotate(${n(sway)} ${x} ${y - 34})`}>
      <path
        d={`M${x - 18} ${y + 8}Q${x} ${y - 52} ${x + 18} ${y + 8}`}
        fill="none"
        stroke={shade(cloth, -0.3)}
        strokeWidth={8}
      />
      <path
        d={`M${x - 58} ${y + 60}Q${x - 58} ${y} ${x} ${y}Q${x + 58} ${y} ${x + 58} ${y + 60}V${y + 142}Q${x + 58} ${y + 158} ${x + 42} ${y + 158}H${x - 42}Q${x - 58} ${y + 158} ${x - 58} ${y + 142}Z`}
        fill={cloth}
      />
      <path
        d={`M${x - 58} ${y + 66}Q${x} ${y + 88} ${x + 58} ${y + 66}`}
        fill="none"
        stroke={shade(cloth, -0.25)}
        strokeWidth={4}
      />
      <path
        d={roundRect(x - 40, y + 94, 80, 52, 12)}
        fill={shade(cloth, 0.18)}
      />
      <path
        d={`M${x - 28} ${y + 108}H${x + 28}`}
        stroke={shade(cloth, -0.25)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y + 40} r={15} fill={lit(p, patch, 0.2)} />
    </g>
  );
}

function Hooks({ p, ids, seed }: Drawing) {
  const next = random(subSeed(seed, 2));
  const wood = lit(p, WOOD, 0.45);
  const packs = [
    { x: 330, color: BERRY, patch: p.warm },
    { x: 510, color: p.body[0], patch: CREAM },
    { x: 690, color: LEAF, patch: p.warm },
    { x: 870, color: p.warm, patch: BERRY },
  ].map(pack => ({ ...pack, sway: between(next, -4, 4) }));
  const boots = [
    { x: 388, color: p.warm },
    { x: 772, color: p.body[0] },
  ];
  return (
    <>
      <Room p={p} ids={ids} wall={p.body[0]} />
      <rect x={210} y={172} width={780} height={30} rx={8} fill={wood} />
      <rect
        x={210}
        y={196}
        width={780}
        height={6}
        rx={3}
        fill={shade(wood, -0.25)}
      />
      {packs.map(pack => (
        <g key={pack.x}>
          <path
            d={`M${pack.x} 196V214Q${pack.x} 226 ${pack.x + 12} 222`}
            fill="none"
            stroke={p.dark ? p.pale : p.ink}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <Backpack p={p} {...pack} />
        </g>
      ))}
      <rect
        x={230}
        y={430}
        width={740}
        height={24}
        rx={8}
        fill={shade(wood, 0.14)}
      />
      {[264, 594, 912].map(x => (
        <rect
          key={x}
          x={x}
          y={454}
          width={22}
          height={74}
          fill={shade(wood, -0.2)}
        />
      ))}
      {boots.flatMap(({ x, color }) =>
        [0, 48].map(dx => (
          <g key={x + dx}>
            <path
              d={`M${x + dx} 466H${x + dx + 26}V504Q${x + dx + 46} 506 ${x + dx + 44} 526H${x + dx}Z`}
              fill={lit(p, color, 0.3)}
            />
            <path
              d={`M${x + dx} 466H${x + dx + 26}V474H${x + dx}Z`}
              fill={shade(lit(p, color, 0.3), 0.35)}
            />
          </g>
        ))
      )}
    </>
  );
}

function Garden({ p, ids, seed }: Drawing) {
  const next = random(subSeed(seed, 3));
  const green = lit(p, LEAF, 0.18);
  const wood = lit(p, WOOD, 0.45);
  const pots = [270, 380, 490, 600, 710, 820].map((x, i) => ({
    x,
    tall: between(next, 54, 104),
    lean: between(next, -10, 10),
    pairs: 2 + (i % 2),
    clay: lit(p, i % 3 === 1 ? p.body[0] : '#c96f4a', 0.35),
  }));
  const SHELF = 470;
  return (
    <>
      <Room p={p} ids={ids} wall={LEAF} />
      <defs>
        <Linear
          id={ids.id('grow')}
          stops={[
            [0, p.warm, p.dark ? 0.42 : 0.5],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      <path d={`M250 178H850L930 ${SHELF}H170Z`} fill={ids.url('grow')} />
      <path
        d="M330 0V152M770 0V152"
        stroke={p.dark ? p.pale : p.ink}
        strokeOpacity={0.5}
        strokeWidth={3}
      />
      <path
        d="M262 150H838L858 178H242Z"
        fill={p.dark ? mix(p.pale, p.field[1], 0.5) : p.ink}
      />
      <rect
        x={256}
        y={174}
        width={588}
        height={10}
        rx={5}
        fill={shade(p.warm, 0.55)}
      />
      {pots.map(({ x, tall, lean, pairs, clay }) => {
        const top = SHELF - 58;
        return (
          <g key={x}>
            <path
              d={`M${x} ${top}Q${x} ${n(top - tall / 2)} ${n(x + lean)} ${n(top - tall)}`}
              fill="none"
              stroke={shade(green, -0.2)}
              strokeWidth={5}
              strokeLinecap="round"
            />
            {Array.from({ length: pairs }, (_, k) => {
              const t = (k + 1) / pairs;
              const lx = n(x + lean * t * t);
              const ly = n(top - tall * t);
              const r = n(34 - k * 5);
              return (
                <path
                  key={k}
                  d={`M${lx} ${ly}Q${n(lx - r * 0.5)} ${n(ly - r)} ${n(lx - r * 1.2)} ${n(ly - r * 0.7)}Q${n(lx - r)} ${n(ly + r * 0.2)} ${lx} ${ly}ZM${lx} ${ly}Q${n(lx + r * 0.5)} ${n(ly - r)} ${n(lx + r * 1.2)} ${n(ly - r * 0.7)}Q${n(lx + r)} ${n(ly + r * 0.2)} ${lx} ${ly}Z`}
                  fill={k % 2 ? shade(green, 0.16) : green}
                />
              );
            })}
            <path
              d={`M${x - 34} ${top + 8}H${x + 34}L${x + 25} ${SHELF}H${x - 25}Z`}
              fill={clay}
            />
            <rect
              x={x - 39}
              y={top}
              width={78}
              height={15}
              rx={5}
              fill={shade(clay, 0.18)}
            />
          </g>
        );
      })}
      {/* the watering can */}
      <g>
        <path
          d={`M946 ${SHELF - 62}L896 ${SHELF - 104}`}
          stroke={lit(p, p.body[1], 0.2)}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d={`M1012 ${SHELF - 70}Q1066 ${SHELF - 62} 1012 ${SHELF - 18}`}
          fill="none"
          stroke={lit(p, p.body[1], 0.2)}
          strokeWidth={10}
        />
        <path
          d={roundRect(938, SHELF - 86, 78, 86, 12)}
          fill={lit(p, p.body[0], 0.2)}
        />
        <path
          d={`M880 ${SHELF - 98}L904 ${SHELF - 124}`}
          stroke={lit(p, p.body[1], 0.2)}
          strokeWidth={12}
          strokeLinecap="round"
        />
      </g>
      <rect
        x={150}
        y={SHELF}
        width={900}
        height={22}
        rx={6}
        fill={shade(wood, 0.14)}
      />
      <rect
        x={150}
        y={SHELF + 16}
        width={900}
        height={8}
        rx={4}
        fill={shade(wood, -0.25)}
      />
    </>
  );
}

/** Books lying in a stack, the first at the bottom. */
function Stack({
  p,
  x,
  count,
  seed,
}: {
  p: Palette;
  x: number;
  count: number;
  seed: number;
}) {
  const next = random(seed);
  const colors = bookColors(p);
  const start = Math.floor(next() * colors.length);
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const wide = n(between(next, 128, 168));
        const left = n(x - wide / 2 + between(next, -12, 12));
        const y = FLOOR - (i + 1) * 30;
        const color = colors[(start + i) % colors.length];
        return (
          <g key={i}>
            <path d={roundRect(left, y, wide, 30, 5)} fill={color} />
            <rect
              x={n(left + wide - 15)}
              y={y + 5}
              width={15}
              height={20}
              fill={lit(p, '#fffaf0', 0.2)}
            />
            <rect
              x={n(left + 16)}
              y={y + 5}
              width={7}
              height={20}
              fill={shade(color, p.dark ? 0.3 : -0.2)}
            />
          </g>
        );
      })}
    </g>
  );
}

function OpenBook({ p, x, color }: { p: Palette; x: number; color: string }) {
  const y = FLOOR;
  const cover = lit(p, color, 0.3);
  return (
    <g>
      <path
        d={`M${x} ${y - 132}L${x - 76} ${y - 116}V${y}H${x + 76}V${y - 116}Z`}
        fill={cover}
      />
      <path
        d={`M${x} ${y - 132}L${x + 76} ${y - 116}V${y}H${x}Z`}
        fill={shade(cover, -0.16)}
      />
      <circle cx={x - 38} cy={y - 66} r={19} fill={lit(p, p.warm, 0.15)} />
      <path
        d={`M${x - 58} ${y - 28}H${x - 18}`}
        stroke={lit(p, '#ffffff', 0.2)}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </g>
  );
}

function Books({ p, ids, seed }: Drawing) {
  const flags = [BERRY, p.warm, p.body[0], LEAF];
  return (
    <>
      <Room p={p} ids={ids} wall={BERRY} />
      <path
        d="M0 150Q300 236 600 176Q900 236 1200 150"
        fill="none"
        stroke={p.dark ? p.pale : p.ink}
        strokeOpacity={0.5}
        strokeWidth={3}
      />
      {Array.from({ length: 14 }, (_, i) => {
        const x = 46 + i * 85;
        // The string's height there: two dips, meeting in the middle.
        const t = (x % 600) / 600;
        const [a, b] = x < 600 ? [150, 176] : [176, 150];
        const y = (1 - t) * (1 - t) * a + 2 * t * (1 - t) * 236 + t * t * b;
        return (
          <path
            key={i}
            d={`M${x - 25} ${n(y - 1)}H${x + 25}L${x} ${n(y + 50)}Z`}
            fill={lit(p, flags[i % 4], 0.25)}
          />
        );
      })}
      <OpenBook p={p} x={390} color={p.body[0]} />
      <OpenBook p={p} x={800} color={LEAF} />
      <Stack p={p} x={214} count={4} seed={subSeed(seed, 11)} />
      <Stack p={p} x={595} count={6} seed={subSeed(seed, 12)} />
      <Stack p={p} x={985} count={5} seed={subSeed(seed, 13)} />
    </>
  );
}

function Bookcase({ p, x, seed }: { p: Palette; x: number; seed: number }) {
  const next = random(seed);
  const wood = lit(p, WOOD, 0.45);
  const colors = bookColors(p);
  const rows = [118, 246, 374];
  return (
    <g>
      <rect x={x} y={92} width={350} height={436} rx={8} fill={wood} />
      {rows.map(top => {
        const books: {
          left: number;
          wide: number;
          tall: number;
          color: string;
        }[] = [];
        let left = x + 24;
        while (left < x + 292) {
          const wide = Math.round(between(next, 18, 34));
          books.push({
            left,
            wide,
            tall: Math.round(between(next, 72, 100)),
            color: pick(next, colors),
          });
          left += wide + 3;
        }
        return (
          <g key={top}>
            <rect
              x={x + 16}
              y={top}
              width={318}
              height={112}
              fill={shade(wood, p.dark ? -0.45 : -0.35)}
            />
            {books.map(book => (
              <g key={book.left}>
                <rect
                  x={book.left}
                  y={top + 112 - book.tall}
                  width={book.wide}
                  height={book.tall}
                  rx={3}
                  fill={book.color}
                />
                <rect
                  x={book.left}
                  y={top + 126 - book.tall}
                  width={book.wide}
                  height={5}
                  fill="#ffffff"
                  fillOpacity={p.dark ? 0.2 : 0.45}
                />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

function Library({ p, ids, seed }: Drawing) {
  const frame = lit(p, '#ffffff', 0.4);
  const lamp = p.dark ? p.pale : p.ink;
  return (
    <>
      <Room p={p} ids={ids} wall={p.body[1]} />
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={[
            [0, p.dark ? p.field[1] : mix(p.body[0], '#ffffff', 0.5)],
            [1, p.dark ? p.field[2] : mix(p.warm, '#ffffff', 0.55)],
          ]}
        />
        <Radial
          id={ids.id('shine')}
          stops={[
            [0, p.warm, 0.6],
            [1, p.warm, 0],
          ]}
        />
        <clipPath id={ids.id('pane')}>
          <rect x={490} y={140} width={220} height={250} rx={6} />
        </clipPath>
      </defs>
      <rect
        x={490}
        y={140}
        width={220}
        height={250}
        rx={6}
        fill={ids.url('sky')}
      />
      <g clipPath={ids.url('pane')}>
        <circle cx={570} cy={312} r={110} fill={ids.url('shine')} />
        <circle cx={570} cy={312} r={36} fill={p.warm} />
        <path
          d="M480 340Q560 306 640 340Q690 322 730 336V400H480Z"
          fill={lit(p, LEAF, 0.5)}
        />
      </g>
      <rect
        x={490}
        y={140}
        width={220}
        height={250}
        rx={6}
        fill="none"
        stroke={frame}
        strokeWidth={14}
      />
      <path d="M600 140V390M490 262H710" stroke={frame} strokeWidth={8} />
      <rect x={474} y={388} width={252} height={16} rx={5} fill={frame} />
      <Bookcase p={p} x={92} seed={subSeed(seed, 21)} />
      <Bookcase p={p} x={758} seed={subSeed(seed, 22)} />
      {/* the reading lamp, beside the window */}
      <circle cx={682} cy={360} r={96} fill={ids.url('shine')} />
      <path
        d={`M682 356V${FLOOR + 26}M652 ${FLOOR + 28}H712`}
        stroke={lamp}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path d="M660 306H704L728 362H636Z" fill={lit(p, BERRY, 0.15)} />
    </>
  );
}

function Kites({ p, ids, seed }: Drawing) {
  const next = random(subSeed(seed, 5));
  const grass = lit(p, LEAF, 0.5);
  const string = p.dark ? p.pale : p.ink;
  const spar = p.dark ? mix('#ffffff', p.field[1], 0.4) : '#ffffff';
  const kites = [
    { x: 250, y: 296, w: 92, color: p.warm, bow: BERRY, sx: 70, tilt: -8 },
    { x: 500, y: 232, w: 124, color: BERRY, bow: p.warm, sx: 330, tilt: -14 },
    { x: 768, y: 278, w: 98, color: LEAF, bow: p.warm, sx: 620, tilt: 6 },
    {
      x: 1000,
      y: 230,
      w: 108,
      color: p.body[0],
      bow: BERRY,
      sx: 880,
      tilt: 12,
    },
  ].map(kite => ({ ...kite, delay: n(between(next, 0, 5)) }));
  return (
    <>
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, 0.5],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      {p.dark ? (
        <Stars
          seed={subSeed(seed, 6)}
          count={60}
          box={{ x: 0, y: 0, width: W, height: 400 }}
          palette={p}
        />
      ) : (
        <circle cx={640} cy={450} r={260} fill={ids.url('sun')} />
      )}
      <path
        d="M0 480Q220 400 460 468T900 446T1200 470V675H0Z"
        fill={mix(grass, p.field[1], 0.5)}
      />
      {kites.map(kite => (
        <Kite
          key={kite.x}
          {...kite}
          spar={spar}
          string={string}
          sy={H}
          className="bxs-bob"
        />
      ))}
      <path d="M0 548Q300 490 640 538T1200 520V675H0Z" fill={grass} />
      <Sparkle
        x={628}
        y={186}
        size={9}
        color={p.glow}
        className="bxs-twinkle"
        delay={0.6}
      />
      <Sparkle
        x={884}
        y={352}
        size={7}
        color={p.warm}
        className="bxs-twinkle"
        delay={2.1}
      />
    </>
  );
}

const DRAWINGS = {
  concert: Concert,
  hooks: Hooks,
  garden: Garden,
  books: Books,
  library: Library,
  kites: Kites,
} satisfies Record<SchoolStoryKind, (drawing: Drawing) => unknown>;

export function SchoolStory(props: SchoolStoryProps) {
  const kind = kindOf(KINDS, props.kind);
  const p = paletteFor(props, 'day');
  const ids = useSceneIds('school-story', props.idPrefix);
  const Picture = DRAWINGS[kind];
  return (
    <SceneFrame
      {...props}
      name="school-story"
      width={W}
      height={H}
      label={props.label ?? KINDS[kind]}
    >
      <Picture p={p} ids={ids} seed={props.seed ?? 1} />
    </SceneFrame>
  );
}
