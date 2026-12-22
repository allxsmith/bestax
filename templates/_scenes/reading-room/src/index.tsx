/**
 * Reading room: a firm's library after hours. A tall arched window stands in
 * the middle of the back wall, a city under stars beyond its glass, between
 * two cases of bound volumes. A desk stands before it with a shaded lamp, an
 * open book in the lamp's pool of light, a stack of volumes and a pen in its
 * stand. The lamp is the scene's hero object, and it has no trick: the room
 * is a quiet one. Everything the eye goes to sits in the middle, so a box
 * that crops the sides keeps the window, the lamp and the book. At rest the
 * lamp's light breathes, the stars and the city's windows twinkle and motes
 * hang in the lamplight. The seed shelves the volumes, builds the city and
 * scatters the stars.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const FLOOR = 592;

/** The window: its frame, and the glass inside it, each under a round arch. */
const WINDOW = { x: 468, y: 60, width: 264, height: 440 };
const GLASS = { x: 484, y: 76, width: 232, height: 424 };

/** The desk's top, which the lamp, the book and the stack stand on. */
const DESK = { x: 318, y: 508, width: 564, height: 18 };

/** Where the lamp stands on the desk. */
const LAMP = { x: 478, y: DESK.y };

/** Where the open book lies, by its spine. */
const BOOK = 628;

/** The sky beyond the glass, whatever the palette. */
const OUTSIDE = ['#080c22', '#1b2350', '#3b3566'] as const;

/** The cloth and leather the volumes are bound in. */
const BINDINGS = [
  '#6d2a2a',
  '#27473a',
  '#243a5c',
  '#7a5a34',
  '#4a2f4d',
  '#3a3f48',
  '#8a6f4a',
] as const;

const MOTION = [
  '.bxs-reading-room .reading-room-breathe{animation:reading-room-breathe 6s ease-in-out infinite}',
  '@keyframes reading-room-breathe{0%,100%{opacity:1}50%{opacity:.72}}',
].join('');

/** A shape under a round arch: straight sides from `bottom` up, and a half circle on top. */
const arch = (x: number, y: number, width: number, bottom: number) => {
  const r = width / 2;
  return `M${x} ${bottom}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${x + width} ${n(y + r)}V${bottom}Z`;
};

/** One volume on a shelf: where it stands, its size, its binding and its bands. */
interface Volume {
  x: number;
  width: number;
  height: number;
  color: string;
  bands: number;
  flat: boolean;
}

/** The rows a case holds, each the y of the board its volumes stand on. */
const ROWS = [176, 276, 376, 476, 576];

/**
 * A case's volumes: each row filled from the left, most standing, with a
 * short stack lying flat here and there, and a gap left beside it.
 */
function shelve(seed: number, width: number): Volume[][] {
  const next = random(seed);
  return ROWS.map(() => {
    const row: Volume[] = [];
    let x = 6;
    while (x < width - 30) {
      const flat = next() < 0.1 && x < width - 90;
      if (flat) {
        const length = Math.round(between(next, 54, 70));
        const count = 2 + Math.floor(next() * 2);
        for (let i = 0; i < count; i++) {
          row.push({
            x: x + i * 3,
            width: length - i * 6,
            height: 14,
            color: pick(next, BINDINGS),
            bands: i,
            flat: true,
          });
        }
        x += length + 10;
        continue;
      }
      const wide = Math.round(between(next, 15, 27));
      row.push({
        x,
        width: wide,
        height: Math.round(between(next, 62, 84)),
        color: pick(next, BINDINGS),
        bands: next() < 0.6 ? 2 : next() < 0.5 ? 1 : 0,
        flat: false,
      });
      x += wide + (next() < 0.12 ? 9 : 2);
    }
    return row;
  });
}

