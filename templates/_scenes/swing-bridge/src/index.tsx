/**
 * Swing bridge: an old steel swing bridge on its round pier in a harbor town,
 * seen from the quay. There are three kinds, by the `kind` prop: lying across
 * with a bus on it, stopped halfway through its turn, and turned out of the
 * way of the boats.
 *
 * One model in three dimensions, turned by an angle and projected, draws every
 * kind, so it's the same bridge and the same town in each. The middle of the
 * bridge sits in the middle of the frame. The seed picks the houses, the crowd
 * and the ripples.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  cos,
  kindOf,
  mix,
  n,
  paletteFor,
  pick,
  rad,
  random,
  shade,
  sin,
  smooth,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
/** Where the viewer stands, and how the picture is thrown on the page. */
const EYE = { y: 23, z: -130, f: 988, x: 600, horizon: 262 };
/** Half the water's width, the quay's height, half the span and half its width. */
const BANK = 51;
const TOP = 9;
const LEN = 49.5;
const HALF = 4.6;

const KINDS = {
  across:
    'A steel swing bridge lying across a harbor from quay to quay, a bus crossing it and a crowd waving from the near quay.',
  stuck:
    'A steel swing bridge stopped halfway through its turn over a harbor, boats waiting below it and a crowd watching from the near quay.',
  open: 'A steel swing bridge turned to lie along a harbor, out of the way of the boats, with a small ferry passing it.',
} as const;
export type SwingBridgeKind = keyof typeof KINDS;
/** How far round the bridge has turned, in degrees. */
const ANGLE: Record<SwingBridgeKind, number> = {
  across: 0,
  stuck: 33,
  open: 79,
};

type V3 = readonly [number, number, number];
const scaleAt = (z: number) => EYE.f / (z - EYE.z);
const P = ([x, y, z]: V3): Point => {
  const s = scaleAt(z);
  return [n(EYE.x + x * s), n(EYE.horizon - (y - EYE.y) * s)];
};
const poly = (...v: V3[]) => `M${v.map(a => P(a).join(' ')).join('L')}Z`;
const line = (...v: V3[]) => `M${v.map(a => P(a).join(' ')).join('L')}`;
const ring = (r: number, y: number, steps = 36) =>
  `M${Array.from({ length: steps }, (_, i) => P([r * cos(rad((360 * i) / steps)), y, r * sin(rad((360 * i) / steps))]).join(' ')).join('L')}Z`;

