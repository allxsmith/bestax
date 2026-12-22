/**
 * Home room: a room of a home, seen straight on, for a listing's photos or a
 * hotel's rooms. Three kinds, by the `kind` prop: a living room (the
 * default), a kitchen and a bedroom. Each has a window on the day outside,
 * or on an evening with the first stars when the palette is dark, a wooden
 * floor and its own furniture, kept to the middle of the frame so a 4:3 or
 * 16:9 crop at fit="cover" keeps the room. Three to two, as a room's photo
 * is. At rest the lamps glow softly and the clouds drift past the window.
 * The seed picks the fabrics, the picture on the wall, the clouds and the
 * hills outside, and the bedroom's bed: a double at an odd seed, a single at
 * an even one.
 */
import {
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  blob,
  kindOf,
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 900;
const H = 600;
const FLOOR = 450;
const LEAF = '#4fae7b';
const WOOD = '#c8925c';

/** What each kind shows, its default label, in block.json's order. */
const KINDS = {
  living:
    'A living room: a sofa with cushions under a framed picture, a tall window, a floor lamp, a potted plant and a rug on a wooden floor.',
  kitchen:
    'A kitchen: an island with stools under pendant lamps, cabinets either side of a window, a counter along the wall and a bowl of fruit.',
  bedroom:
    'A bedroom: a made bed between two bedside lamps, a framed picture over the headboard, a window with curtains and a rug.',
} as const;

export type HomeRoomKind = keyof typeof KINDS;

export interface HomeRoomProps extends SceneProps {
  kind?: HomeRoomKind;
}

const MOTION = [
  '.bxs-home-room .home-room-breathe{animation:home-room-breathe 5s ease-in-out infinite}',
  '@keyframes home-room-breathe{0%,100%{opacity:1}50%{opacity:.7}}',
].join('');

/** The colors every kind paints with, from the palette. */
interface Paints {
  p: Palette;
  ids: SceneIds;
  /** Window frames, picture mounts and white things, dimmed on a dark palette. */
  paper: string;
  wood: string;
  woodDark: string;
  fabric: string;
  fabricLit: string;
  accent: string;
  leaf: string;
  metal: string;
}

function Window({
  x,
  y,
  w,
  h,
  c,
  seed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  c: Paints;
  seed: number;
}) {
  const { p, ids, paper } = c;
  const dark = p.dark;
  const next = random(subSeed(seed, 20));
  const hills: Point[] = [];
  for (let k = 0; k <= 5; k++) {
    hills.push([
      n(x - 10 + ((w + 20) * k) / 5),
      n(y + h * 0.74 - between(next, 0, h * 0.12)),
    ]);
  }
  const near: Point[] = [];
  for (let k = 0; k <= 4; k++) {
    near.push([
      n(x - 10 + ((w + 20) * k) / 4),
      n(y + h * 0.86 - between(next, 0, h * 0.06)),
    ]);
  }
  const sun = {
    x: n(x + w * 0.7),
    y: n(y + h * (dark ? 0.22 : 0.26)),
    r: dark ? 12 : 15,
  };
  const cloudY = n(y + h * between(next, 0.14, 0.3));
  const cloudX = n(x + w * between(next, 0.2, 0.4));
  const bumps = [0, 1, 2, 3, 4, 5, 6, 7].map(() =>
    n(between(next, -0.1, 0.16))
  );
  return (
    <g>
      <defs>
        <clipPath id={ids.id('glass')}>
          <rect x={x} y={y} width={w} height={h} rx={3} />
        </clipPath>
      </defs>
      <path
        d={roundRect(x - 12, y - 12, w + 24, h + 24, 8)}
        fill={paper}
        {...rim(p.glow, 2, 0.45)}
      />
      <g clipPath={ids.url('glass')}>
        <rect x={x} y={y} width={w} height={h} fill={ids.url('sky')} />
        {dark ? (
          <Stars
            seed={subSeed(seed, 21)}
            count={9}
            box={{ x, y, width: w, height: n(h * 0.5) }}
            palette={p}
            options={{ r: [0.6, 1.4], spacing: 14 }}
          />
        ) : (
          <g className="bxs-drift">
            <path
              d={blob(cloudX, cloudY, n(w * 0.22), n(w * 0.07), bumps)}
              fill={p.pale}
              opacity={0.95}
            />
          </g>
        )}
        <circle cx={sun.x} cy={sun.y} r={52} fill={ids.url('sun')} />
        <circle
          cx={sun.x}
          cy={sun.y}
          r={sun.r}
          fill={mix(p.warm, p.pale, dark ? 0.75 : 0.45)}
        />
        <path
          d={`${smooth(hills)}L${x + w + 10} ${y + h}L${x - 10} ${y + h}Z`}
          fill={
            dark
              ? mix(LEAF, p.ink, 0.6)
              : mix(mix(LEAF, p.glow, 0.2), p.pale, 0.45)
          }
        />
        <path
          d={`${smooth(near)}L${x + w + 10} ${y + h}L${x - 10} ${y + h}Z`}
          fill={
            dark
              ? mix(LEAF, p.ink, 0.5)
              : mix(mix(LEAF, p.glow, 0.15), p.pale, 0.2)
          }
        />
      </g>
      <path
        d={`M${n(x + w / 2)} ${y}V${y + h}M${x} ${n(y + h * 0.42)}H${x + w}`}
        stroke={paper}
        strokeWidth={7}
      />
      <path
        d={roundRect(x - 20, y + h + 10, w + 40, 12, 4)}
        fill={paper}
        {...rim(p.glow, 1.5, 0.35)}
      />
    </g>
  );
}

/** A framed picture: a seeded sun over hills, or a ring and a wave. */
function Picture({
  x,
  y,
  w,
  h,
  c,
  seed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  c: Paints;
  seed: number;
}) {
  const { p, paper, accent, fabric } = c;
  const next = random(subSeed(seed, 30));
  const art = pick(next, [0, 1]);
  const inner = { x: x + 14, y: y + 14, w: w - 28, h: h - 28 };
  const cx = n(inner.x + inner.w * between(next, 0.28, 0.4));
  const cy = n(inner.y + inner.h * 0.42);
  const r = n(inner.h * 0.24);
  const ground = mix(fabric, p.pale, p.dark ? 0.2 : 0.35);
  return (
    <g>
      <path
        d={roundRect(x, y, w, h, 4)}
        fill={c.woodDark}
        {...rim(p.glow, 1.5, 0.4)}
      />
      <rect
        x={inner.x}
        y={inner.y}
        width={inner.w}
        height={inner.h}
        fill={paper}
      />
      {art === 0 ? (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={accent} />
          <path
            d={`M${inner.x} ${n(inner.y + inner.h * 0.8)}Q${n(inner.x + inner.w * 0.4)} ${n(inner.y + inner.h * 0.5)} ${n(inner.x + inner.w * 0.7)} ${n(inner.y + inner.h * 0.68)}T${inner.x + inner.w} ${n(inner.y + inner.h * 0.6)}V${inner.y + inner.h}H${inner.x}Z`}
            fill={ground}
          />
        </g>
      ) : (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={ground} />
          <path
            d={`M${n(inner.x + inner.w * 0.18)} ${n(inner.y + inner.h * 0.7)}Q${n(inner.x + inner.w * 0.42)} ${n(inner.y + inner.h * 0.2)} ${n(inner.x + inner.w * 0.6)} ${n(inner.y + inner.h * 0.55)}T${n(inner.x + inner.w * 0.86)} ${n(inner.y + inner.h * 0.36)}`}
            fill="none"
            stroke={accent}
            strokeWidth={7}
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

/** A lamp's shade with its glow, the shade's base at (x, y). */
function Shade({ x, y, w, c }: { x: number; y: number; w: number; c: Paints }) {
  const { p, ids } = c;
  const h = n(w * 0.6);
  return (
    <g>
      <circle
        cx={x}
        cy={n(y - h / 2)}
        r={n(w * (p.dark ? 1.9 : 1.2))}
        fill={ids.url('lamp')}
        className="home-room-breathe"
      />
      <path
        d={`M${n(x - w * 0.32)} ${n(y - h)}H${n(x + w * 0.32)}L${n(x + w / 2)} ${y}H${n(x - w / 2)}Z`}
        fill={ids.url('shade')}
        {...rim(p.pale, 1, 0.5)}
      />
      <path
        d={`M${n(x - w / 2)} ${y}H${n(x + w / 2)}`}
        stroke={p.warm}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

function Plant({
  x,
  base,
  c,
  seed,
}: {
  x: number;
  base: number;
  c: Paints;
  seed: number;
}) {
  const { p, leaf } = c;
  const next = random(subSeed(seed, 40));
  const pot = mix(p.warm, '#c75b39', 0.55);
  const leaves = [-62, -40, -20, -4, 12, 30, 52].map(angle => {
    const a = angle + between(next, -6, 6);
    const len = between(next, 90, 130);
    const tipX = n(x + a * 0.7);
    const tipY = n(base - 56 - len + Math.abs(a) * 0.5);
    return { tipX, tipY, a };
  });
  return (
    <g>
      <ellipse
        cx={x}
        cy={base + 2}
        rx={34}
        ry={6}
        fill={p.ink}
        opacity={0.14}
      />
      {leaves.map(({ tipX, tipY, a }, i) => (
        <path
          key={i}
          d={`M${x} ${base - 50}Q${n(x + a * 0.2 - 14)} ${n((base - 50 + tipY) / 2)} ${tipX} ${tipY}Q${n(x + a * 0.6 + 14)} ${n((base - 50 + tipY) / 2 + 10)} ${x} ${base - 50}Z`}
          fill={i % 2 ? leaf : mix(leaf, p.pale, p.dark ? 0.08 : 0.18)}
        />
      ))}
      <path
        d={`M${x - 26} ${base - 54}H${x + 26}L${x + 20} ${base}H${x - 20}Z`}
        fill={pot}
      />
      <path
        d={roundRect(x - 29, base - 58, 58, 10, 3)}
        fill={mix(pot, p.pale, 0.2)}
      />
    </g>
  );
}

function Living({ c, seed }: { c: Paints; seed: number }) {
  const { p, ids, fabric, fabricLit, accent, wood, metal } = c;
  return (
    <g>
      <Window x={662} y={82} w={150} h={268} c={c} seed={seed} />
      <Picture x={262} y={112} w={200} h={136} c={c} seed={seed} />

      {/* The floor lamp, left of the sofa. */}
      <ellipse cx={120} cy={474} rx={40} ry={7} fill={p.ink} opacity={0.16} />
      <path d={roundRect(96, 462, 48, 10, 5)} fill={metal} />
      <path
        d="M120 466V210"
        stroke={metal}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Shade x={120} y={214} w={86} c={c} />

      {/* The sofa. */}
      <ellipse cx={380} cy={478} rx={220} ry={12} fill={p.ink} opacity={0.18} />
      <path d={roundRect(208, 286, 344, 112, 26)} fill={fabric} />
      <path d={roundRect(228, 300, 146, 86, 20)} fill={fabricLit} />
      <path d={roundRect(386, 300, 146, 86, 20)} fill={fabricLit} />
      <path d={roundRect(204, 378, 352, 70, 18)} fill={ids.url('seat')} />
      <path
        d={roundRect(180, 340, 56, 122, 24)}
        fill={fabric}
        {...rim(p.pale, 1.5, 0.3)}
      />
      <path
        d={roundRect(524, 340, 56, 122, 24)}
        fill={fabric}
        {...rim(p.pale, 1.5, 0.3)}
      />
      <path
        d={roundRect(216, 446, 328, 16, 6)}
        fill={mix(fabric, p.ink, 0.25)}
      />
      <path
        d="M226 462V476M534 462V476"
        stroke={wood}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path
        d={roundRect(244, 340, 70, 54, 14)}
        fill={accent}
        transform="rotate(-10 279 367)"
      />
      <path
        d={roundRect(448, 342, 66, 52, 14)}
        fill={mix(accent, p.pale, 0.3)}
        transform="rotate(8 481 368)"
      />

      <Plant x={616} base={466} c={c} seed={seed} />
    </g>
  );
}

function Kitchen({ c, seed }: { c: Paints; seed: number }) {
  const { p, ids, wood, woodDark, paper, accent, metal } = c;
  const next = random(subSeed(seed, 50));
  const cabinet = c.fabric;
  const cabinetLit = c.fabricLit;
  const fruit = [
    p.warm,
    mix(p.warm, '#e0533a', 0.5),
    mix(LEAF, p.glow, 0.2),
    mix(p.warm, p.pale, 0.2),
  ];
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const uppers = [
    [118, 3],
    [562, 3],
  ];
  return (
    <g>
      {/* Upper cabinets either side of the window. */}
      {uppers.map(([x0, count]) =>
        [0, 1, 2].slice(0, count).map(k => {
          const x = x0 + k * 74;
          return (
            <g key={`${x0}-${k}`}>
              <path d={roundRect(x, 70, 70, 140, 5)} fill={cabinet} />
              <path d={roundRect(x + 8, 78, 54, 124, 3)} fill={cabinetLit} />
              <path
                d={`M${k % 2 ? x + 14 : x + 56} 172V190`}
                stroke={metal}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </g>
          );
        })
      )}
      <Window x={380} y={86} w={140} h={130} c={c} seed={seed} />

      {/* The counter along the wall: a backsplash, the worktop, a tap and the cupboards under it. */}
      <rect
        x={60}
        y={240}
        width={780}
        height={64}
        fill={
          p.dark ? mix(p.field[2], p.body[2], 0.4) : mix(paper, p.glow, 0.12)
        }
        opacity={0.7}
      />
      <path
        d="M60 272H840"
        stroke={p.ink}
        strokeOpacity={0.06}
        strokeWidth={2}
      />
      <path
        d={roundRect(54, 300, 792, 14, 4)}
        fill={ids.url('worktop')}
        {...rim(p.pale, 1.2, 0.4)}
      />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => {
        const x = 64 + k * 77.6;
        return (
          <g key={k}>
            <path d={roundRect(n(x), 318, 73.6, 124, 4)} fill={cabinet} />
            <path
              d={`M${n(x + 8)} 334H${n(x + 66)}`}
              stroke={metal}
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <path
        d="M432 300V262Q432 248 446 248H462Q474 248 474 262V268"
        fill="none"
        stroke={metal}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d={roundRect(184, 276, 44, 26, 8)}
        fill={accent}
        {...rim(p.pale, 1, 0.4)}
      />
      <path
        d="M228 284Q240 284 240 296"
        fill="none"
        stroke={accent}
        strokeWidth={4}
        strokeLinecap="round"
      />

      {/* Pendant lamps over the island. */}
      {[352, 547].map(x => (
        <g key={x}>
          <path d={`M${x} 0V226`} stroke={metal} strokeWidth={2.5} />
          <Shade x={x} y={262} w={64} c={c} />
        </g>
      ))}

      {/* The island, its worktop and the bowl of fruit on it. */}
      <ellipse cx={450} cy={524} rx={270} ry={12} fill={p.ink} opacity={0.18} />
      <path d={roundRect(214, 396, 472, 124, 6)} fill={ids.url('island')} />
      {[0, 1, 2, 3].map(k => (
        <path
          key={k}
          d={roundRect(230 + k * 112, 412, 104, 94, 4)}
          fill="none"
          stroke={mix(woodDark, p.pale, 0.1)}
          strokeOpacity={0.35}
          strokeWidth={3}
        />
      ))}
      <path
        d={roundRect(196, 382, 508, 18, 5)}
        fill={ids.url('worktop')}
        {...rim(p.pale, 1.5, 0.45)}
      />
      {order.map((f, k) => (
        <circle
          key={k}
          cx={k === 3 ? 450 : 424 + k * 26}
          cy={k === 3 ? 334 : 354}
          r={k === 3 ? 13 : 14}
          fill={fruit[f]}
          {...rim(p.pale, 1, 0.35)}
        />
      ))}
      <path
        d="M396 360H504Q500 384 450 384Q400 384 396 360Z"
        fill={paper}
        {...rim(p.glow, 1.5, 0.45)}
      />

      {/* Stools in front of it. */}
      {[300, 450, 600].map(x => (
        <g key={x}>
          <ellipse cx={x} cy={544} rx={30} ry={5} fill={p.ink} opacity={0.18} />
          <path
            d={`M${x - 18} 452L${x - 24} 540M${x + 18} 452L${x + 24} 540M${x - 21} 504H${x + 21}`}
            stroke={wood}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={roundRect(x - 32, 436, 64, 18, 9)}
            fill={accent}
            {...rim(p.pale, 1.2, 0.4)}
          />
        </g>
      ))}
    </g>
  );
}

function Bedroom({ c, seed }: { c: Paints; seed: number }) {
  const { p, ids, wood, woodDark, fabric, fabricLit, accent, paper, metal } = c;
  // A double at an odd seed, a single at an even one.
  const double = (seed | 0) % 2 !== 0;
  const cx = 390;
  const bw = double ? 300 : 190;
  const left = cx - bw / 2;
  const right = cx + bw / 2;
  const curtain = p.dark ? mix(accent, p.ink, 0.3) : mix(accent, p.pale, 0.25);
  return (
    <g>
      {/* The window and its curtains. */}
      <Window x={680} y={96} w={136} h={232} c={c} seed={seed} />
      <path
        d="M644 74H852"
        stroke={metal}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {[
        [648, 1],
        [848, -1],
      ].map(([x, dir]) => (
        <path
          key={x}
          d={`M${x} 74H${x + dir * 34}Q${x + dir * 26} 220 ${x + dir * 40} 370H${x}Z`}
          fill={curtain}
          {...rim(p.pale, 1.2, 0.3)}
        />
      ))}

      <Picture x={cx - 84} y={110} w={168} h={110} c={c} seed={seed} />

      {/* The bedside tables and their lamps. */}
      {[left - 66, right + 66].map(x => (
        <g key={x}>
          <ellipse cx={x} cy={470} rx={48} ry={7} fill={p.ink} opacity={0.16} />
          <path d={roundRect(x - 42, 372, 84, 92, 6)} fill={wood} />
          <path
            d={`M${x - 34} 412H${x + 34}`}
            stroke={woodDark}
            strokeWidth={3}
          />
          <path
            d={`M${x - 8} 392H${x + 8}`}
            stroke={metal}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <path
            d={roundRect(x - 46, 364, 92, 12, 4)}
            fill={mix(wood, p.pale, 0.15)}
          />
          <path
            d={`M${x - 12} 364L${x - 8} 344H${x + 8}L${x + 12} 364Z`}
            fill={metal}
          />
          <path d={`M${x} 344V316`} stroke={metal} strokeWidth={4} />
          <Shade x={x} y={318} w={54} c={c} />
        </g>
      ))}

      {/* The bed: headboard, pillows, the cover and a throw across its foot. */}
      <ellipse
        cx={cx}
        cy={532}
        rx={n(bw / 2 + 44)}
        ry={12}
        fill={p.ink}
        opacity={0.14}
      />
      <path
        d={roundRect(left - 14, 238, bw + 28, 180, 26)}
        fill={ids.url('headboard')}
        {...rim(p.pale, 1.5, 0.35)}
      />
      <path
        d={roundRect(left + 4, 256, bw - 8, 140, 18)}
        fill={mix(woodDark, p.pale, 0.08)}
        opacity={0.35}
      />
      {(double ? [left + 18, cx + 8] : [left + 22]).map(x => (
        <path
          key={x}
          d={roundRect(x, 328, double ? bw / 2 - 26 : bw - 44, 44, 18)}
          fill={paper}
          {...rim(p.glow, 1, 0.3)}
        />
      ))}
      <path
        d={`M${left} 360H${right}L${right + 34} 488H${left - 34}Z`}
        fill={ids.url('cover')}
      />
      <path
        d={`M${left} 360H${right}L${right + 8} 392H${left - 8}Z`}
        fill={paper}
        opacity={0.9}
      />
      <path
        d={`M${left - 22} 440H${right + 22}L${right + 30} 470H${left - 30}Z`}
        fill={accent}
      />
      <path
        d={roundRect(left - 34, 486, bw + 68, 26, 6)}
        fill={mix(fabric, p.ink, 0.2)}
      />
      <path
        d={`M${left - 24} 512V528M${right + 24} 512V528`}
        stroke={woodDark}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path
        d={`M${left - 34} 487H${right + 34}`}
        stroke={fabricLit}
        strokeWidth={2}
        strokeOpacity={0.6}
      />
    </g>
  );
}

export function HomeRoom(props: HomeRoomProps) {
  const { seed = 1 } = props;
  const kind = kindOf(KINDS, props.kind);
  const label = props.label ?? KINDS[kind];
  const ids = useSceneIds('home-room', props.idPrefix);
  const p: Palette = paletteFor(props, 'day');
  const dark = p.dark;
  const next = random(subSeed(seed, 1));

  const wallTop = dark
    ? mix(p.field[1], p.body[2], 0.45)
    : mix(p.field[1], p.warm, 0.08);
  const wallLow = dark
    ? mix(p.field[2], p.body[1], 0.3)
    : mix(p.field[2], p.warm, 0.16);
  const floorTop = dark
    ? mix(mix(WOOD, p.warm, 0.2), p.field[1], 0.62)
    : mix(mix(WOOD, p.warm, 0.2), p.pale, 0.42);
  const floorLow = dark
    ? mix(mix(WOOD, p.warm, 0.2), p.field[0], 0.7)
    : mix(mix(WOOD, p.warm, 0.2), p.pale, 0.12);
  const wood = dark
    ? mix(mix(WOOD, p.warm, 0.2), p.ink, 0.55)
    : mix(mix(WOOD, p.warm, 0.2), p.ink, 0.3);
  const fabrics = [
    p.body[1],
    mix(p.glow, p.body[1], 0.3),
    mix(p.body[0], p.glow, 0.5),
  ];
  const fabric0 = pick(next, fabrics);
  const fabric = dark ? mix(fabric0, p.ink, 0.35) : fabric0;
  const accents = [p.warm, mix(p.warm, p.glow, 0.35), mix(p.glow, p.pale, 0.2)];
  const accent0 = pick(next, accents);
  const c: Paints = {
    p,
    ids,
    paper: dark ? mix(p.pale, p.field[1], 0.45) : p.pale,
    wood,
    woodDark: mix(wood, p.ink, 0.3),
    fabric,
    fabricLit: mix(fabric, p.pale, dark ? 0.12 : 0.22),
    accent: dark ? mix(accent0, p.ink, 0.15) : accent0,
    leaf: dark ? mix(LEAF, p.ink, 0.45) : mix(LEAF, p.glow, 0.15),
    metal: dark ? mix(p.pale, p.body[2], 0.35) : mix(p.ink, p.body[1], 0.35),
  };
  // The floor's boards run toward a point on the back wall.
  const boards = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].map(k => [
    450 + k * 70,
    450 + k * 125,
  ]);

  return (
    <SceneFrame
      {...props}
      name="home-room"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('wall')}
          stops={[
            [0, wallTop],
            [1, wallLow],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, floorTop],
            [1, floorLow],
          ]}
        />
        <Linear
          id={ids.id('sky')}
          stops={
            dark
              ? [
                  [0, p.field[0]],
                  [0.6, p.field[2]],
                  [1, mix(p.field[2], p.warm, 0.5)],
                ]
              : [
                  [0, mix(p.body[0], p.pale, 0.55)],
                  [1, mix(p.glow, p.pale, 0.8)],
                ]
          }
        />
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, dark ? 0.35 : 0.55],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, dark ? 0.55 : 0.32],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          stops={[
            [0, dark ? p.warm : p.pale, dark ? 0.16 : 0.5],
            [1, dark ? p.warm : p.pale, 0],
          ]}
        />
        <Linear
          id={ids.id('shade')}
          stops={[
            [0, mix(p.warm, p.pale, 0.55)],
            [1, p.warm],
          ]}
        />
        <Linear
          id={ids.id('seat')}
          stops={[
            [0, c.fabricLit],
            [1, fabric],
          ]}
        />
        <Linear
          id={ids.id('cover')}
          stops={[
            [0, c.fabricLit],
            [1, mix(fabric, p.ink, 0.1)],
          ]}
        />
        <Linear
          id={ids.id('headboard')}
          stops={[
            [0, mix(wood, p.pale, 0.12)],
            [1, c.woodDark],
          ]}
        />
        <Linear
          id={ids.id('island')}
          stops={[
            [0, wood],
            [1, c.woodDark],
          ]}
        />
        <Linear
          id={ids.id('worktop')}
          stops={[
            [0, mix(c.paper, p.body[0], 0.12)],
            [1, mix(c.paper, p.ink, 0.12)],
          ]}
        />
      </defs>

      {/* The back wall and the floor. */}
      <rect width={W} height={FLOOR} fill={ids.url('wall')} />
      <ellipse cx={450} cy={260} rx={420} ry={260} fill={ids.url('pool')} />
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <g stroke={p.ink} strokeOpacity={dark ? 0.22 : 0.1} strokeWidth={2}>
        {boards.map(([top, bottom]) => (
          <line key={top} x1={top} y1={FLOOR} x2={bottom} y2={H} />
        ))}
      </g>
      <path
        d={roundRect(-10, FLOOR - 12, W + 20, 14, 2)}
        fill={mix(wallLow, dark ? p.ink : p.pale, 0.3)}
      />
      <path
        d={`M0 ${FLOOR + 2}H${W}`}
        stroke={p.ink}
        strokeOpacity={0.12}
        strokeWidth={3}
      />
      {/* The rug, with a border woven round it. */}
      {kind === 'kitchen' ? null : (
        <g opacity={0.6}>
          <ellipse
            cx={400}
            cy={526}
            rx={300}
            ry={30}
            fill={mix(c.fabric, c.paper, 0.45)}
          />
          <ellipse
            cx={400}
            cy={526}
            rx={278}
            ry={22}
            fill="none"
            stroke={c.paper}
            strokeOpacity={0.7}
            strokeWidth={3}
            strokeDasharray="14 8"
          />
        </g>
      )}

      {kind === 'living' ? <Living c={c} seed={seed} /> : null}
      {kind === 'kitchen' ? <Kitchen c={c} seed={seed} /> : null}
      {kind === 'bedroom' ? <Bedroom c={c} seed={seed} /> : null}
    </SceneFrame>
  );
}
