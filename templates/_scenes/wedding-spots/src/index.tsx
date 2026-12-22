/**
 * Wedding spots: small still lifes of a wedding's things, one picture to a
 * kind, for a planner's steps and a gallery of what it arranges. Each kind
 * stands on a soft round glow among sparkles, with no field of its own, so
 * it sits on a page of either scheme, and keeps inside the middle band a
 * 16:9 box leaves when it covers one. The kinds: a plan on a clipboard, a
 * gown on a hanger, an open album, two glasses in a toast, a three-tier
 * cake, two rings in a box, a tied bouquet and a mailbox with letters in it.
 * The sparkles twinkle and, in the toast, bubbles rise. The seed scatters the
 * sparkles and turns the flowers a little.
 */
import {
  Glow,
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
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

/** Each kind, with what its picture shows; the first is the default. */
const KINDS = {
  plan: 'A wedding plan on a clipboard, its list ticked and sealed with a heart, with a pen and two rings beside it, on a soft glow among sparkles.',
  gown: 'A wedding gown on a hanger with a veil draped beside it and a pair of shoes at its hem, on a soft glow among sparkles.',
  album:
    'An open photo album with pictures on both pages and a pressed flower laid across them, on a soft glow among sparkles.',
  toast:
    'Two glasses meeting in a toast under a string of bunting, with bubbles rising in them, on a soft glow among sparkles.',
  cake: 'A three-tier wedding cake on a stand, with flowers cascading down its tiers and two hearts on top, on a soft glow among sparkles.',
  rings:
    'Two rings standing in an open ring box, one set with a stone, on a soft glow among sparkles.',
  bouquet:
    'A bouquet of flowers among leaves, its stems tied with a ribbon bow, on a soft glow among sparkles.',
  mailbox:
    'A mailbox on a post with its flag up and its door open on two sealed letters, and flowers at its foot, on a soft glow among sparkles.',
};

export type WeddingSpot = keyof typeof KINDS;

export interface WeddingSpotsProps extends SceneProps {
  kind?: WeddingSpot;
}

const W = 480;
const H = 360;
const CX = 240;
/**
 * Where each picture stands: the shadow under it, which keeps above the foot
 * of the band a 16:9 box shows, as every part of each kind does.
 */
const FLOOR = 304;

/** The colors every kind paints with, from the palette. */
interface Paint {
  p: Palette;
  ids: SceneIds;
  edge: string;
  paper: string;
  rose: string;
  leaf: string;
  line: string;
  petals: string[];
}

/** A heart centred on (0, 0), `size` across. */
const heart = (size: number): string => {
  const s = size / 2;
  return (
    `M0 ${n(s * 0.9)}C${n(-s * 1.2)} ${n(s * 0.1)} ${n(-s * 0.9)} ${n(-s * 0.95)} 0 ${n(-s * 0.35)}` +
    `C${n(s * 0.9)} ${n(-s * 0.95)} ${n(s * 1.2)} ${n(s * 0.1)} 0 ${n(s * 0.9)}Z`
  );
};

/** A slim leaf from (0, 0) out to (0, -length). */
const leafPath = (length: number, width: number): string =>
  `M0 0C${n(width * 0.6)} ${n(-length * 0.25)} ${n(width * 0.5)} ${n(-length * 0.75)} 0 ${n(-length)}` +
  `C${n(-width * 0.5)} ${n(-length * 0.75)} ${n(-width * 0.6)} ${n(-length * 0.25)} 0 0Z`;

/** A blossom of five round petals round a centre, `r` its petal size. */
function Blossom({
  x,
  y,
  r,
  petal,
  middle,
  turn,
}: {
  x: number;
  y: number;
  r: number;
  petal: string;
  middle: string;
  turn: number;
}) {
  return (
    <g transform={`translate(${n(x)} ${n(y)}) rotate(${n(turn)})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse
          key={a}
          cx={0}
          cy={n(-r * 0.85)}
          rx={n(r * 0.68)}
          ry={n(r * 0.95)}
          transform={`rotate(${a})`}
          fill={petal}
          stroke={shade(petal, -0.2)}
          strokeOpacity={0.55}
          strokeWidth={1}
        />
      ))}
      <circle r={n(r * 0.5)} fill={shade(petal, -0.05)} />
      <circle r={n(r * 0.32)} fill={middle} />
    </g>
  );
}

/** A leaf placed at (x, y) and turned `turn` degrees. */
function Leaf({
  x,
  y,
  turn,
  length,
  width,
  color,
}: {
  x: number;
  y: number;
  turn: number;
  length: number;
  width: number;
  color: string;
}) {
  return (
    <path
      d={leafPath(length, width)}
      transform={`translate(${n(x)} ${n(y)}) rotate(${n(turn)})`}
      fill={color}
      stroke={shade(color, -0.3)}
      strokeOpacity={0.5}
      strokeWidth={1}
    />
  );
}

/** A gold ring standing at (x, y), `rx` by `ry`, with a stone or without. */
function Ring({
  x,
  y,
  rx,
  ry,
  stone,
  c,
}: {
  x: number;
  y: number;
  rx: number;
  ry: number;
  stone: boolean;
  c: Paint;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse
        rx={rx}
        ry={ry}
        fill="none"
        stroke={c.ids.url('gold')}
        strokeWidth={n(rx * 0.26)}
      />
      <path
        d={`M${n(-rx * 0.82)} ${n(-ry * 0.3)}Q${n(-rx * 0.7)} ${n(-ry * 0.85)} ${n(-rx * 0.2)} ${n(-ry * 0.95)}`}
        fill="none"
        stroke={c.p.pale}
        strokeOpacity={0.75}
        strokeWidth={n(rx * 0.08)}
        strokeLinecap="round"
      />
      {stone ? (
        <g>
          <path
            d={`M${n(-rx * 0.3)} ${n(-ry - 2)}H${n(rx * 0.3)}L${n(rx * 0.18)} ${n(-ry + 4)}H${n(-rx * 0.18)}Z`}
            fill={shade(c.p.warm, -0.3)}
          />
          <g filter={c.ids.url('glow')}>
            <path
              d={`M0 ${n(-ry - 24)}L11 ${n(-ry - 13)}L0 ${n(-ry - 2)}L-11 ${n(-ry - 13)}Z`}
              fill={mix('#bfe2ff', c.p.glow, 0.12)}
              stroke={c.p.pale}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </g>
          <path
            d={`M0 ${n(-ry - 24)}V${n(-ry - 2)}M-11 ${n(-ry - 13)}H11`}
            stroke={c.p.pale}
            strokeOpacity={0.6}
            strokeWidth={1}
          />
        </g>
      ) : null}
    </g>
  );
}

/** The plan: a clipboard with a ticked list, a heart seal, a pen and rings. */
function Plan({ c }: { c: Paint }) {
  const { p, ids } = c;
  const rows = [136, 164, 192, 220, 248];
  const widths = [92, 76, 98, 70, 84];
  return (
    <g>
      <path
        d={roundRect(164, 72, 160, 226, 14)}
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.08}
        transform="translate(6 8)"
      />
      <path
        d={roundRect(164, 72, 160, 226, 14)}
        fill={ids.url('board')}
        {...rim(c.edge, 2, 0.6)}
      />
      <path
        d={roundRect(176, 92, 136, 192, 6)}
        fill={ids.url('paper')}
        {...rim(c.edge, 1.2, 0.35)}
      />
      <path d={roundRect(204, 62, 80, 30, 8)} fill={ids.url('gold')} />
      <circle cx={244} cy={72} r={6} fill={shade(p.warm, -0.35)} />
      <rect
        x={206}
        y={108}
        width={76}
        height={10}
        rx={5}
        fill={c.rose}
        opacity={0.8}
      />
      {rows.map((y, i) => (
        <g key={y}>
          <path
            d={roundRect(188, y - 8, 15, 15, 3)}
            fill="none"
            stroke={c.line}
            strokeOpacity={0.6}
            strokeWidth={1.6}
          />
          {i < 4 ? (
            <path
              d={`M${191} ${y}L${195} ${y + 4}L${204} ${y - 8}`}
              fill="none"
              stroke={c.rose}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          <rect
            x={212}
            y={y - 4}
            width={widths[i]}
            height={7}
            rx={3.5}
            fill={c.line}
            opacity={0.35}
          />
        </g>
      ))}
      <g transform="translate(290 268)">
        <circle
          r={17}
          fill={ids.url('seal')}
          {...rim(shade(c.rose, -0.35), 1.4, 0.6)}
        />
        <circle
          r={12}
          fill="none"
          stroke={shade(c.rose, 0.4)}
          strokeOpacity={0.6}
          strokeWidth={1}
        />
        <path d={heart(14)} fill={shade(c.rose, 0.55)} />
      </g>
      <g transform="translate(362 214) rotate(22)">
        <path
          d={roundRect(-7, -82, 14, 140, 7)}
          fill={ids.url('pen')}
          {...rim(c.edge, 1.4, 0.55)}
        />
        <path d="M-7 58L0 80L7 58Z" fill={shade(p.warm, -0.2)} />
        <path d="M-2 72L0 80L2 72Z" fill={p.ink} />
        <rect x={-7} y={-40} width={14} height={6} fill={ids.url('gold')} />
        <rect
          x={3.5}
          y={-77}
          width={3}
          height={47}
          rx={1.5}
          fill={ids.url('gold')}
        />
      </g>
      <Ring x={112} y={276} rx={22} ry={19} stone c={c} />
      <Ring x={140} y={286} rx={19} ry={16} stone={false} c={c} />
    </g>
  );
}

/** The gown: on a hanger, a veil draped beside it, shoes at its hem. */
function Gown({ c }: { c: Paint }) {
  const { p, ids } = c;
  const folds = [-60, -32, 0, 32, 60];
  return (
    <g>
      <path
        d="M240 78V66Q240 56 250 56Q260 56 260 66"
        fill="none"
        stroke={ids.url('gold')}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M240 78L178 104H302Z"
        fill="none"
        stroke={ids.url('gold')}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {/* The veil, behind the gown, falling from the hanger's right. */}
      <path
        d="M286 100Q336 140 340 210Q344 268 370 300H318Q300 240 294 170Q290 130 274 104Z"
        fill={ids.url('veil')}
        {...rim(c.edge, 1.2, 0.4)}
      />
      <path
        d="M204 104Q214 118 222 112Q232 126 240 118Q248 126 258 112Q266 118 276 104L270 168H210Z"
        fill={ids.url('gown')}
        {...rim(c.edge, 1.8, 0.6)}
      />
      <path
        d="M210 166H270Q300 224 344 298Q240 314 136 298Q180 224 210 166Z"
        fill={ids.url('gown')}
        {...rim(c.edge, 1.8, 0.6)}
      />
      {folds.map(dx => (
        <path
          key={dx}
          d={`M${240 + dx * 0.25} 176Q${240 + dx * 0.7} 240 ${240 + dx * 1.45} 300`}
          fill="none"
          stroke={c.line}
          strokeOpacity={0.18}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ))}
      <path
        d="M208 162H272V174H208Z"
        fill={c.rose}
        {...rim(shade(c.rose, -0.3), 1, 0.5)}
      />
      <path
        d="M240 168L222 158Q214 168 222 178ZM240 168L258 158Q266 168 258 178Z"
        fill={shade(c.rose, 0.15)}
        {...rim(shade(c.rose, -0.3), 1, 0.5)}
      />
      <circle cx={240} cy={168} r={4.5} fill={shade(c.rose, -0.15)} />
      {[
        [226, 132],
        [254, 132],
        [240, 146],
      ].map(([x, y]) => (
        <circle key={x * y} cx={x} cy={y} r={2.2} fill={p.warm} />
      ))}
      {[88, 114].map((x, i) => (
        <g key={x} transform={`translate(${x} ${294 + i * 4})`}>
          <path
            d="M-14 0Q-14 -12 -2 -12Q10 -12 16 -4L22 -2V2H-14Z"
            fill={c.rose}
            {...rim(shade(c.rose, -0.35), 1.2, 0.6)}
          />
          <path
            d="M18 0V12"
            stroke={shade(c.rose, -0.3)}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path
            d="M-8 -9Q-2 -12 4 -10"
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.7}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

/** A small photo at (x, y), turned `turn`: a frame, a scene in it. */
function Photo({
  x,
  y,
  w,
  h,
  turn,
  c,
  heartIn,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
  c: Paint;
  heartIn: boolean;
}) {
  const { p, ids } = c;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect
        x={-w / 2 - 4}
        y={-h / 2 - 4}
        width={w + 8}
        height={h + 8}
        rx={2}
        fill={p.pale}
        {...rim(c.line, 0.8, 0.3)}
      />
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        fill={ids.url('photo')}
      />
      <path
        d={`M${-w / 2} ${n(h / 2)}V${n(h * 0.1)}Q${n(-w * 0.15)} ${n(-h * 0.12)} ${n(w * 0.12)} ${n(h * 0.12)}T${w / 2} ${n(h * 0.06)}V${n(h / 2)}Z`}
        fill={mix(c.leaf, p.body[1], 0.25)}
      />
      {heartIn ? (
        <path
          d={heart(n(h * 0.38))}
          transform={`translate(0 ${n(-h * 0.12)})`}
          fill={c.rose}
        />
      ) : (
        <circle
          cx={n(w * 0.22)}
          cy={n(-h * 0.2)}
          r={n(h * 0.12)}
          fill={p.warm}
        />
      )}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy]) => (
        <path
          key={`${sx}${sy}`}
          d={`M${n((sx * w) / 2 - sx * 8)} ${n((sy * h) / 2)}L${n((sx * w) / 2)} ${n((sy * h) / 2)}L${n((sx * w) / 2)} ${n((sy * h) / 2 - sy * 8)}`}
          fill={shade(p.warm, -0.1)}
        />
      ))}
    </g>
  );
}

/** The album: open on both pages, photos on each, a pressed flower across. */
function Album({ c, seed }: { c: Paint; seed: number }) {
  const next = random(seed);
  const { p, ids } = c;
  return (
    <g>
      <path
        d="M240 96Q166 80 92 100L98 292Q170 276 240 292Q310 276 382 292L388 100Q314 80 240 96Z"
        fill={p.ink}
        opacity={p.dark ? 0.3 : 0.08}
        transform="translate(4 8)"
      />
      <path
        d="M240 96Q166 80 88 98L94 298Q170 282 240 298Q310 282 386 298L392 98Q314 80 240 96Z"
        fill={ids.url('board')}
        {...rim(c.edge, 2, 0.6)}
      />
      <path
        d="M240 104Q170 88 102 106L106 284Q172 270 240 284Z"
        fill={ids.url('paper')}
        {...rim(c.edge, 1.2, 0.4)}
      />
      <path
        d="M240 104Q310 88 378 106L374 284Q308 270 240 284Z"
        fill={ids.url('paper')}
        {...rim(c.edge, 1.2, 0.4)}
      />
      <path
        d="M240 104V284"
        stroke={shade(p.body[1], -0.1)}
        strokeOpacity={0.35}
        strokeWidth={3}
      />
      <Photo x={150} y={152} w={74} h={56} turn={-5} c={c} heartIn={false} />
      <Photo x={184} y={232} w={70} h={52} turn={4} c={c} heartIn />
      <Photo x={312} y={168} w={92} h={70} turn={3} c={c} heartIn />
      {/* The pressed flower, laid across the right page. */}
      <path
        d="M262 272Q300 252 344 236"
        fill="none"
        stroke={shade(c.leaf, -0.2)}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Leaf x={292} y={258} turn={-30} length={22} width={11} color={c.leaf} />
      <Leaf x={312} y={250} turn={150} length={20} width={10} color={c.leaf} />
      <Blossom
        x={350}
        y={234}
        r={13}
        petal={c.petals[0]}
        middle={p.warm}
        turn={n(between(next, 0, 72))}
      />
    </g>
  );
}

/** A flute tilted `turn` degrees about its foot at (x, y), sparkling wine in it. */
function Flute({
  x,
  y,
  turn,
  c,
  seed,
}: {
  x: number;
  y: number;
  turn: number;
  c: Paint;
  seed: number;
}) {
  const { p, ids } = c;
  const next = random(seed);
  const bubbles = [0, 1, 2, 3, 4].map(i => ({
    x: n(between(next, -6, 6)),
    // Under the wine's surface at -160, even at the top of a rise.
    y: n(-108 - i * 5 - between(next, 0, 3)),
    r: n(between(next, 1.4, 2.6)),
    delay: n(i * 0.5 + between(next, 0, 0.4)),
  }));
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse
        cx={0}
        cy={0}
        rx={22}
        ry={6}
        fill={p.pale}
        {...rim(c.edge, 1.4, 0.55)}
      />
      <path d="M0 -2V-80" stroke={c.edge} strokeOpacity={0.7} strokeWidth={4} />
      <path
        d="M-16 -194L-14 -96Q0 -64 14 -96L16 -194Z"
        fill={p.pale}
        fillOpacity={p.dark ? 0.16 : 0.5}
        {...rim(c.edge, 1.8, 0.7)}
      />
      <path
        d="M-15 -160L-13.6 -97Q0 -68 13.6 -97L15 -160Z"
        fill={ids.url('wine')}
      />
      <path
        d="M-15 -160H15"
        stroke={p.pale}
        strokeOpacity={0.8}
        strokeWidth={1.6}
      />
      <path
        d="M-9 -186L-8 -110"
        stroke={p.pale}
        strokeOpacity={0.7}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {/* The bubbles' strength sits on a group, since their rise sets each
          one's own opacity. */}
      <g opacity={0.85}>
        {bubbles.map((b, i) => (
          <circle
            key={i}
            className="bxs-rise"
            style={{ animationDelay: `-${b.delay}s` }}
            cx={b.x}
            cy={b.y}
            r={b.r}
            fill={p.pale}
          />
        ))}
      </g>
    </g>
  );
}

/** The toast: two flutes meeting under a string of bunting. */
function Toast({ c, seed }: { c: Paint; seed: number }) {
  const { p } = c;
  const flags = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const colors = [c.rose, p.body[0], p.warm, mix(c.rose, p.pale, 0.4)];
  const at = (t: number): [number, number] => [
    n(72 + 336 * t),
    n(50 + 4 * 24 * t * (1 - t)),
  ];
  return (
    <g>
      <path
        d="M72 50Q240 98 408 50"
        fill="none"
        stroke={p.dark ? p.pale : c.line}
        strokeOpacity={p.dark ? 0.5 : 0.6}
        strokeWidth={1.6}
      />
      {flags.map(i => {
        const [x, y] = at((i + 0.5) / flags.length);
        return (
          <path
            key={i}
            d={`M${n(x - 13)} ${n(y - 1)}L${n(x + 13)} ${n(y + 1)}L${x} ${n(y + 30)}Z`}
            fill={colors[i % colors.length]}
            {...rim(c.edge, 1, 0.45)}
          />
        );
      })}
      <Flute x={186} y={300} turn={12} c={c} seed={subSeed(seed, 11)} />
      <Flute x={294} y={300} turn={-12} c={c} seed={subSeed(seed, 12)} />
      <g filter={c.ids.url('glow')}>
        <Sparkle x={240} y={118} size={12} color={p.warm} />
      </g>
    </g>
  );
}

/** A tier's top edge with drips of icing, from x to x + w at y. */
const drips = (x: number, y: number, w: number): string => {
  const count = Math.round(w / 22);
  const step = w / count;
  let d = `M${x} ${y}`;
  for (let i = 0; i < count; i++) {
    const a = x + i * step;
    d += `Q${n(a + step / 2)} ${n(y + 14)} ${n(a + step)} ${y}`;
  }
  return `${d}V${n(y - 4)}H${x}Z`;
};

/** The cake: three tiers on a stand, flowers down them, two hearts on top. */
function Cake({ c, seed }: { c: Paint; seed: number }) {
  const next = random(seed);
  const { p, ids } = c;
  const tiers = [
    { x: 160, y: 226, w: 160, h: 66 },
    { x: 178, y: 168, w: 124, h: 58 },
    { x: 196, y: 118, w: 88, h: 50 },
  ];
  const flowers = [
    [206, 124, 9],
    [190, 150, 11],
    [200, 176, 10],
    [252, 196, 9],
    [276, 214, 12],
    [300, 232, 10],
    [306, 262, 12],
    [176, 270, 9],
  ];
  return (
    <g>
      <path d="M226 312H254L248 296H232Z" fill={ids.url('gold')} />
      <ellipse cx={240} cy={294} rx={104} ry={10} fill={ids.url('gold')} />
      {tiers.map(t => (
        <g key={t.y}>
          <path
            d={roundRect(t.x, t.y, t.w, t.h, 8)}
            fill={ids.url('icing')}
            {...rim(c.edge, 1.8, 0.55)}
          />
          <path d={drips(t.x + 2, t.y + 6, t.w - 4)} fill={c.paper} />
          <path
            d={`M${t.x + 4} ${t.y + t.h - 10}H${t.x + t.w - 4}`}
            stroke={c.rose}
            strokeOpacity={0.55}
            strokeWidth={3}
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
        </g>
      ))}
      {flowers.map(([x, y], i) => (
        <g key={i}>
          <Leaf
            x={x}
            y={y}
            turn={i % 2 === 0 ? -70 : 110}
            length={16}
            width={8}
            color={c.leaf}
          />
        </g>
      ))}
      {flowers.map(([x, y, r], i) => (
        <Blossom
          key={i}
          x={x}
          y={y}
          r={r}
          petal={pick(next, c.petals)}
          middle={p.warm}
          turn={n(between(next, 0, 72))}
        />
      ))}
      {[
        [230, 86, -8],
        [250, 82, 8],
      ].map(([x, y, turn]) => (
        <g key={x}>
          <path
            d={`M${x} ${y + 10}L${240} 118`}
            stroke={ids.url('gold')}
            strokeWidth={2.2}
          />
          <path
            d={heart(18)}
            transform={`translate(${x} ${y}) rotate(${turn})`}
            fill={c.rose}
            {...rim(shade(c.rose, -0.3), 1, 0.5)}
          />
        </g>
      ))}
    </g>
  );
}

/** The rings: standing in an open box, its lid lined with satin. */
function Rings({ c }: { c: Paint }) {
  const { p, ids } = c;
  return (
    <g>
      <path
        d="M168 206L180 108Q182 98 192 98H288Q298 98 300 108L312 206Z"
        fill={ids.url('velvet')}
        {...rim(c.edge, 2, 0.6)}
      />
      <path
        d="M182 198L192 116Q193 110 199 110H281Q287 110 288 116L298 198Z"
        fill={ids.url('satin')}
      />
      <path
        d={roundRect(150, 204, 180, 92, 12)}
        fill={ids.url('velvet')}
        {...rim(c.edge, 2, 0.6)}
      />
      <path
        d={roundRect(164, 198, 152, 40, 20)}
        fill={shade(p.body[1], p.dark ? -0.2 : -0.05)}
        {...rim(c.edge, 1.2, 0.4)}
      />
      <path
        d="M240 202V236"
        stroke={p.ink}
        strokeOpacity={0.3}
        strokeWidth={2}
      />
      <Ring x={214} y={194} rx={26} ry={30} stone c={c} />
      <Ring x={266} y={196} rx={24} ry={28} stone={false} c={c} />
      <path
        d="M150 244H330"
        stroke={shade(p.warm, -0.1)}
        strokeOpacity={0.7}
        strokeWidth={2}
      />
      <g filter={ids.url('glow')}>
        <Sparkle x={230} y={130} size={10} color={p.pale} />
      </g>
    </g>
  );
}

/** The bouquet: a dome of blossoms among leaves, its stems tied with a bow. */
function Bouquet({ c, seed }: { c: Paint; seed: number }) {
  const next = random(seed);
  const { p } = c;
  const stems = [-26, -14, -4, 6, 16, 26];
  const blossoms = [
    [180, 150, 16],
    [214, 118, 18],
    [254, 112, 19],
    [292, 140, 17],
    [196, 186, 17],
    [238, 156, 21],
    [282, 182, 17],
    [232, 198, 15],
    [162, 184, 12],
    [314, 176, 12],
    [266, 82, 12],
    [208, 84, 11],
  ];
  const leaves = [
    [150, 170, -110],
    [166, 120, -60],
    [204, 98, -20],
    [280, 94, 20],
    [318, 122, 60],
    [330, 168, 110],
    [178, 214, -140],
    [300, 210, 140],
  ];
  return (
    <g>
      {stems.map(dx => (
        <path
          key={dx}
          d={`M${240 + dx * 1.4} 200Q${240 + dx * 0.4} 240 ${240 + dx * 0.9} 302`}
          fill="none"
          stroke={mix(c.leaf, p.ink, 0.15)}
          strokeWidth={5}
          strokeLinecap="round"
        />
      ))}
      {leaves.map(([x, y, turn]) => (
        <Leaf
          key={`${x}-${y}`}
          x={x}
          y={y}
          turn={turn}
          length={44}
          width={20}
          color={c.leaf}
        />
      ))}
      {blossoms.map(([x, y, r], i) => (
        <Blossom
          key={i}
          x={x}
          y={y}
          r={r}
          petal={pick(next, c.petals)}
          middle={p.warm}
          turn={n(between(next, 0, 72))}
        />
      ))}
      <path
        d="M240 236Q216 220 206 236Q214 252 240 240Q266 252 274 236Q264 220 240 236Z"
        fill={c.rose}
        {...rim(shade(c.rose, -0.3), 1.2, 0.6)}
      />
      <path
        d="M236 240Q226 268 214 284M244 240Q256 270 270 282"
        fill="none"
        stroke={c.rose}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx={240} cy={238} r={6} fill={shade(c.rose, -0.15)} />
    </g>
  );
}

/** A sealed letter centred on (x, y), turned `turn` degrees. */
function Letter({
  x,
  y,
  turn,
  c,
}: {
  x: number;
  y: number;
  turn: number;
  c: Paint;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path
        d={roundRect(-44, -27, 88, 54, 5)}
        fill={c.ids.url('paper')}
        {...rim(c.edge, 1.6, 0.6)}
      />
      <path
        d="M-42 24L-10 0M42 24L10 0"
        fill="none"
        stroke={c.line}
        strokeOpacity={0.3}
        strokeWidth={1.4}
      />
      <path
        d="M-42 -25L-5 5Q0 9 5 5L42 -25"
        fill="none"
        stroke={c.edge}
        strokeOpacity={0.6}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <circle cy={5} r={10} fill={c.ids.url('seal')} />
      <g transform="translate(0 5)">
        <path d={heart(9)} fill={shade(c.rose, 0.55)} />
      </g>
    </g>
  );
}

/** The mailbox: on a post, its flag up, letters at its open door, flowers. */
function Mailbox({ c, seed }: { c: Paint; seed: number }) {
  const next = random(seed);
  const { p, ids } = c;
  const flowers = [
    [176, 272, 12],
    [208, 272, 11],
    [292, 258, 15],
    [322, 272, 12],
    [268, 278, 10],
  ];
  const hearts = [
    [122, 122, 16, -14],
    [146, 88, 22, 10],
    [118, 74, 12, -6],
  ];
  return (
    <g>
      <path
        d={roundRect(238, 184, 24, 120, 4)}
        fill={shade(p.warm, -0.15)}
        {...rim(shade(p.warm, -0.45), 1.6, 0.6)}
      />
      <path
        d="M256 192V300"
        stroke={shade(p.warm, -0.4)}
        strokeOpacity={0.4}
        strokeWidth={3}
      />
      {/* The box, its open end to the left. */}
      <path
        d="M196 88H320Q356 88 356 128V196H196Z"
        fill={ids.url('board')}
        {...rim(c.edge, 2, 0.6)}
      />
      <path
        d="M236 99H316Q336 99 342 114"
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.55}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path d="M234 180H355V188H234Z" fill={ids.url('gold')} />
      <g transform="translate(278 142)">
        <path
          d={heart(34)}
          fill={c.rose}
          {...rim(shade(c.rose, -0.3), 1.2, 0.5)}
        />
      </g>
      <path
        d="M156 196V128Q156 88 196 88Q236 88 236 128V196Z"
        fill={mix(p.body[1], p.pale, p.dark ? 0.1 : 0.25)}
        {...rim(c.edge, 2, 0.6)}
      />
      <path
        d="M166 196V130Q166 98 196 98Q226 98 226 130V196Z"
        fill={shade(p.body[2], -0.35)}
      />
      {/* The door, hanging open below the letters. */}
      <path
        d="M158 196H234V206Q234 244 196 244Q158 244 158 206Z"
        fill={ids.url('board')}
        {...rim(c.edge, 2, 0.6)}
      />
      <circle cx={196} cy={230} r={5} fill={ids.url('gold')} />
      <Letter x={186} y={146} turn={-20} c={c} />
      <Letter x={174} y={174} turn={-6} c={c} />
      <path
        d="M320 150V56"
        stroke={shade(c.rose, -0.3)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M320 56H362L352 70L362 84H320Z"
        fill={c.rose}
        {...rim(shade(c.rose, -0.3), 1.4, 0.6)}
      />
      <circle cx={320} cy={150} r={6} fill={ids.url('gold')} />
      {hearts.map(([x, y, size, turn]) => (
        <path
          key={x}
          d={heart(size)}
          transform={`translate(${x} ${y}) rotate(${turn})`}
          fill={c.rose}
          opacity={0.85}
        />
      ))}
      {flowers.map(([x, y, r]) => (
        <g key={x}>
          <path
            d={`M${x} ${y}V303`}
            stroke={c.leaf}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Leaf
            x={x}
            y={302}
            turn={-48}
            length={26}
            width={13}
            color={c.leaf}
          />
          <Leaf x={x} y={302} turn={48} length={26} width={13} color={c.leaf} />
          <Blossom
            x={x}
            y={y}
            r={r}
            petal={pick(next, c.petals)}
            middle={p.warm}
            turn={n(between(next, 0, 72))}
          />
        </g>
      ))}
    </g>
  );
}

export function WeddingSpots(props: WeddingSpotsProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('wedding-spots', props.idPrefix);
  const p = paletteFor(props, 'blush');
  const next = random(subSeed(seed, 1));

  // The specks sit on the page, not on a field of the scene's own, so a light
  // palette's take a rose that reads on a light page, never its white.
  const speck = p.dark ? p.pale : mix(p.glow, p.body[1], 0.45);
  const c: Paint = {
    p,
    ids,
    edge: p.dark ? p.glow : mix(p.glow, p.ink, 0.15),
    paper: p.dark ? mix(p.pale, p.body[0], 0.1) : p.pale,
    rose: p.glow,
    leaf: mix('#7fb98a', p.glow, 0.15),
    line: p.dark ? p.body[2] : mix(p.ink, p.body[0], 0.4),
    petals: [
      mix(p.glow, p.pale, 0.4),
      p.pale,
      mix(p.body[0], p.pale, 0.3),
      mix(p.warm, p.pale, 0.45),
      shade(p.glow, 0.15),
    ],
  };
  const veil = p.dark ? p.pale : mix(p.pale, p.body[0], 0.3);
  const gold: [string, string, string] = [
    shade(p.warm, 0.45),
    p.warm,
    shade(p.warm, -0.3),
  ];
  const busy = (x: number, y: number) => x > 70 && x < 410 && y > 40 && y < 330;

  return (
    <SceneFrame
      {...props}
      name="wedding-spots"
      width={W}
      height={H}
      label={label}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, p.dark ? 0.3 : 0.2],
            [0.6, p.glow, p.dark ? 0.08 : 0.05],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('disc')}
          cx={0.45}
          cy={0.38}
          stops={[
            [0, mix(p.body[0], p.pale, 0.7), p.dark ? 0.3 : 0.9],
            [1, mix(p.body[0], p.pale, 0.35), p.dark ? 0.16 : 0.6],
          ]}
        />
        <Linear
          id={ids.id('paper')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, c.paper],
            [1, mix(c.paper, p.body[0], 0.14)],
          ]}
        />
        <Linear
          id={ids.id('board')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, mix(p.body[0], p.pale, 0.2)],
            [1, mix(p.body[0], p.body[1], 0.5)],
          ]}
        />
        <Linear
          id={ids.id('gold')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, gold[0]],
            [0.5, gold[1]],
            [1, gold[2]],
          ]}
        />
        <Linear
          id={ids.id('pen')}
          stops={[
            [0, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Radial
          id={ids.id('seal')}
          cx={0.4}
          cy={0.35}
          stops={[
            [0, shade(c.rose, 0.25)],
            [1, shade(c.rose, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('gown')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(c.paper, p.body[0], 0.18)],
            [0.45, c.paper],
            [1, mix(c.paper, p.body[0], 0.24)],
          ]}
        />
        <Linear
          id={ids.id('veil')}
          stops={[
            [0, veil, p.dark ? 0.4 : 0.85],
            [1, veil, p.dark ? 0.15 : 0.5],
          ]}
        />
        <Linear
          id={ids.id('photo')}
          stops={[
            [0, mix(p.glow, p.pale, 0.55)],
            [1, mix(p.body[0], p.pale, 0.45)],
          ]}
        />
        <Linear
          id={ids.id('wine')}
          stops={[
            [0, mix(p.warm, p.pale, 0.35)],
            [1, shade(p.warm, -0.05)],
          ]}
        />
        <Linear
          id={ids.id('icing')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(c.paper, p.body[0], 0.16)],
            [0.4, c.paper],
            [1, mix(c.paper, p.body[0], 0.22)],
          ]}
        />
        <Linear
          id={ids.id('velvet')}
          stops={[
            [0, shade(c.rose, 0.05)],
            [1, shade(c.rose, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('satin')}
          stops={[
            [0, mix(c.rose, p.pale, 0.75)],
            [1, mix(c.rose, p.pale, 0.45)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.4} />
      </defs>

      <ellipse cx={CX} cy={190} rx={236} ry={178} fill={ids.url('halo')} />
      <circle cx={CX} cy={180} r={128} fill={ids.url('disc')} />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 2)}
          count={16}
          box={{ x: 12, y: 48, width: 456, height: 264 }}
          palette={{ ...p, pale: speck }}
          options={{ r: [1.2, 2.8], avoid: busy, spacing: 34 }}
        />
      </g>
      <ellipse
        cx={CX}
        cy={FLOOR}
        rx={150}
        ry={8}
        fill={p.ink}
        opacity={p.dark ? 0.35 : 0.12}
      />

      {kind === 'plan' ? <Plan c={c} /> : null}
      {kind === 'gown' ? <Gown c={c} /> : null}
      {kind === 'album' ? <Album c={c} seed={subSeed(seed, 13)} /> : null}
      {kind === 'toast' ? <Toast c={c} seed={seed} /> : null}
      {kind === 'cake' ? <Cake c={c} seed={subSeed(seed, 14)} /> : null}
      {kind === 'rings' ? <Rings c={c} /> : null}
      {kind === 'bouquet' ? <Bouquet c={c} seed={subSeed(seed, 15)} /> : null}
      {kind === 'mailbox' ? <Mailbox c={c} seed={subSeed(seed, 16)} /> : null}

      <g filter={ids.url('glow')}>
        <Sparkle
          x={n(between(next, 56, 72))}
          y={n(between(next, 112, 132))}
          size={11}
          color={p.warm}
          className="bxs-twinkle"
          delay={0.3}
        />
        <Sparkle
          x={n(between(next, 392, 416))}
          y={n(between(next, 80, 110))}
          size={9}
          color={p.dark ? p.pale : c.rose}
          className="bxs-twinkle"
          delay={1.4}
        />
        <Sparkle
          x={n(between(next, 400, 424))}
          y={n(between(next, 236, 262))}
          size={7}
          color={speck}
          className="bxs-twinkle"
          delay={2.2}
        />
      </g>
    </SceneFrame>
  );
}
