/**
 * Book cover: the front of an invented book, for a shelf, a reading list or
 * a book's own page. Twenty-one kinds, by the `kind` prop, each a motif in
 * the middle of the cover: contour lines (the default), a house, gears, a
 * loaf, a river and the rest of KINDS below. A cover is a tall field with a
 * soft pool of light, the motif, and the shading of a spine down its left
 * edge, and it holds still.
 *
 * `title` and `author` set a book's words in the drawing, so a cover scales
 * as one picture: the title's lines at the top, a short rule under them, and
 * the author along the bottom. Without them it is the bare cover, which is
 * what its reference pictures show. A book takes colors of its own as a
 * palette given in full: `field` is the cover's paper from top to bottom,
 * `glow` its accent, and `pale` or `ink` its lettering, whichever reads on
 * the field. The seed moves the small details: where the rain, the stars or
 * the snow fall, which window is lit, how the gears sit.
 */
import type { ReactNode } from 'react';
import {
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  between,
  kindOf,
  mix,
  n,
  paletteFor,
  polar,
  random,
  roundRect,
  scatter,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 200;
const H = 300;

/** What each kind shows, its default label, in block.json's order. */
const KINDS = {
  contours:
    "A book's front cover with the ringed contour lines of a hill under slanting rain, a small star at its summit.",
  house:
    "A book's front cover with a tall house of six windows, one of them lit, and a key hanging beside its roof.",
  gears:
    "A book's front cover with three meshed gears and wisps of steam rising beside them.",
  loaf: "A book's front cover with a scored round loaf of bread on a table, steam rising from it.",
  river:
    "A book's front cover with a river winding out of layered hills under a low sun.",
  hexes:
    "A book's front cover with a honeycomb of cells, some of them filled, and the dotted path of a bee flying off.",
  boat: "A book's front cover with a ferry on calm water under stars, its cabin windows lit.",
  snow: "A book's front cover with a small house on a snowy slope, snow falling, and a ruled list beside it.",
  stars:
    "A book's front cover with a star chart: five stars joined into a constellation on a ruled sheet.",
  kite: "A book's front cover with a kite on a looping string, bows on its tail, over two gusts of wind.",
  moon: "A book's front cover with a full moon ruled like a ledger page, over a ridge of rooftops.",
  leaves: "A book's front cover with a stem of six leaves and two berries.",
  envelope:
    "A book's front cover with a tilted envelope, stamped and postmarked, over a dashed road.",
  clock: "A book's front cover with a clock face, its hands at four o'clock.",
  bird: "A book's front cover with a long-legged heron standing among reeds, a gear set in its body.",
  bell: "A book's front cover with a hanging bell ringing over tall grass.",
  comet:
    "A book's front cover with a comet crossing a field of stars above a low horizon.",
  rooms:
    "A book's front cover with the floor plan of a house, one of its rooms lit.",
  notes:
    "A book's front cover with four notes on a tilted stave under a round spotlight.",
  fields:
    "A book's front cover with layered fields, a fence across them and a low sun.",
  cliff:
    "A book's front cover with a headland above the sea, gulls wheeling beside it.",
} as const;

export type BookCoverKind = keyof typeof KINDS;

export interface BookCoverProps extends SceneProps {
  kind?: BookCoverKind;
  /** The book's title, as the lines the cover sets, top to bottom. */
  title?: readonly string[];
  /** The author's name, set in capitals along the bottom. */
  author?: string;
  /** The font the title is set in. The author's line takes the page's. */
  titleFont?: string;
}

/** What every motif paints with. */
interface Paints {
  p: Palette;
  ids: SceneIds;
  /** The color of lines and lettering: the one that reads on the field. */
  mark: string;
  /** The cover's one strong color. */
  accent: string;
  seed: number;
}

/** A toothed wheel round (cx, cy), turned by `turn` degrees. */
function gear(cx: number, cy: number, r: number, teeth: number, turn: number) {
  const points: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const [x, y] = polar(
      cx,
      cy,
      i % 2 ? r : r * 1.18,
      turn + (180 * i) / teeth
    );
    points.push(`${n(x)},${n(y)}`);
  }
  return points.join(' ');
}