/** A case of bound volumes, `width` wide, its left side at `x`. */
function Bookcase({
  x,
  width,
  rows,
  p,
  wood,
}: {
  x: number;
  width: number;
  rows: Volume[][];
  p: Palette;
  wood: string;
}) {
  const inside = mix(p.ink, wood, p.dark ? 0.35 : 0.75);
  const band = mix(p.warm, p.pale, 0.2);
  return (
    <g>
      <path
        d={roundRect(x - 14, 84, width + 28, FLOOR - 84, 4)}
        fill={wood}
        {...rim(p.glow, 1.5, 0.35)}
      />
      <rect x={x} y={96} width={width} height={FLOOR - 108} fill={inside} />
      {rows.map((row, r) => (
        <g key={r} transform={`translate(${x} ${ROWS[r]})`}>
          {row.map((v, i) => {
            // A flat volume lies on the ones under it; `bands` counts them.
            const top = v.flat ? -(v.bands + 1) * 15 : -v.height;
            const color = mix(v.color, p.body[1], 0.12);
            return (
              <g key={i}>
                <rect
                  x={v.x}
                  y={top}
                  width={v.width}
                  height={v.height}
                  rx={2}
                  fill={color}
                />
                <rect
                  x={v.x}
                  y={top}
                  width={v.flat ? v.width : 3}
                  height={v.flat ? 3 : v.height}
                  rx={1.5}
                  fill={p.pale}
                  opacity={0.16}
                />
                {v.flat ? (
                  <rect
                    x={v.x + 8}
                    y={top + 4}
                    width={4}
                    height={7}
                    fill={band}
                    opacity={0.7}
                  />
                ) : (
                  Array.from({ length: v.bands }, (_, b) => (
                    <rect
                      key={b}
                      x={v.x + 2}
                      y={top + 10 + b * (v.height - 26)}
                      width={v.width - 4}
                      height={3}
                      fill={band}
                      opacity={0.7}
                    />
                  ))
                )}
              </g>
            );
          })}
        </g>
      ))}
      <g fill={wood}>
        {ROWS.slice(0, -1).map(y => (
          <rect key={y} x={x} y={y} width={width} height={8} />
        ))}
      </g>
      <g stroke={p.glow} strokeOpacity={0.22} strokeWidth={1}>
        {ROWS.slice(0, -1).map(y => (
          <path key={y} d={`M${x} ${y}H${x + width}`} />
        ))}
      </g>
      <path
        d={roundRect(x - 22, 72, width + 44, 16, 4)}
        fill={shade(wood, 0.08)}
        {...rim(p.glow, 1.5, 0.4)}
      />
    </g>
  );
}