const ch = (c: string, i: number) =>
  parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const lit = (c: string, by: string, level: number) =>
  `#${[0, 1, 2]
    .map(i =>
      Math.min(255, Math.round((ch(c, i) * ch(by, i) * level) / 255))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

/** A house on a bank: its gable faces us and its other lit wall faces the water. */
interface House {
  side: 1 | -1;
  x: number;
  w: number;
  z: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  rows: number;
  cols: number;
}
const WALLS = [
  '#f6e3c5',
  '#f0b9a0',
  '#a9cfd6',
  '#f5d27a',
  '#e9e7e0',
  '#c5d8b4',
  '#e7a58e',
  '#b9c6e3',
] as const;
const ROOFS = ['#8c4a3c', '#5b6677', '#a35a42', '#4d5a66'] as const;

export interface SwingBridgeProps extends SceneProps {
  kind?: SwingBridgeKind;
}

export function SwingBridge(props: SwingBridgeProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('swing-bridge', props.idPrefix);
  const p = paletteFor(props, 'day');
  const light = mix(p.warm, p.pale, 0.35);
  const t = (c: string, level = 0.62) =>
    p.dark
      ? lit(c, mix(light, p.field[2], 0.45), level)
      : mix(c, p.field[2], 0.06);
  const haze = (c: string, a: number) => mix(c, p.field[1], a);

  const steel = t('#cc4630', 0.95),
    steelDark = shade(steel, -0.32),
    steelLit = shade(steel, 0.22);
  const stone = t('#b9b3a6'),
    stoneDark = shade(stone, -0.22),
    road = t('#8f949b');
  const water = p.dark ? mix(p.field[1], p.glow, 0.12) : '#7fc0d6';
  const deep = p.dark ? mix(p.field[0], p.ink, 0.2) : '#3f8cab';
  const a = rad(ANGLE[kind]),
    c = cos(a),
    s = sin(a);
  /** A point on the bridge, by its place along, up and across it, where the turn has put it. */
  const B = (u: number, y: number, v: number): V3 => [
    u * c + v * s,
    TOP + y,
    -u * s + v * c,
  ];
  const rise = (u: number) => {
    const k = Math.abs(u) / LEN;
    return 3.6 + 12.4 * (1 - k * k);
  };

  const PANELS = 12;
  const joints = Array.from(
    { length: PANELS + 1 },
    (_, i) => -LEN + (2 * LEN * i) / PANELS
  );
  const truss = (v: number, near: boolean) => {
    const col = near ? steel : steelDark;
    const bars: { d: string; w: number; z: number }[] = [];
    const add = (q: V3, r: V3, w: number) =>
      bars.push({
        d: line(q, r),
        w: w * scaleAt((q[2] + r[2]) / 2),
        z: (q[2] + r[2]) / 2,
      });
    joints.forEach((u, i) => {
      add(B(u, 0, v), B(u, rise(u), v), 0.5);
      if (i === PANELS) return;
      const w = joints[i + 1];
      add(B(u, rise(u), v), B(w, rise(w), v), 1.05);
      add(B(u, 0, v), B(w, 0, v), 0.95);
      if (i < PANELS / 2) add(B(u, 0, v), B(w, rise(w), v), 0.42);
      else add(B(u, rise(u), v), B(w, 0, v), 0.42);
    });
    return bars
      .sort((q, r) => r.z - q.z)
      .map((b, i) => (
        <path
          key={i}
          d={b.d}
          stroke={col}
          strokeWidth={n(b.w)}
          strokeLinecap="round"
          fill="none"
        />
      ));
  };

  const pickFrom = random(subSeed(seed, 1));
  const houses: House[] = [];
  for (const side of [-1, 1] as const) {
    let z = side < 0 ? 15 : 17;
    for (let i = 0; i < 9; i++) {
      const d = between(pickFrom, 11, 15);
      houses.push({
        side,
        x: BANK + 5.5,
        w: between(pickFrom, 12, 16),
        z,
        d,
        h: between(pickFrom, 12, 19),
        wall: WALLS[(i + (side > 0 ? 3 : 0)) % WALLS.length],
        roof: pick(pickFrom, ROOFS),
        rows: 2,
        cols: 2,
      });
      z += d + (i === 3 ? 9 : 1.2);
    }
    // A second street behind the first.
    z = 22;
    for (let i = 0; i < 6; i++) {
      const d = between(pickFrom, 14, 18);
      houses.push({
        side,
        x: BANK + 24,
        w: between(pickFrom, 14, 18),
        z,
        d,
        h: between(pickFrom, 19, 25),
        wall: WALLS[(i * 3 + 1) % WALLS.length],
        roof: pick(pickFrom, ROOFS),
        rows: 3,
        cols: 2,
      });
      z += d + 6;
    }
  }
  houses.sort((q, r) => r.z - q.z || r.x - q.x);
  const win = p.dark ? mix(p.warm, p.pale, 0.25) : '#5f86a3';
  const winOff = p.dark ? shade(t('#54657c'), -0.2) : '#7fa3b8';

  const drawHouse = (h: House, key: number) => {
    const X = (x: number) => h.side * x;
    const far = Math.min(0.62, h.z / 230);
    const wall = haze(t(h.wall), far),
      side = haze(shade(t(h.wall), -0.13), far),
      roof = haze(t(h.roof), far);
    const roofLit = haze(shade(t(h.roof), 0.14), far);
    const y1 = TOP + h.h,
      peak = y1 + h.w * 0.42,
      xm = h.x + h.w / 2,
      z1 = h.z + h.d,
      x1 = h.x + h.w;
    const frame = haze(t('#ffffff', 0.7), far);
    return (
      <g key={key}>
        <path
          d={poly(
            [X(h.x), TOP, h.z],
            [X(h.x), y1, h.z],
            [X(h.x), y1, z1],
            [X(h.x), TOP, z1]
          )}
          fill={side}
        />
        <path
          d={poly(
            [X(h.x - 0.6), y1 - 0.5, h.z - 0.6],
            [X(xm), peak + 0.4, h.z - 0.6],
            [X(xm), peak + 0.4, z1],
            [X(h.x - 0.6), y1 - 0.5, z1]
          )}
          fill={roofLit}
        />
        <path
          d={poly(
            [X(h.x), TOP, h.z],
            [X(h.x), y1, h.z],
            [X(xm), peak, h.z],
            [X(x1), y1, h.z],
            [X(x1), TOP, h.z]
          )}
          fill={wall}
        />
        <path
          d={line(
            [X(h.x - 0.8), y1 - 0.6, h.z - 0.6],
            [X(xm), peak + 0.5, h.z - 0.6],
            [X(x1 + 0.8), y1 - 0.6, h.z - 0.6]
          )}
          fill="none"
          stroke={roof}
          strokeWidth={n(1.1 * scaleAt(h.z))}
          strokeLinejoin="round"
        />
        {Array.from({ length: h.rows * h.cols }, (_, i) => {
          const r = Math.floor(i / h.cols),
            k = i % h.cols;
          const wx = h.x + h.w * (0.18 + k * 0.38),
            wy = TOP + 3.6 + (r * (h.h - 2)) / h.rows,
            ww = h.w * 0.24,
            wh = h.h / h.rows - 4;
          const on = pickFrom() > (p.dark ? 0.3 : 0.5);
          return (
            <path
              key={i}
              d={poly(
                [X(wx), wy, h.z],
                [X(wx), wy + wh, h.z],
                [X(wx + ww), wy + wh, h.z],
                [X(wx + ww), wy, h.z]
              )}
              fill={haze(on ? win : winOff, far * 0.8)}
              stroke={frame}
              strokeWidth={n(0.45 * scaleAt(h.z))}
            />
          );
        })}
        {[0.3, 0.68].flatMap(at =>
          Array.from({ length: h.rows }, (_, r) => {
            const wz = h.z + h.d * at - 1.2,
              wy = TOP + 3.6 + (r * (h.h - 2)) / h.rows,
              wh = h.h / h.rows - 4;
            return (
              <path
                key={`${at}-${r}`}
                d={poly(
                  [X(h.x), wy, wz],
                  [X(h.x), wy + wh, wz],
                  [X(h.x), wy + wh, wz + 2.6],
                  [X(h.x), wy, wz + 2.6]
                )}
                fill={haze(pickFrom() > 0.4 ? win : winOff, far * 0.8)}
              />
            );
          })
        )}
      </g>
    );
  };

  // The bell tower on the left bank, which the town and its paper are known by.
  const tower = (() => {
    const z = 78,
      x0 = -BANK - 23,
      x1 = -BANK - 11,
      d = 12,
      top = TOP + 50,
      f = 0.24;
    const wall = haze(t('#e8dcc6'), f),
      side = haze(shade(t('#e8dcc6'), -0.14), f),
      cap = haze(t('#4f7f78'), f);
    const xm = (x0 + x1) / 2;
    const arch = (y: number, h: number, w: number) => {
      const [l, b] = P([xm - w / 2, y, z]);
      const [r, u] = P([xm + w / 2, y + h, z]);
      const q = (r - l) / 2;
      return `M${l} ${b}V${n(u + q)}A${n(q)} ${n(q)} 0 0 1 ${r} ${n(u + q)}V${b}Z`;
    };
    const [bx, by] = P([xm, top - 5, z]);
    return (
      <g>
        <path
          d={poly(
            [x1, TOP, z],
            [x1, top, z],
            [x1, top, z + d],
            [x1, TOP, z + d]
          )}
          fill={side}
        />
        <path
          d={poly([x0, TOP, z], [x0, top, z], [x1, top, z], [x1, TOP, z])}
          fill={wall}
        />
        <path
          d={arch(top - 12.5, 10, 6)}
          fill={haze(p.dark ? mix(p.warm, p.ink, 0.45) : '#4b5d6b', f * 0.6)}
        />
        <path
          d={`M${n(bx - 11)} ${n(by + 10)}q4 -4 4 -11a7 7 0 0 1 14 0q0 7 4 11Z`}
          fill={p.warm}
        />
        <circle cx={bx} cy={n(by + 12)} r={2.6} fill={shade(p.warm, -0.25)} />
        <circle
          cx={P([xm, top - 18.5, z])[0]}
          cy={P([xm, top - 18.5, z])[1]}
          r={13}
          fill={haze(t('#ffffff', 0.9), f * 0.4)}
          stroke={cap}
          strokeWidth={2.5}
        />
        <path
          d={{
            across: [
              [2, 5.4],
              [7.4, 4.2],
            ],
            stuck: [
              [1, -5.6],
              [7.4, 4.2],
            ],
            open: [
              [0, 5.6],
              [0, -8.6],
            ],
          }[kind]
            .map(([x, y]) => `M${P([xm, top - 18.5, z]).join(' ')}l${x} ${y}`)
            .join('')}
          stroke={p.ink}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <path
          d={poly(
            [x0 - 1, top, z - 1],
            [x1 + 1, top, z - 1],
            [x1 + 1, top + 1.6, z - 1],
            [x0 - 1, top + 1.6, z - 1]
          )}
          fill={haze(t('#cfc2a8'), f)}
        />
        <path
          d={poly(
            [x1 + 1, top + 1.6, z - 1],
            [xm, top + 12, z + d / 2],
            [x1 + 1, top + 1.6, z + d + 1]
          )}
          fill={shade(cap, -0.12)}
        />
        <path
          d={poly(
            [x0 - 1, top + 1.6, z - 1],
            [xm, top + 12, z + d / 2],
            [x1 + 1, top + 1.6, z - 1]
          )}
          fill={cap}
        />
        <path
          d={line([xm, top + 11.5, z + d / 2], [xm, top + 15.5, z + d / 2])}
          stroke={p.warm}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>
    );
  })();

  /** A sailing boat, about one unit to the meter, at a place on the water. */
  const sail = (
    x: number,
    z: number,
    size: number,
    hull: string,
    cloth: string,
    flip: 1 | -1,
    up: boolean,
    key: string
  ) => {
    const [cx, cy] = P([x, 0, z]),
      k = n(scaleAt(z) * size);
    return (
      <g key={key} transform={`translate(${cx} ${cy})`}>
        <ellipse
          cx={0}
          cy={n(k * 0.5)}
          rx={n(k * 6)}
          ry={n(k * 0.7)}
          fill={deep}
          opacity={0.35}
        />
        <g
          className="bxs-bob"
          style={{ animationDelay: `${n(Math.abs(x) * 0.13)}s` }}
        >
          <g transform={`scale(${n(k * flip)} ${k})`}>
            <path
              d="M0 -1V-13"
              stroke={t('#6b4a33')}
              strokeWidth={0.35}
              strokeLinecap="round"
            />
            {up ? (
              <>
                <path
                  d="M0.4 -12.6Q5.6 -6.5 5.4 -2.4H0.4Z"
                  fill={t(cloth, 0.95)}
                />
                <path
                  d="M-0.4 -11.4Q-3.4 -6 -4.2 -2.6H-0.4Z"
                  fill={shade(t(cloth, 0.95), -0.1)}
                />
              </>
            ) : (
              <path
                d="M0.3 -2.9H5.2"
                stroke={t(cloth, 0.95)}
                strokeWidth={0.9}
                strokeLinecap="round"
              />
            )}
            <path d="M0 -13l2.2 0.7l-2.2 0.7Z" fill={p.warm} />
            <path
              d="M-5 -1.7H6.1Q5.2 0.7 3.4 0.8H-3.3Q-4.6 0.6 -5 -1.7Z"
              fill={t(hull, 0.95)}
            />
            <path
              d="M-4.9 -1.3H5.9"
              stroke={p.pale}
              strokeWidth={0.3}
              strokeOpacity={0.8}
            />
          </g>
        </g>
      </g>
    );
  };
  const ferry = (x: number, z: number, size: number) => {
    const [cx, cy] = P([x, 0, z]),
      k = n(scaleAt(z) * size);
    return (
      <g transform={`translate(${cx} ${cy})`}>
        <ellipse
          cx={0}
          cy={n(k * 0.6)}
          rx={n(k * 9)}
          ry={n(k * 0.9)}
          fill={deep}
          opacity={0.4}
        />
        <g className="bxs-bob">
          <g transform={`scale(${k})`}>
            <path
              d="M-9.4 0.5l-4 0.5M-9 1.4l-6 0.6"
              stroke={p.pale}
              strokeWidth={0.28}
              strokeLinecap="round"
              opacity={0.8}
            />
            <rect
              x={-4.6}
              y={-5.6}
              width={8}
              height={3.8}
              rx={0.5}
              fill={t('#fbf6ea', 0.95)}
            />
            <rect
              x={-5.2}
              y={-6.3}
              width={9.2}
              height={1}
              rx={0.5}
              fill={steel}
            />
            {[-3.9, -1.9, 0.1].map(wx => (
              <rect
                key={wx}
                x={wx}
                y={-4.7}
                width={1.4}
                height={1.3}
                rx={0.25}
                fill={win}
              />
            ))}
            <rect
              x={-1.6}
              y={-8.8}
              width={1.5}
              height={2.6}
              rx={0.2}
              fill={p.warm}
            />
            <path
              d="M-8 -2.2H8.6Q7.6 0.9 5.6 1H-6Q-7.6 0.8 -8 -2.2Z"
              fill={t('#2f5d73', 0.95)}
            />
            <path d="M-7.8 -1.6H8.3" stroke={p.pale} strokeWidth={0.35} />
            {[4.6, 5.9].map((px, i) => (
              <g key={px}>
                <circle cx={px} cy={-5} r={0.55} fill={t('#d9a07c', 0.9)} />
                <rect
                  x={n(px - 0.6)}
                  y={-4.4}
                  width={1.2}
                  height={2.3}
                  rx={0.5}
                  fill={t(i ? '#e0a52f' : '#5b6fb0', 0.95)}
                />
              </g>
            ))}
          </g>
        </g>
      </g>
    );
  };

  const crowd = random(subSeed(seed, 5));
  const TOPS = [
    '#d9573f',
    '#e9b23a',
    '#3c7f86',
    '#5867a8',
    '#f2ead9',
    '#7c9c5a',
    '#c77b9b',
    '#39506b',
  ] as const;
  const HAIR = [
    '#3a2a22',
    '#7a4b2b',
    '#c9a263',
    '#22222a',
    '#a9a6a2',
    '#8b3f2a',
  ] as const;
  const SKIN = ['#f0c8a8', '#c98e66', '#8a5a3c', '#e3b18b', '#6b4430'] as const;
  const people = Array.from({ length: 21 }, (_, i) => ({
    x: n(18 + i * 58 + between(crowd, -13, 13)),
    y: n(between(crowd, 612, 650)),
    h: between(crowd, 0.86, 1.1),
    top: TOPS[(i * 5 + Math.floor(crowd() * 3)) % TOPS.length],
    hair: pick(crowd, HAIR),
    skin: pick(crowd, SKIN),
    wave: kind === 'across' ? crowd() > 0.42 : crowd() > 0.9,
    hat: crowd() > 0.72,
    kid: crowd() > 0.82,
    long: crowd() > 0.55,
    flag: crowd() > 0.55,
  }))
    .filter(q => kind !== 'open' || q.x < 250 || q.x > 1040)
    .sort((q, r) => q.y - r.y);
  const person = (q: (typeof people)[number], i: number) => {
    const skin = t(q.skin, 0.8),
      top = t(q.top, 0.85),
      hair = t(q.hair, 0.8);
    return (
      <g key={i} transform={`translate(${q.x} ${q.y}) scale(${n(q.h)})`}>
        {q.wave ? (
          <>
            <path
              d="M15 -44Q27 -58 25 -84"
              stroke={top}
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
            />
            <circle cx={25} cy={-89} r={5.5} fill={skin} />
            {q.flag ? (
              <>
                <path
                  d="M25 -88V-122"
                  stroke={t('#6b4a33')}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                <path
                  d="M25 -122q11 -5 22 0v14q-11 -5 -22 0Z"
                  fill={i % 2 ? p.warm : steel}
                />
              </>
            ) : null}
          </>
        ) : null}
        <path d="M-21 60V-30Q-21 -50 0 -51Q21 -50 21 -30V60Z" fill={top} />
        <path
          d="M21 -30Q21 -50 0 -51Q9 -44 9 -26V60H21Z"
          fill={p.ink}
          opacity={0.12}
        />
        <rect x={-5} y={-58} width={10} height={11} fill={shade(skin, -0.15)} />
        <circle cx={0} cy={-69} r={14} fill={skin} />
        {q.hat ? (
          <>
            <path d="M-14.5 -61V-70h29V-61Q0 -52 -14.5 -61Z" fill={hair} />
            <path d="M-15 -69a15 15 0 0 1 30 0Z" fill={shade(top, 0.25)} />
            <path
              d="M-22 -69h44"
              stroke={shade(top, 0.12)}
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d={
              q.long
                ? 'M-15 -44V-69a15 15 0 0 1 30 0V-44Q0 -37 -15 -44Z'
                : 'M-14.5 -61V-70a14.5 14.5 0 0 1 29 0V-61Q0 -52 -14.5 -61Z'
            }
            fill={hair}
          />
        )}
        {q.kid ? (
          <g transform="translate(0 -84)">
            <path
              d="M-12 8v-14q0 -12 12 -12t12 12v14Z"
              fill={t(TOPS[(i + 2) % 8], 0.85)}
            />
            <circle cx={0} cy={-27} r={10.5} fill={skin} />
            <path
              d="M-10.5 -23v-4a10.5 10.5 0 0 1 21 0v4Q0 -16 -10.5 -23Z"
              fill={t(HAIR[(i + 1) % 6], 0.8)}
            />
          </g>
        ) : null}
      </g>
    );
  };

  const wet = random(subSeed(seed, 3));
  const ripples = Array.from({ length: 58 }, () => {
    const z = -84 + 210 * wet() * wet();
    const x = between(wet, -46, 46),
      w = between(wet, 2, 6);
    const [x0, y0] = P([x, 0, z]),
      [x1] = P([x + w, 0, z]);
    return { d: `M${x0} ${y0}H${x1}`, w: n(Math.min(2.6, scaleAt(z) * 0.2)) };
  });
  const sunAt =
    kind === 'stuck'
      ? { x: 905, y: 70, r: 34 }
      : kind === 'across'
        ? { x: 820, y: 118, r: 40 }
        : { x: 500, y: 196, r: 36 };
  const clouds = [
    [250, 70, 92, 17],
    [1010, 112, 78, 14],
    [640, 48, 60, 11],
  ] as const;
  const lampAt = (x: number, z: number, key: string) => {
    const [x0, y0] = P([x, TOP, z]),
      [, y1] = P([x, TOP + 11, z]);
    return (
      <g key={key}>
        <path
          d={`M${x0} ${y0}V${y1}`}
          stroke={shade(steelDark, -0.3)}
          strokeWidth={n(scaleAt(z) * 0.5)}
          strokeLinecap="round"
        />
        {p.dark ? (
          <circle
            className="bxs-pulse"
            cx={x0}
            cy={y1}
            r={n(scaleAt(z) * 5.5)}
            fill={ids.url('lamp')}
          />
        ) : null}
        <circle
          cx={x0}
          cy={y1}
          r={n(scaleAt(z) * 0.95)}
          fill={p.dark ? mix(p.warm, p.pale, 0.5) : t('#fff6dc')}
        />
      </g>
    );
  };

  const deckY = 0.9;
  const bridge = (
    <g>
      {/* The deck's underside and edges, then the far truss, what is on the deck, and the near truss. */}
      <path
        d={poly(
          B(-LEN, -2, -HALF),
          B(LEN, -2, -HALF),
          B(LEN, -2, HALF),
          B(-LEN, -2, HALF)
        )}
        fill={shade(steelDark, -0.35)}
      />
      <path
        d={poly(
          B(-LEN, deckY, -HALF),
          B(LEN, deckY, -HALF),
          B(LEN, deckY, HALF),
          B(-LEN, deckY, HALF)
        )}
        fill={road}
      />
      <path
        d={line(B(-LEN, deckY, 0), B(LEN, deckY, 0))}
        stroke={p.pale}
        strokeOpacity={0.6}
        strokeWidth={1.6}
        strokeDasharray="12 10"
      />
      <g>{truss(HALF, false)}</g>
      {joints.slice(3, 10).map(u => (
        <path
          key={u}
          d={line(B(u, rise(u), -HALF), B(u, rise(u), HALF))}
          stroke={steelDark}
          strokeWidth={n(0.5 * scaleAt(B(u, 0, 0)[2]))}
        />
      ))}
      {kind === 'across'
        ? (() => {
            const x0 = -25,
              x1 = 1,
              zf = -2.6,
              zb = 2.6,
              lo = TOP + 2,
              hi = TOP + 9.4;
            const body = t('#2b6f9e', 0.95);
            return (
              <g>
                <path
                  d={poly(
                    [x0, hi, zf],
                    [x1, hi, zf],
                    [x1, hi, zb],
                    [x0, hi, zb]
                  )}
                  fill={shade(body, 0.35)}
                />
                <path
                  d={poly(
                    [x1, lo, zf],
                    [x1, hi, zf],
                    [x1, hi, zb],
                    [x1, lo, zb]
                  )}
                  fill={shade(body, -0.2)}
                />
                <path
                  d={poly(
                    [x0, lo, zf],
                    [x0, hi, zf],
                    [x1, hi, zf],
                    [x1, lo, zf]
                  )}
                  fill={body}
                  strokeLinejoin="round"
                  stroke={body}
                  strokeWidth={4}
                />
                <path
                  d={poly(
                    [x0, lo + 1.3, zf],
                    [x0, lo + 2.3, zf],
                    [x1, lo + 2.3, zf],
                    [x1, lo + 1.3, zf]
                  )}
                  fill={p.warm}
                />
                {[0, 1, 2, 3, 4].map(i => (
                  <path
                    key={i}
                    d={poly(
                      [x0 + 1.3 + i * 5, lo + 3.3, zf],
                      [x0 + 1.3 + i * 5, hi - 0.9, zf],
                      [x0 + 5.5 + i * 5, hi - 0.9, zf],
                      [x0 + 5.5 + i * 5, lo + 3.3, zf]
                    )}
                    fill={p.dark ? mix(p.warm, p.pale, 0.5) : '#d8eef5'}
                    stroke={shade(body, -0.25)}
                    strokeWidth={1.4}
                  />
                ))}
                {[0, 1, 2, 4].map(i => {
                  const [hx, hy] = P([x0 + 3.4 + i * 5, lo + 4.4, zf]);
                  return (
                    <g key={i}>
                      <circle
                        cx={hx}
                        cy={n(hy - 5)}
                        r={5.4}
                        fill={t(SKIN[i % 5], 0.8)}
                      />
                      <path
                        d={`M${n(hx - 5.6)} ${n(hy - 5)}a5.6 5.6 0 0 1 11.2 0Z`}
                        fill={t(HAIR[i], 0.8)}
                      />
                    </g>
                  );
                })}
                {[x0 + 5, x1 - 5].map(x => {
                  const [wx, wy] = P([x, TOP + 2.1, zf]);
                  return (
                    <g key={x}>
                      <circle cx={wx} cy={wy} r={11} fill={p.ink} />
                      <circle cx={wx} cy={wy} r={4.6} fill={t('#c9ced2')} />
                    </g>
                  );
                })}
              </g>
            );
          })()
        : null}
      <path
        d={poly(
          B(-LEN, -2, -HALF),
          B(-LEN, 0.9, -HALF),
          B(LEN, 0.9, -HALF),
          B(LEN, -2, -HALF)
        )}
        fill={steel}
      />
      <path
        d={line(B(-LEN, 0.9, -HALF), B(LEN, 0.9, -HALF))}
        stroke={steelLit}
        strokeWidth={2.4}
      />
      {ANGLE[kind] > 5 ? (
        <path
          d={poly(
            B(LEN, -2, -HALF),
            B(LEN, 0.9, -HALF),
            B(LEN, 0.9, HALF),
            B(LEN, -2, HALF)
          )}
          fill={shade(steel, -0.18)}
        />
      ) : null}
      <g>{truss(-HALF, true)}</g>
      {/* The keeper's cabin, at the top of the middle frame. */}
      {(() => {
        const lo = 15.6,
          hi = 22,
          r = 3.9,
          cabin = t('#f7efdd', 0.95);
        const faces = (
          [
            [[-r, -r], [r, -r], 0],
            [[r, -r], [r, r], -0.14],
            [[r, r], [-r, r], -0.2],
            [[-r, r], [-r, -r], -0.1],
          ] as const
        )
          .map(([q, w, k]) => ({
            q,
            r: w,
            z: B((q[0] + w[0]) / 2, 0, (q[1] + w[1]) / 2)[2],
            f: shade(cabin, k),
          }))
          .sort((q, w) => w.z - q.z);
        const apex = B(0, hi + 4.4, 0);
        return (
          <g>
            {faces.map((f, i) => (
              <g key={i}>
                <path
                  d={poly(
                    B(f.q[0], lo, f.q[1]),
                    B(f.q[0], hi, f.q[1]),
                    B(f.r[0], hi, f.r[1]),
                    B(f.r[0], lo, f.r[1])
                  )}
                  fill={f.f}
                />
                {i > 1
                  ? (() => {
                      const L = (k: number, y: number) =>
                        B(
                          f.q[0] + (f.r[0] - f.q[0]) * k,
                          y,
                          f.q[1] + (f.r[1] - f.q[1]) * k
                        );
                      return (
                        <path
                          d={poly(
                            L(0.16, lo + 2),
                            L(0.16, hi - 0.8),
                            L(0.84, hi - 0.8),
                            L(0.84, lo + 2)
                          )}
                          fill={win}
                        />
                      );
                    })()
                  : null}
              </g>
            ))}
            {faces.map((f, i) => (
              <path
                key={`r${i}`}
                d={poly(
                  B(f.q[0] * 1.25, hi, f.q[1] * 1.25),
                  apex,
                  B(f.r[0] * 1.25, hi, f.r[1] * 1.25)
                )}
                fill={shade(t('#3f6d68'), i * 0.07 - 0.08)}
              />
            ))}
            <path
              d={line(apex, B(0, hi + 11, 0))}
              stroke={steelDark}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            {(() => {
              const [fx, fy] = P(B(0, hi + 11, 0));
              return (
                <path
                  d={`M${fx} ${fy}q13 -6 25 0t24 -1v17q-12 6 -24 1t-25 0Z`}
                  fill={p.warm}
                />
              );
            })()}
          </g>
        );
      })()}
    </g>
  );

  return (
    <SceneFrame
      {...props}
      name="swing-bridge"
      width={W}
      height={H}
      label={label}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={
            p.dark
              ? [
                  [0, p.field[0]],
                  [0.6, p.field[1]],
                  [1, mix(p.field[2], p.glow, 0.25)],
                ]
              : kind === 'stuck'
                ? [
                    [0, '#a9d6ee'],
                    [0.7, '#dff1f7'],
                    [1, '#f6f6ec'],
                  ]
                : kind === 'across'
                  ? [
                      [0, '#9fcbe2'],
                      [0.55, '#f5e3c0'],
                      [1, '#f9c995'],
                    ]
                  : [
                      [0, '#b9cfe6'],
                      [0.6, '#f6d9cf'],
                      [1, '#fbc9a8'],
                    ]
          }
        />
        <Linear
          id={ids.id('water')}
          stops={
            p.dark
              ? [
                  [0, mix(water, p.glow, 0.2)],
                  [1, deep],
                ]
              : [
                  [0, kind === 'stuck' ? '#b9dfe8' : '#f2d8b4'],
                  [0.35, water],
                  [1, deep],
                ]
          }
        />
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.dark ? p.pale : '#fff3cf', 0.95],
            [0.3, p.warm, 0.35],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.65],
            [0.4, p.warm, 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('drum')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(stone, 0.12)],
            [0.45, stone],
            [1, shade(stone, -0.32)],
          ]}
        />
      </defs>
      <rect width={W} height={300} fill={ids.url('sky')} />
      {p.dark ? (
        <Stars
          seed={subSeed(seed, 9)}
          count={70}
          box={{ x: 0, y: 0, width: W, height: 170 }}
          palette={p}
          options={{ r: [0.5, 1.5], spacing: 20 }}
        />
      ) : null}
      <circle
        cx={sunAt.x}
        cy={sunAt.y}
        r={n(sunAt.r * 4.6)}
        fill={ids.url('sun')}
      />
      <circle
        cx={sunAt.x}
        cy={sunAt.y}
        r={p.dark ? n(sunAt.r * 0.62) : sunAt.r}
        fill={p.dark ? p.pale : '#fff1c4'}
      />
      {clouds.map(([x, y, rx, ry], i) => (
        <path
          key={i}
          className="bxs-drift"
          style={{ animationDelay: `${i * -5}s` }}
          d={`M${n(x - rx)} ${y + ry}a${n(ry * 0.95)} ${n(ry * 0.95)} 0 0 1 ${n(rx * 0.3)} ${n(-ry * 1.1)}a${n(rx * 0.34)} ${n(rx * 0.34)} 0 0 1 ${n(rx * 0.62)} ${n(-ry * 0.7)}a${n(rx * 0.29)} ${n(rx * 0.29)} 0 0 1 ${n(rx * 0.55)} ${n(ry * 0.6)}a${n(ry * 0.8)} ${n(ry * 0.8)} 0 0 1 ${n(rx * 0.36)} ${n(ry * 1.2)}Z`}
          fill={p.pale}
          opacity={p.dark ? 0.06 : 0.78}
        />
      ))}

      {/* Hills beyond the harbor mouth, and the sea between them. */}
      <path
        d={`${smooth([
          [-20, 246],
          [120, 196],
          [270, 214],
          [400, 180],
          [520, 226],
          [610, 262],
        ])}L-20 330Z`}
        fill={haze(t('#8fb7a2'), 0.45)}
      />
      <path
        d={`${smooth([
          [590, 262],
          [690, 222],
          [830, 190],
          [960, 206],
          [1080, 176],
          [1220, 210],
        ])}L1220 330L590 330Z`}
        fill={haze(t('#8fb7a2'), 0.36)}
      />
      <path
        d={`${smooth([
          [-20, 262],
          [140, 236],
          [300, 246],
          [430, 262],
        ])}L430 330H-20Z`}
        fill={haze(t('#6ea287'), 0.22)}
      />
      <path
        d={`${smooth([
          [770, 262],
          [900, 238],
          [1060, 232],
          [1220, 244],
        ])}L1220 330H770Z`}
        fill={haze(t('#6ea287'), 0.16)}
      />

      <rect
        y={EYE.horizon}
        width={W}
        height={H - EYE.horizon}
        fill={ids.url('water')}
      />
      {p.dark || kind !== 'stuck'
        ? Array.from({ length: 15 }, (_, i) => {
            const y = EYE.horizon + 6 + i * i * 1.25 + i * 2,
              w = 16 + i * 5 + (i % 3) * 9;
            return (
              <rect
                key={`g${i}`}
                className="bxs-twinkle"
                style={{ animationDelay: `${n(i * 0.21)}s` }}
                x={n(sunAt.x - w / 2 + ((i * 7) % 11) - 5)}
                y={n(y)}
                width={w}
                height={n(2 + i * 0.28)}
                rx={2}
                fill={p.dark ? p.pale : '#fff3cf'}
                opacity={n(p.dark ? 0.34 - i * 0.012 : 0.8 - i * 0.03)}
              />
            );
          })
        : null}
      {ripples.map((r, i) => (
        <path
          key={i}
          className={i % 3 ? undefined : 'bxs-twinkle'}
          style={i % 3 ? undefined : { animationDelay: `${n(i * 0.17)}s` }}
          d={r.d}
          stroke={p.pale}
          strokeWidth={r.w}
          strokeOpacity={p.dark ? 0.25 : 0.62}
          strokeLinecap="round"
        />
      ))}

      {sail(-9, 150, 1.5, '#c9563f', '#fffaf0', 1, true, 'far1')}
      {sail(13, 108, 1.3, '#2f5d73', '#f7d27e', -1, true, 'far2')}

      {/* The two banks: grass and quay top, and the wall down to the water. */}
      {([-1, 1] as const).map(q => (
        <g key={q}>
          <path
            d={poly(
              [q * BANK, TOP, -88],
              [q * BANK, TOP, 400],
              [q * 700, TOP, 400],
              [q * 260, TOP, -88]
            )}
            fill={t('#d9d2c1')}
          />
          <path
            d={poly(
              [q * (BANK + 4.5), TOP, 12],
              [q * (BANK + 4.5), TOP, 400],
              [q * 700, TOP, 400],
              [q * 300, TOP, 12]
            )}
            fill={haze(t('#9dbd8c'), 0.12)}
          />
          <path
            d={poly(
              [q * BANK, TOP, -HALF],
              [q * BANK, TOP, HALF],
              [q * 300, TOP, HALF],
              [q * 300, TOP, -HALF]
            )}
            fill={road}
          />
          <path
            d={line([q * (BANK + 2), TOP, 0], [q * 200, TOP, 0])}
            stroke={p.pale}
            strokeOpacity={0.6}
            strokeWidth={1.8}
            strokeDasharray="14 11"
          />
        </g>
      ))}
      {houses.filter(h => h.z > 62).map(drawHouse)}
      {tower}
      {houses.filter(h => h.z <= 62).map(drawHouse)}
      {([-1, 1] as const).map(q => (
        <g key={q}>
          <path
            d={poly(
              [q * BANK, TOP, -88],
              [q * BANK, TOP, 400],
              [q * BANK, -0.3, 400],
              [q * BANK, -0.3, -88]
            )}
            fill={q < 0 ? stone : shade(stone, -0.1)}
          />
          {[3, 6].map(y => (
            <path
              key={y}
              d={line([q * BANK, y, -88], [q * BANK, y, 300])}
              stroke={stoneDark}
              strokeWidth={1.4}
              strokeOpacity={0.6}
            />
          ))}
          <path
            d={poly(
              [q * BANK, 1.4, -88],
              [q * BANK, 1.4, 400],
              [q * BANK, -0.3, 400],
              [q * BANK, -0.3, -88]
            )}
            fill={t('#5f7f68')}
            opacity={0.75}
          />
          <path
            d={line([q * BANK, TOP, -88], [q * BANK, TOP, 400])}
            stroke={shade(stone, 0.35)}
            strokeWidth={3.2}
          />
          {[30, 58, 92].map(z => lampAt(q * (BANK + 2.4), z, `${q}${z}`))}
          {[14, 24, 40, 54, 78].map((z, i) => {
            const [x, y] = P([q * (BANK + 3), TOP, z]),
              k = scaleAt(z);
            return (
              <g key={z}>
                <rect
                  x={n(x - k * 0.75)}
                  y={n(y - k * 3.4)}
                  width={n(k * 1.5)}
                  height={n(k * 3.4)}
                  rx={n(k * 0.6)}
                  fill={t(TOPS[(i + (q > 0 ? 3 : 0)) % 8], 0.85)}
                />
                <circle
                  cx={x}
                  cy={n(y - k * 4.1)}
                  r={n(k * 0.72)}
                  fill={t(SKIN[i % 5], 0.8)}
                />
              </g>
            );
          })}
        </g>
      ))}

      {kind === 'stuck' ? (
        <>
          {sail(-31, 46, 1.25, '#3c7f86', '#fffaf0', 1, false, 'w1')}
          {sail(31, 40, 1.2, '#e0a52f', '#fffaf0', -1, false, 'w2')}
        </>
      ) : null}

      {/* The guard pier of timber piles, and the round stone pier the bridge turns on. */}
      {[-1, 1].map(q => (
        <g key={q}>
          {[44, 32, 20, 8, -6, -20, -32, -44].map(z => {
            const k = scaleAt(z);
            const [x, y] = P([q * 7.6, 0, z]);
            return (
              <rect
                key={z}
                x={n(x - k * 0.55)}
                y={n(y - k * 4.6)}
                width={n(k * 1.1)}
                height={n(k * 4.9)}
                fill={t('#7d5a3f')}
              />
            );
          })}
          <path
            d={poly(
              [q * 6.9, 4.6, 46],
              [q * 8.3, 4.6, 46],
              [q * 8.3, 4.6, -46],
              [q * 6.9, 4.6, -46]
            )}
            fill={t('#a98361')}
          />
          <path
            d={poly(
              [q * 6.9, 4.6, -46],
              [q * 8.3, 4.6, -46],
              [q * 8.3, 3.2, -46],
              [q * 6.9, 3.2, -46]
            )}
            fill={t('#7d5a3f')}
          />
          <path
            d={poly(
              [q * 6.9, 4.6, 46],
              [q * 6.9, 4.6, -46],
              [q * 6.9, 3.2, -46],
              [q * 6.9, 3.2, 46]
            )}
            fill={t('#6d4e36')}
          />
        </g>
      ))}
      <ellipse
        cx={600}
        cy={P([0, 0, 0])[1]}
        rx={86}
        ry={17}
        fill={deep}
        opacity={0.45}
      />
      <path
        d={`${line([-8, 0, 0], [-8, 5.4, 0])}L${P([8, 5.4, 0]).join(' ')}L${P([8, 0, 0]).join(' ')}A61 11 0 0 1 ${P([-8, 0, 0]).join(' ')}Z`}
        fill={ids.url('drum')}
      />
      {[1.8, 3.6].map(y => (
        <path
          key={y}
          d={`M${P([-8, y, 0]).join(' ')}A61 10 0 0 0 ${P([8, y, 0]).join(' ')}`}
          fill="none"
          stroke={stoneDark}
          strokeWidth={1.5}
          strokeOpacity={0.6}
        />
      ))}
      <path d={ring(8, 5.4)} fill={shade(stone, 0.2)} />
      <path d={ring(6.4, 6.2)} fill={shade(steelDark, -0.25)} />
      <path d={ring(6.4, 7)} fill={steelDark} />

      {bridge}

      {kind === 'open' ? (
        <>
          {ferry(-27, -18, 1.25)}
          {sail(31, -30, 1, '#e0a52f', '#fffaf0', -1, true, 'n3')}
        </>
      ) : null}
      {kind === 'stuck' ? (
        <>
          {sail(-27, -36, 1.05, '#c9563f', '#f7d27e', 1, false, 'n1')}
          {sail(38, -22, 1, '#5867a8', '#fffaf0', -1, false, 'n2')}
        </>
      ) : null}
      {kind === 'across' ? (
        <>
          {sail(-34, -34, 1, '#e0a52f', '#fffaf0', 1, false, 'n1')}
          {ferry(31, -36, 0.95)}
        </>
      ) : null}

      {/* The near quay, with everyone who came to see. */}
      <path d={`M0 604H${W}V${H}H0Z`} fill={shade(stone, 0.06)} />
      <path d={`M0 604H${W}`} stroke={shade(stone, 0.4)} strokeWidth={4} />
      {kind !== 'open' ? (
        <g>
          {(
            [
              [-10, 458, 300, 540],
              [900, 540, 1210, 452],
            ] as const
          ).map(([x0, y0, x1, y1], r) => {
            const mx = (x0 + x1) / 2,
              my = Math.max(y0, y1) + 4;
            const at = (k: number): Point => [
              x0 * (1 - k) * (1 - k) + 2 * mx * k * (1 - k) + x1 * k * k,
              y0 * (1 - k) * (1 - k) + 2 * my * k * (1 - k) + y1 * k * k,
            ];
            return (
              <g key={r}>
                <path
                  d={`M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`}
                  fill="none"
                  stroke={p.ink}
                  strokeOpacity={0.5}
                  strokeWidth={1.6}
                />
                {Array.from({ length: 11 }, (_, i) => {
                  const [fx, fy] = at((i + 0.6) / 11.4);
                  return (
                    <path
                      key={i}
                      d={`M${n(fx - 9)} ${n(fy)}h18l-9 20Z`}
                      fill={
                        [steel, p.warm, t('#3c7f86', 0.95), t('#f7f1e3', 0.95)][
                          i % 4
                        ]
                      }
                    />
                  );
                })}
                <path
                  d={`M${r ? x0 : x1} ${r ? y0 - 8 : y1 - 8}V620`}
                  stroke={t('#6b4a33')}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>
      ) : null}
      {people.map(person)}
    </SceneFrame>
  );
}