/** Three wisps of steam rising from (x, y), `gap` apart. */
function Steam({
  x,
  y,
  gap,
  c,
}: {
  x: number;
  y: number;
  gap: number;
  c: Paints;
}) {
  return [0, 1, 2].map(i => (
    <path
      key={i}
      d={`M${x + i * gap} ${y}q-6 -10 0 -20q6 -10 0 -20`}
      fill="none"
      stroke={c.mark}
      strokeOpacity={0.28}
      strokeWidth={1.5}
      strokeLinecap="round"
    />
  ));
}

/**
 * Small lights from the seed, across the cover from `y` down `height`, off
 * the corner where a title of three lines has its rule.
 */
function Dust({
  c,
  part,
  count,
  y,
  height,
  r = [0.5, 1.5],
  opacity = 0.7,
}: {
  c: Paints;
  part: number;
  count: number;
  y: number;
  height: number;
  r?: [number, number];
  opacity?: number;
}) {
  return scatter(
    subSeed(c.seed, part),
    count,
    { x: 10, y, width: 180, height },
    { r, avoid: (x, y) => x < 54 && y < 130 }
  ).map(s => (
    <circle
      key={`${s.x}-${s.y}`}
      cx={s.x}
      cy={s.y}
      r={s.r}
      fill={c.mark}
      fillOpacity={opacity}
    />
  ));
}

/**
 * Each kind's motif, drawn in the cover's 200 by 300 box. The words need
 * clear paper: a title of three lines ends above 112, with its rule at 125
 * on the left, and the author's line stands between 268 and 288. A motif
 * keeps its lines out of both, and only a flat tone, such as the ground,
 * runs behind the author.
 */