export function ReadingRoom(props: SceneProps) {
  const {
    seed = 1,
    label = 'A reading room at a tall arched window, with a lamp and an open book on a desk, shelves of bound volumes, and a city under stars beyond the glass.',
  } = props;
  const ids = useSceneIds('reading-room', props.idPrefix);
  const p = paletteFor(props, 'slate');
  const wood = mix(p.body[2], p.ink, p.dark ? 0.45 : 0.25);
  const brass = mix(p.warm, '#8a5a1c', 0.35);
  const desk = mix(wood, brass, 0.22);
  const paper = mix(p.pale, p.warm, 0.14);
  const glass = mix('#2f6b4f', p.body[1], 0.2);

  const left = shelve(subSeed(seed, 1), 330);
  const right = shelve(subSeed(seed, 2), 330);

  // The city: a far row of towers and a nearer one, each with a few lit windows.
  const build = random(subSeed(seed, 3));
  const base = GLASS.y + GLASS.height;
  const towers = (
    count: number,
    low: number,
    high: number
  ): {
    x: number;
    width: number;
    height: number;
    lit: { x: number; y: number; delay: number }[];
  }[] => {
    const step = GLASS.width / count;
    return Array.from({ length: count }, (_, i) => {
      const width = Math.round(step * between(build, 0.8, 1.15));
      const height = Math.round(between(build, low, high));
      const x = Math.round(GLASS.x + i * step - 2);
      const lit: { x: number; y: number; delay: number }[] = [];
      for (let wy = 12; wy < height - 60; wy += 13) {
        for (let wx = 5; wx < width - 7; wx += 9) {
          if (build() < 0.36) {
            lit.push({
              x: x + wx,
              y: base - height + wy,
              delay: n(build() * 5),
            });
          }
        }
      }
      return { x, width, height, lit };
    });
  };
  const far = towers(7, 130, 200);
  const near = towers(5, 96, 150);

  // Motes hanging in the lamp's light.
  const motes = scatter(
    subSeed(seed, 4),
    14,
    { x: LAMP.x - 130, y: 384, width: 300, height: 110 },
    { r: [0.9, 1.9], spacing: 26 }
  );

  const lines = [0, 1, 2, 3];

  return (
    <SceneFrame
      {...props}
      name="reading-room"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('outside')}
          stops={[
            [0, OUTSIDE[0]],
            [0.6, OUTSIDE[1]],
            [1, OUTSIDE[2]],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, mix(wood, p.ink, 0.2)],
            [1, mix(wood, p.ink, 0.65)],
          ]}
        />
        <Linear
          id={ids.id('desk')}
          stops={[
            [0, shade(desk, 0.06)],
            [1, mix(desk, p.ink, 0.45)],
          ]}
        />
        <Linear
          id={ids.id('shade')}
          stops={[
            [0, shade(glass, 0.25)],
            [1, shade(glass, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('brass')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(brass, -0.2)],
            [0.4, shade(brass, 0.3)],
            [1, shade(brass, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('page')}
          stops={[
            [0, paper],
            [1, shade(paper, -0.18)],
          ]}
        />
        <Radial
          id={ids.id('lamplight')}
          stops={[
            [0, p.warm, 0.5],
            [0.4, p.warm, 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('moonlight')}
          stops={[
            [0, p.pale, 0.3],
            [1, p.pale, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2} />
        <clipPath id={ids.id('glass')}>
          <path d={arch(GLASS.x, GLASS.y, GLASS.width, base)} />
        </clipPath>
      </defs>

      {/* The lamp's light on the wall behind everything. */}
      <ellipse
        cx={LAMP.x + 40}
        cy={440}
        rx={520}
        ry={330}
        fill={ids.url('lamplight')}
        opacity={0.5}
      />

      {/* The window, and the city under stars beyond it. */}
      <path
        d={arch(WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.y + WINDOW.height)}
        fill={wood}
        {...rim(p.glow, 1.5, 0.45)}
      />
      <g clipPath={ids.url('glass')}>
        <rect
          x={GLASS.x}
          y={GLASS.y}
          width={GLASS.width}
          height={GLASS.height}
          fill={ids.url('outside')}
        />
        <Stars
          seed={subSeed(seed, 5)}
          count={46}
          box={{ x: GLASS.x, y: GLASS.y, width: GLASS.width, height: 250 }}
          palette={p}
          options={{
            r: [0.6, 1.7],
            spacing: 15,
            avoid: (x, y) =>
              (x - 664) * (x - 664) + (y - 168) * (y - 168) < 1500,
          }}
        />
        <circle cx={664} cy={168} r={70} fill={ids.url('moonlight')} />
        <path
          d="M660 144A24 24 0 1 0 684 180A19 19 0 1 1 660 144Z"
          fill={p.pale}
          opacity={0.9}
        />
        <g fill={mix(OUTSIDE[2], OUTSIDE[1], 0.35)}>
          {far.map((t, i) => (
            <rect
              key={i}
              x={t.x}
              y={base - t.height}
              width={t.width}
              height={t.height}
            />
          ))}
        </g>
        <g fill={p.warm} opacity={0.55}>
          {far
            .flatMap(t => t.lit)
            .map((w, i) => (
              <rect key={i} x={w.x} y={w.y} width={3} height={4} />
            ))}
        </g>
        <g fill={mix(OUTSIDE[0], OUTSIDE[1], 0.55)}>
          {near.map((t, i) => (
            <rect
              key={i}
              x={t.x}
              y={base - t.height}
              width={t.width + 6}
              height={t.height}
            />
          ))}
        </g>
        <g fill={p.warm}>
          {near
            .flatMap(t => t.lit)
            .map((w, i) => (
              <rect
                key={i}
                className={i % 3 === 0 ? 'bxs-twinkle' : undefined}
                style={
                  i % 3 === 0 ? { animationDelay: `${w.delay}s` } : undefined
                }
                x={w.x}
                y={w.y}
                width={4}
                height={5}
                fillOpacity={0.9}
              />
            ))}
        </g>
      </g>
      <g stroke={wood} strokeWidth={7} fill="none">
        <path
          d={`M600 ${GLASS.y}V${base}M${GLASS.x} 192H${GLASS.x + GLASS.width}M${GLASS.x} 346H${GLASS.x + GLASS.width}`}
        />
        <path d="M600 192L518 110M600 192L682 110" />
      </g>
      <path
        d={arch(GLASS.x, GLASS.y, GLASS.width, base)}
        fill="none"
        stroke={p.glow}
        strokeOpacity={0.3}
        strokeWidth={1.5}
      />
      <path
        d={roundRect(
          WINDOW.x - 16,
          WINDOW.y + WINDOW.height - 6,
          WINDOW.width + 32,
          14,
          4
        )}
        fill={shade(wood, 0.08)}
        {...rim(p.glow, 1.5, 0.4)}
      />

      {/* The cases of bound volumes, one each side of the window. */}
      <Bookcase x={56} width={330} rows={left} p={p} wood={wood} />
      <Bookcase x={814} width={330} rows={right} p={p} wood={wood} />

      {/* The floor. */}
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <path
        d={`M0 ${FLOOR}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.25}
        strokeWidth={2}
      />
      <g stroke={p.ink} strokeOpacity={0.3} strokeWidth={2}>
        {[616, 644].map(y => (
          <path key={y} d={`M0 ${y}H${W}`} />
        ))}
      </g>

      {/* The desk. */}
      <ellipse cx={600} cy={654} rx={300} ry={10} fill={p.ink} opacity={0.4} />
      <path
        d={`M${DESK.x + 22} ${DESK.y + DESK.height}H${DESK.x + DESK.width - 22}V652H${DESK.x + DESK.width - 46}V${DESK.y + 76}H${DESK.x + 46}V652H${DESK.x + 22}Z`}
        fill={ids.url('desk')}
        {...rim(p.glow, 1.5, 0.3)}
      />
      <path
        d={`M${DESK.x + 46} ${DESK.y + DESK.height}H${DESK.x + DESK.width - 46}V${DESK.y + 76}H${DESK.x + 46}Z`}
        fill={mix(desk, p.ink, 0.3)}
      />
      {[DESK.x + 150, 600, DESK.x + DESK.width - 150].map(x => (
        <g key={x}>
          <path
            d={roundRect(x - 62, DESK.y + 30, 124, 34, 3)}
            fill="none"
            stroke={p.glow}
            strokeOpacity={0.22}
            strokeWidth={1.5}
          />
          <rect
            x={x - 10}
            y={DESK.y + 45}
            width={20}
            height={4}
            rx={2}
            fill={brass}
          />
        </g>
      ))}
      <path
        d={roundRect(DESK.x, DESK.y, DESK.width, DESK.height, 5)}
        fill={shade(desk, 0.16)}
        {...rim(p.glow, 1.5, 0.45)}
      />

      {/* The lamp's pool of light on the desk, and the light it throws. */}
      <g className="reading-room-breathe">
        <ellipse
          cx={LAMP.x + 40}
          cy={DESK.y + 3}
          rx={190}
          ry={9}
          fill={p.warm}
          opacity={0.32}
        />
        <circle cx={LAMP.x} cy={452} r={180} fill={ids.url('lamplight')} />
      </g>

      {/* The open book, in the light. */}
      <g transform={`translate(${BOOK} ${DESK.y})`}>
        <path
          d="M-82 0Q-82 -7 -74 -8H74Q82 -7 82 0Z"
          fill={mix(BINDINGS[0], p.body[1], 0.12)}
        />
        <path
          d="M-76 -7Q-40 -34 0 -13Q40 -34 76 -7Q38 -18 0 -3Q-38 -18 -76 -7Z"
          fill={ids.url('page')}
          {...rim(p.dark ? p.pale : p.ink, 1, 0.4)}
        />
        <g
          stroke={p.ink}
          strokeOpacity={0.4}
          strokeWidth={1.3}
          strokeLinecap="round"
        >
          {lines.map(i => (
            <path
              key={i}
              d={`M${-58 + i * 12} ${n(-17.5 + i * 1.6)}L${-49 + i * 12} ${n(-18 + i * 1.9)}M${58 - i * 12} ${n(-17.5 + i * 1.6)}L${49 - i * 12} ${n(-18 + i * 1.9)}`}
            />
          ))}
        </g>
        <path
          d="M0 -13V-3"
          stroke={p.ink}
          strokeOpacity={0.35}
          strokeWidth={1.5}
        />
      </g>

      {/* The lamp: a brass foot and stem, and a glass shade over its bulb. */}
      <g>
        <ellipse
          cx={LAMP.x}
          cy={LAMP.y - 3}
          rx={32}
          ry={6}
          fill={ids.url('brass')}
          {...rim(p.glow, 1, 0.4)}
        />
        <rect
          x={LAMP.x - 4}
          y={LAMP.y - 80}
          width={8}
          height={74}
          fill={ids.url('brass')}
        />
        <ellipse
          cx={LAMP.x}
          cy={LAMP.y - 30}
          rx={7}
          ry={4}
          fill={ids.url('brass')}
        />
        <ellipse
          cx={LAMP.x}
          cy={LAMP.y - 74}
          rx={46}
          ry={6}
          fill={p.pale}
          filter={ids.url('glow')}
          className="reading-room-breathe"
        />
        <path
          d={`M${LAMP.x - 62} ${LAMP.y - 74}Q${LAMP.x - 60} ${LAMP.y - 106} ${LAMP.x - 28} ${LAMP.y - 108}H${LAMP.x + 28}Q${LAMP.x + 60} ${LAMP.y - 106} ${LAMP.x + 62} ${LAMP.y - 74}Z`}
          fill={ids.url('shade')}
          {...rim(p.glow, 2, 0.6)}
        />
        <path
          d={`M${LAMP.x - 42} ${LAMP.y - 96}Q${LAMP.x - 34} ${LAMP.y - 101} ${LAMP.x + 10} ${LAMP.y - 101}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.45}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <path
          d={`M${LAMP.x + 30} ${LAMP.y - 68}V${LAMP.y - 52}`}
          stroke={brass}
          strokeWidth={1.5}
        />
        <circle cx={LAMP.x + 30} cy={LAMP.y - 50} r={2.5} fill={brass} />
      </g>

      {/* A stack of volumes, and a pen in its stand. */}
      {[
        [730, 96, 0],
        [736, 86, 3],
        [732, 78, 5],
      ].map(([x, width, c], i) => (
        <g key={i}>
          <rect
            x={x}
            y={DESK.y - 16 * (i + 1)}
            width={width}
            height={15}
            rx={2.5}
            fill={mix(BINDINGS[c], p.body[1], 0.12)}
            {...rim(p.glow, 1, 0.3)}
          />
          <rect
            x={x + 10}
            y={DESK.y - 16 * (i + 1) + 4}
            width={4}
            height={7}
            fill={mix(p.warm, p.pale, 0.2)}
            opacity={0.75}
          />
        </g>
      ))}
      <path
        d={`M836 ${DESK.y}V${DESK.y - 9}Q836 ${DESK.y - 14} 842 ${DESK.y - 14}H858Q864 ${DESK.y - 14} 864 ${DESK.y - 9}V${DESK.y}Z`}
        fill={ids.url('brass')}
        {...rim(p.glow, 1, 0.4)}
      />
      <path
        d={`M850 ${DESK.y - 14}L868 ${DESK.y - 66}`}
        stroke={p.dark ? p.pale : p.ink}
        strokeOpacity={0.8}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={`M850 ${DESK.y - 14}L853 ${DESK.y - 23}`}
        stroke={brass}
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* Motes in the lamplight. */}
      <g fill={p.warm}>
        {motes.map((m, i) => (
          <circle
            key={i}
            className="bxs-twinkle"
            style={{ animationDelay: `${m.delay}s` }}
            cx={m.x}
            cy={m.y}
            r={m.r}
            fillOpacity={0.55}
          />
        ))}
      </g>
    </SceneFrame>
  );
}