const MOTIFS: Record<BookCoverKind, (c: Paints) => ReactNode> = {
  contours: c => {
    const next = random(subSeed(c.seed, 1));
    return (
      <>
        {[62, 50, 39, 29, 20, 12].map((r, i) => (
          <path
            key={r}
            d={
              `M${n(100 - r * 1.25)} ${190 + i * 2}` +
              `C${100 - r} ${n(190 - r * 0.9)} ${n(100 + r * 0.9)} ${190 - r} ${n(100 + r * 1.3)} ${188 + i}` +
              `S${n(100 + r * 0.3)} ${n(190 + r * 0.95)} ${n(100 - r * 1.25)} ${190 + i * 2}Z`
            }
            fill="none"
            stroke={i === 4 ? c.accent : c.mark}
            strokeOpacity={i === 4 ? 0.9 : n(0.35 + i * 0.06)}
            strokeWidth={i === 4 ? 1.6 : 1}
          />
        ))}
        {Array.from({ length: 24 }, (_, i) => {
          const x = n(between(next, 30, 170));
          const y = n(between(next, 132, 240));
          return (
            <path
              key={i}
              d={`M${x} ${y}l-3 9`}
              stroke={c.accent}
              strokeOpacity={0.55}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
          );
        })}
        <g filter={c.ids.url('glow')}>
          <Sparkle x={100} y={186} size={10} color={c.accent} />
        </g>
      </>
    );
  },
  house: c => {
    const lit = Math.floor(random(subSeed(c.seed, 1))() * 6) % 6;
    return (
      <>
        <path
          d="M54 250V170L100 128L146 170V250Z"
          fill={c.mark}
          fillOpacity={0.12}
          stroke={c.mark}
          strokeOpacity={0.6}
          strokeWidth={1.4}
        />
        <path
          d="M46 174L100 124L154 174"
          fill="none"
          stroke={c.mark}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {[0, 1, 2, 3, 4, 5].map(i => (
          <rect
            key={i}
            x={66 + (i % 3) * 24}
            y={180 + Math.floor(i / 3) * 30}
            width={14}
            height={18}
            rx={2}
            fill={i === lit ? c.accent : c.mark}
            fillOpacity={i === lit ? 1 : 0.22}
            filter={i === lit ? c.ids.url('glow') : undefined}
          />
        ))}
        <g transform="translate(150 126) rotate(35)">
          <circle r={9} fill="none" stroke={c.accent} strokeWidth={3} />
          <path
            d="M9 0H38M28 0v7M34 0v5"
            fill="none"
            stroke={c.accent}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      </>
    );
  },
  gears: c => {
    const turn = n(between(random(subSeed(c.seed, 1)), 0, 30));
    const hub = mix(c.p.field[2], c.p.field[0], 0.3);
    return (
      <>
        <polygon
          points={gear(82, 196, 40, 12, turn)}
          fill={c.mark}
          fillOpacity={0.25}
        />
        <circle cx={82} cy={196} r={14} fill={hub} />
        <polygon points={gear(136, 168, 24, 9, -turn)} fill={c.accent} />
        <circle cx={136} cy={168} r={8.4} fill={hub} />
        <polygon
          points={gear(132, 236, 18, 8, turn + 11)}
          fill={c.mark}
          fillOpacity={0.4}
        />
        <circle cx={132} cy={236} r={6.3} fill={hub} />
        <Steam x={170} y={176} gap={8} c={c} />
      </>
    );
  },
  loaf: c => (
    <>
      <ellipse
        cx={100}
        cy={242}
        rx={66}
        ry={8}
        fill={c.mark}
        fillOpacity={0.12}
      />
      <path
        d="M40 232C36 180 70 160 100 160C130 160 164 180 160 232Z"
        fill={c.ids.url('lit')}
      />
      {[0, 1, 2].map(i => (
        <path
          key={i}
          d={`M${68 + i * 24} ${i === 1 ? 182 : 190}q10 -8 20 0`}
          fill="none"
          stroke={c.p.field[0]}
          strokeOpacity={0.8}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      <Steam x={86} y={156} gap={14} c={c} />
    </>
  ),
  river: c => (
    <>
      <circle
        cx={142}
        cy={140}
        r={16}
        fill={c.accent}
        filter={c.ids.url('glow')}
      />
      <path
        d="M0 200C40 170 70 190 110 172S170 160 200 176V300H0Z"
        fill={c.mark}
        fillOpacity={0.1}
      />
      <path
        d="M0 222C50 196 90 220 130 200S180 196 200 206V300H0Z"
        fill={c.mark}
        fillOpacity={0.16}
      />
      <path
        d="M112 204C130 222 114 222 92 240S116 256 118 268"
        fill="none"
        stroke={c.ids.url('river')}
        strokeWidth={7}
        strokeLinecap="round"
      />
    </>
  ),
  hexes: c => {
    const next = random(subSeed(c.seed, 1));
    const cells: ReactNode[] = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = 52 + col * 30 + (row % 2) * 15;
        const cy = 168 + row * 26;
        const full = next() < 0.36;
        cells.push(
          <polygon
            key={`${row}-${col}`}
            points={[0, 1, 2, 3, 4, 5]
              .map(i => polar(cx, cy, 15, 30 + i * 60))
              .map(([x, y]) => `${n(x)},${n(y)}`)
              .join(' ')}
            fill={full ? c.accent : c.mark}
            fillOpacity={full ? 0.85 : 0.1}
            stroke={c.mark}
            strokeOpacity={0.3}
          />
        );
      }
    }
    return (
      <>
        {cells}
        <path
          d="M40 148C70 126 104 146 138 134S170 122 182 119"
          fill="none"
          stroke={c.mark}
          strokeDasharray="2 5"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeOpacity={0.6}
        />
        <ellipse cx={184} cy={118} rx={6} ry={4} fill={c.mark} />
      </>
    );
  },
  boat: c => (
    <>
      <Dust c={c} part={1} count={18} y={124} height={60} />
      <path d="M0 222H200V300H0Z" fill={c.mark} fillOpacity={0.08} />
      <path d="M52 214H150L138 232H64Z" fill={c.mark} fillOpacity={0.85} />
      <rect
        x={72}
        y={196}
        width={56}
        height={18}
        rx={2}
        fill={c.mark}
        fillOpacity={0.6}
      />
      <g filter={c.ids.url('glow')}>
        {[0, 1, 2, 3, 4].map(i => (
          <rect
            key={i}
            x={76 + i * 10}
            y={201}
            width={6}
            height={6}
            rx={1}
            fill={c.accent}
          />
        ))}
      </g>
      {[0, 1, 2].map(i => (
        <rect
          key={i}
          x={84 + i * 12}
          y={240 + i * 10}
          width={30 - i * 8}
          height={2}
          rx={1}
          fill={c.accent}
          fillOpacity={n(0.5 - i * 0.12)}
        />
      ))}
    </>
  ),
  snow: c => (
    <>
      <Dust
        c={c}
        part={1}
        count={30}
        y={118}
        height={142}
        r={[0.8, 2.6]}
        opacity={0.35}
      />
      <path
        d="M0 250C60 236 120 244 200 232V300H0Z"
        fill={c.p.pale}
        fillOpacity={c.p.dark ? 0.22 : 0.6}
      />
      <path
        d="M120 246V214L140 198L160 214V246Z"
        fill={c.mark}
        fillOpacity={0.75}
      />
      <rect x={134} y={222} width={10} height={12} fill={c.accent} />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <rect
          key={i}
          x={36}
          y={168 + i * 10}
          width={52 - (i % 3) * 10}
          height={2.4}
          rx={1.2}
          fill={c.mark}
          fillOpacity={0.4}
        />
      ))}
    </>
  ),
  stars: c => {
    const points = [
      [50, 210],
      [78, 170],
      [110, 186],
      [138, 148],
      [160, 200],
    ];
    return (
      <>
        <rect
          x={30}
          y={132}
          width={140}
          height={114}
          rx={4}
          fill={c.mark}
          fillOpacity={0.06}
          stroke={c.mark}
          strokeOpacity={0.3}
        />
        <path
          d="M100 132V246"
          stroke={c.mark}
          strokeOpacity={0.2}
          strokeDasharray="3 4"
        />
        {scatter(
          subSeed(c.seed, 1),
          20,
          { x: 34, y: 136, width: 132, height: 106 },
          { r: [0.5, 1.3] }
        ).map(s => (
          <circle
            key={`${s.x}-${s.y}`}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={c.mark}
            fillOpacity={0.6}
          />
        ))}
        <polyline
          points={points.map(point => point.join(',')).join(' ')}
          fill="none"
          stroke={c.accent}
          strokeOpacity={0.8}
          strokeWidth={1.2}
        />
        <g filter={c.ids.url('glow')}>
          {points.map(([x, y]) => (
            <Sparkle key={x} x={x} y={y} size={6} color={c.accent} />
          ))}
        </g>
      </>
    );
  },
  kite: c => (
    <>
      <path d="M120 120L150 160L120 214L90 160Z" fill={c.accent} />
      <path
        d="M120 120V214M90 160H150"
        fill="none"
        stroke={c.p.field[0]}
        strokeWidth={1.4}
      />
      <path
        d="M120 214C112 226 132 234 120 244S140 256 150 260"
        fill="none"
        stroke={c.mark}
        strokeWidth={1.4}
        strokeOpacity={0.6}
      />
      {[0, 1, 2].map(i => (
        <path
          key={i}
          d={`M${118 + i * 10} ${228 + i * 11}l6 -4v8Z`}
          fill={c.accent}
        />
      ))}
      <path
        d="M20 182q20 -10 40 0t40 0M40 212q16 -8 32 0"
        fill="none"
        stroke={c.mark}
        strokeOpacity={0.25}
        strokeWidth={1.4}
      />
    </>
  ),
  moon: c => (
    <>
      <circle
        cx={100}
        cy={190}
        r={52}
        fill={c.accent}
        filter={c.ids.url('glow')}
      />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <path
          key={i}
          d={`M62 ${164 + i * 10}H138`}
          stroke={c.p.field[0]}
          strokeOpacity={0.35}
          strokeWidth={1.2}
        />
      ))}
      <path
        d="M84 146V236"
        stroke={c.p.field[0]}
        strokeOpacity={0.5}
        strokeWidth={1.4}
      />
      <path
        d="M0 262L40 240L64 256L96 232L130 254L160 238L200 258V300H0Z"
        fill={c.mark}
        fillOpacity={0.15}
      />
    </>
  ),
  leaves: c => (
    <>
      <path
        d="M100 260C98 220 104 190 100 140"
        fill="none"
        stroke={c.mark}
        strokeOpacity={0.5}
        strokeWidth={2}
      />
      {[
        [240, -150, 1.1],
        [220, -30, 1.1],
        [196, -160, 1],
        [176, -20, 1],
        [156, -120, 0.9],
        [146, -60, 0.8],
      ].map(([y, turn, scale], i) => (
        <g
          key={y}
          transform={`translate(100 ${y}) rotate(${turn}) scale(${scale})`}
        >
          <path
            d="M0 0C12 -10 30 -8 40 0C30 8 12 10 0 0Z"
            fill={i % 2 ? c.accent : c.mark}
          />
          <path
            d="M2 0H36"
            stroke={c.p.field[0]}
            strokeOpacity={0.6}
            strokeWidth={0.8}
          />
        </g>
      ))}
      <circle cx={56} cy={150} r={5} fill={c.accent} />
      <circle cx={150} cy={206} r={4} fill={c.accent} fillOpacity={0.7} />
    </>
  ),
  envelope: c => (
    <>
      <g transform="rotate(-8 100 190)">
        <rect
          x={46}
          y={154}
          width={108}
          height={70}
          rx={3}
          fill={c.p.pale}
          fillOpacity={c.p.dark ? 0.15 : 0.9}
          stroke={c.mark}
          strokeOpacity={0.4}
        />
        <path
          d="M46 156L100 196L154 156"
          fill="none"
          stroke={c.mark}
          strokeOpacity={0.5}
          strokeWidth={1.2}
        />
        <circle
          cx={136}
          cy={172}
          r={10}
          fill="none"
          stroke={c.accent}
          strokeWidth={1.4}
          strokeDasharray="2 2"
        />
        <rect
          x={124}
          y={160}
          width={18}
          height={22}
          rx={1}
          fill={c.accent}
          fillOpacity={0.85}
        />
      </g>
      <path
        d="M0 262C50 248 90 268 130 252S180 242 200 250"
        fill="none"
        stroke={c.accent}
        strokeOpacity={0.7}
        strokeWidth={2}
        strokeDasharray="5 5"
      />
    </>
  ),
  clock: c => (
    <>
      <circle
        cx={100}
        cy={188}
        r={48}
        fill="none"
        stroke={c.mark}
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <circle cx={100} cy={188} r={42} fill={c.mark} fillOpacity={0.06} />
      {Array.from({ length: 12 }, (_, i) => {
        const [x1, y1] = polar(100, 188, 36, i * 30);
        const [x2, y2] = polar(100, 188, 41, i * 30);
        return (
          <path
            key={i}
            d={`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`}
            stroke={c.mark}
            strokeOpacity={0.6}
            strokeWidth={i % 3 ? 1 : 2}
          />
        );
      })}
      <path
        d="M100 160V188L124 202"
        fill="none"
        stroke={c.accent}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={100}
        cy={188}
        r={3}
        fill={c.accent}
        filter={c.ids.url('glow')}
      />
    </>
  ),
  bird: c => (
    <>
      <path
        d="M0 252C40 244 80 256 120 248S180 244 200 250V300H0Z"
        fill={c.mark}
        fillOpacity={0.08}
      />
      {[30, 46, 160, 174].map(x => (
        <path
          key={x}
          d={`M${x} 252q2 -20 -2 -40`}
          fill="none"
          stroke={c.mark}
          strokeOpacity={0.4}
          strokeWidth={1.4}
        />
      ))}
      {/* It faces right: the body, a neck in an S, the head and a long bill. */}
      <g opacity={0.8} fill={c.mark} stroke="none">
        <path
          d="M98 246L99 208M106 246L105 208"
          fill="none"
          stroke={c.mark}
          strokeWidth={1.6}
        />
        <path d="M72 214C80 194 98 182 116 184C128 186 130 198 118 206C106 213 90 211 72 214Z" />
        <path
          d="M117 194C130 187 129 176 119 169C108 161 107 149 118 144"
          fill="none"
          stroke={c.mark}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <ellipse cx={120} cy={143} rx={6.5} ry={4.5} />
        <path d="M124 139.5L158 146L124 146.5Z" />
        <path
          d="M116 140C108 139 102 142 97 148"
          fill="none"
          stroke={c.mark}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      </g>
      <circle cx={122} cy={142} r={1} fill={c.p.field[1]} />
      <circle
        cx={104}
        cy={196}
        r={7}
        fill="none"
        stroke={c.accent}
        strokeWidth={1.6}
      />
      <circle
        cx={104}
        cy={196}
        r={2}
        fill={c.accent}
        filter={c.ids.url('glow')}
      />
    </>
  ),
  bell: c => (
    <>
      <path
        d="M100 132V146"
        stroke={c.mark}
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <path
        d="M72 214C72 170 80 148 100 148C120 148 128 170 128 214L136 222H64Z"
        fill={c.mark}
        fillOpacity={0.7}
      />
      <circle
        cx={100}
        cy={228}
        r={6}
        fill={c.accent}
        filter={c.ids.url('glow')}
      />
      {[0, 1, 2].map(i => (
        <path
          key={i}
          d={`M${52 - i * 12} ${190 - i * 6}q-8 14 0 28M${148 + i * 12} ${190 - i * 6}q8 14 0 28`}
          fill="none"
          stroke={c.accent}
          strokeOpacity={n(0.55 - i * 0.15)}
          strokeWidth={1.4}
        />
      ))}
      <path
        d="M0 262C50 256 120 266 200 258V300H0Z"
        fill={c.mark}
        fillOpacity={0.08}
      />
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={i}
          d={`M${10 + i * 14} 263q2 -12 -2 -${15 + (i % 4) * 5}`}
          fill="none"
          stroke={c.mark}
          strokeOpacity={0.35}
          strokeWidth={1.2}
        />
      ))}
    </>
  ),
  comet: c => (
    <>
      <Dust c={c} part={1} count={22} y={118} height={142} r={[0.5, 1.6]} />
      <path
        d="M44 236C80 210 110 186 142 150"
        fill="none"
        stroke={c.ids.url('tail')}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <circle
        cx={144}
        cy={148}
        r={7}
        fill={c.mark}
        filter={c.ids.url('glow')}
      />
      <path
        d="M0 262C60 250 140 254 200 246V300H0Z"
        fill={c.mark}
        fillOpacity={0.1}
      />
    </>
  ),
  rooms: c => (
    <>
      <rect
        x={98}
        y={208}
        width={64}
        height={36}
        fill={c.accent}
        fillOpacity={0.85}
        filter={c.ids.url('glow')}
      />
      <g fill="none" stroke={c.mark} strokeOpacity={0.55} strokeWidth={1.6}>
        <rect x={36} y={134} width={128} height={112} />
        <path d="M36 186H96M96 134V246M96 206H164M130 134V206" />
        <path d="M76 186a14 14 0 0 1 -14 -14" strokeOpacity={0.4} />
      </g>
    </>
  ),
  notes: c => (
    <>
      <circle
        cx={140}
        cy={150}
        r={22}
        fill={c.accent}
        fillOpacity={0.9}
        filter={c.ids.url('glow')}
      />
      {[0, 1, 2, 3, 4].map(i => (
        <path
          key={i}
          d={`M20 ${196 + i * 9}L180 ${186 + i * 9}`}
          stroke={c.mark}
          strokeOpacity={0.3}
        />
      ))}
      {[
        [48, 214],
        [82, 200],
        [116, 206],
        [150, 190],
      ].map(([x, y]) => (
        <g key={x}>
          <ellipse
            cx={x}
            cy={y}
            rx={6}
            ry={4.5}
            transform={`rotate(-20 ${x} ${y})`}
            fill={c.mark}
          />
          <path
            d={`M${x + 5.5} ${y - 1}V${y - 26}`}
            stroke={c.mark}
            strokeWidth={1.6}
          />
        </g>
      ))}
    </>
  ),
  fields: c => (
    <>
      <circle cx={56} cy={150} r={14} fill={c.accent} />
      {[0, 1, 2, 3].map(i => (
        <path
          key={i}
          d={`M0 ${196 + i * 22}C60 ${186 + i * 22} 120 ${204 + i * 22} 200 ${190 + i * 22}V300H0Z`}
          fill={c.mark}
          fillOpacity={n(0.08 + i * 0.05)}
        />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M${30 + i * 18} ${212 + (i % 2)}V226`}
          stroke={c.mark}
          strokeOpacity={0.5}
          strokeWidth={1.4}
        />
      ))}
      <path
        d="M26 216L180 214"
        stroke={c.mark}
        strokeOpacity={0.5}
        strokeWidth={1.2}
      />
    </>
  ),
  cliff: c => {
    const next = random(subSeed(c.seed, 1));
    return (
      <>
        <path
          d="M200 262V200C172 188 146 194 120 184L96 198C104 230 150 252 200 262Z"
          fill={c.mark}
          fillOpacity={0.7}
        />
        <path d="M0 250H200V300H0Z" fill={c.mark} fillOpacity={0.12} />
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M${n(between(next, 24, 94))} ${n(between(next, 130, 200))}q6 -4 6 0q0 -4 6 0`}
            fill="none"
            stroke={c.mark}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        ))}
        {[0, 1, 2].map(i => (
          <path
            key={i}
            d={`M${30 + i * 26} ${236 + i * 6}q8 -4 16 0`}
            fill="none"
            stroke={c.accent}
            strokeOpacity={0.7}
            strokeWidth={1.4}
          />
        ))}
      </>
    );
  },
};

/**
 * The title's size in the cover's box: 25 for short lines and 21 for longer
 * ones, then as small as it takes for the longest line to fit the cover's
 * width and for the lines to end above the motif, down to 9.
 */
function titleSize(lines: readonly string[]): number {
  const longest = lines.reduce((most, line) => Math.max(most, line.length), 0);
  const wide = longest > 14 ? 18 : longest > 11 ? 21 : 25;
  // A letter of the title runs to about 0.56 of its size, in a 172 wide line.
  const fits = longest ? Math.floor(172 / (longest * 0.56)) : wide;
  // The first line sits 44 down and each next one its size and 4 lower, and
  // the last sits no lower than 104, clear of the motif.
  const tall =
    lines.length > 1 ? Math.floor(60 / (lines.length - 1)) - 4 : wide;
  return Math.max(9, Math.min(wide, fits, tall));
}

export function BookCover(props: BookCoverProps) {
  const {
    seed = 1,
    title = [],
    author,
    titleFont = "Georgia, 'Times New Roman', serif",
  } = props;
  const kind = kindOf(KINDS, props.kind);
  const ids = useSceneIds('book-cover', props.idPrefix);
  const p = paletteFor(props, 'night');
  const mark = p.dark ? p.pale : p.ink;
  const c: Paints = { p, ids, mark, accent: p.glow, seed };
  const size = titleSize(title);
  const named = title.length
    ? `The cover of ${title.join(' ')}${author ? `, by ${author}` : ''}.`
    : KINDS[kind];

  return (
    <SceneFrame
      {...props}
      name="book-cover"
      width={W}
      height={H}
      label={props.label ?? named}
    >
      <defs>
        <Linear
          id={ids.id('paper')}
          to={[0.3, 1]}
          stops={[
            [0, p.field[0]],
            [0.5, p.field[1]],
            [1, p.field[2]],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          cx={0.75}
          cy={0.62}
          r={0.6}
          stops={[
            [0, p.glow, p.dark ? 0.28 : 0.2],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('lit')}
          stops={[
            [0, mix(p.glow, p.pale, 0.25)],
            [1, mix(p.glow, p.ink, 0.2)],
          ]}
        />
        <Linear
          id={ids.id('tail')}
          from={[0, 1]}
          to={[1, 0]}
          stops={[
            [0, p.glow, 0],
            [1, p.glow, 0.95],
          ]}
        />
        {/* The river, which runs out before the author's line. */}
        <Linear
          id={ids.id('river')}
          stops={[
            [0, p.glow, 0.85],
            [0.6, p.glow, 0.85],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('spine')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.ink, 0.3],
            [0.6, p.pale, 0.12],
            [1, p.pale, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} strength={1} />
        <clipPath id={ids.id('edge')}>
          <path d={roundRect(0, 0, W, H, 4)} />
        </clipPath>
      </defs>
      <g clipPath={ids.url('edge')}>
        <rect width={W} height={H} fill={ids.url('paper')} />
        <rect width={W} height={H} fill={ids.url('pool')} />
        <Dust
          c={c}
          part={9}
          count={9}
          y={118}
          height={150}
          r={[0.4, 1]}
          opacity={0.22}
        />
        {MOTIFS[kind](c)}
        {title.map((line, i) => (
          <text
            key={`${i}-${line}`}
            x={22}
            y={44 + i * (size + 4)}
            fill={mark}
            fontFamily={titleFont}
            fontWeight={600}
            fontSize={size}
            letterSpacing={-0.3}
          >
            {line}
          </text>
        ))}
        {title.length ? (
          <rect
            x={22}
            y={36 + title.length * (size + 4)}
            width={26}
            height={2.5}
            rx={1.25}
            fill={p.glow}
          />
        ) : null}
        {author ? (
          <text
            x={22}
            y={282}
            fill={mark}
            fillOpacity={0.85}
            fontWeight={600}
            fontSize={10}
            letterSpacing={1.6}
          >
            {author.toUpperCase()}
          </text>
        ) : null}
        <rect width={10} height={H} fill={ids.url('spine')} />
      </g>
    </SceneFrame>
  );
}
