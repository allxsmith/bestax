/**
 * The floor's furniture, drawn in three dimensions from flat shapes. `P` puts
 * a spot on the plan, in squares, on the picture. Everything here takes its
 * place from data/floors.ts.
 */
import type { ReactNode } from 'react';
import { DEEP, WIDE, type Room } from '../data/floors';
import { mix, shade } from '../scenes/scene-kit';

/** One square is this many units along, and the slope of the lines. */
const UNIT = 27;
const SLOPE = 0.866;
const LEFT = DEEP * SLOPE * UNIT + 24;
const TOP = 118;
/** How high the two back walls stand, in squares. */
export const WALL = 2.7;

/** The picture's box. Room above for a flag, and at the sides for names. */
export const VIEW = { x: -46, y: -58, width: 1160, height: 815 };

const round = (value: number) => Math.round(value * 10) / 10;
export const P = (x: number, y: number, z = 0): [number, number] => [
  round(LEFT + (x - y) * SLOPE * UNIT),
  round(TOP + (x + y) * 0.5 * UNIT - z * UNIT),
];
type Spot = [x: number, y: number, z?: number];
export const poly = (...spots: Spot[]) =>
  `M${spots.map(spot => P(...spot).join(' ')).join('L')}Z`;

/** A color as it looks by day, or under the lamps after dark. */
export type Light = (color: string) => string;
export const lightOf =
  (isDark: boolean): Light =>
  color =>
    isDark ? mix(mix(color, '#2a1a3d', 0.46), '#ffb86b', 0.06) : color;

interface BoxProps {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  c: string;
}

/** A block: its top, and the two sides that face you. */
export function Box({ x, y, z = 0, w, d, h, c }: BoxProps) {
  return (
    <>
      <path
        d={poly(
          [x, y + d, z],
          [x + w, y + d, z],
          [x + w, y + d, z + h],
          [x, y + d, z + h]
        )}
        fill={shade(c, -0.1)}
      />
      <path
        d={poly(
          [x + w, y, z],
          [x + w, y + d, z],
          [x + w, y + d, z + h],
          [x + w, y, z + h]
        )}
        fill={shade(c, -0.22)}
      />
      <path
        d={poly(
          [x, y, z + h],
          [x + w, y, z + h],
          [x + w, y + d, z + h],
          [x, y + d, z + h]
        )}
        fill={c}
      />
    </>
  );
}

/** A round one: a vat, a table or a stool. */
function Drum({
  x,
  y,
  z = 0,
  r,
  h,
  c,
  top = c,
}: {
  x: number;
  y: number;
  z?: number;
  r: number;
  h: number;
  c: string;
  top?: string;
}) {
  const [cx, low] = P(x, y, z);
  const [, high] = P(x, y, z + h);
  const rx = round(r * UNIT * 1.22);
  const ry = round(r * UNIT * 0.71);
  return (
    <>
      <path
        d={`M${cx - rx} ${high}V${low}A${rx} ${ry} 0 0 0 ${cx + rx} ${low}V${high}Z`}
        fill={shade(c, -0.18)}
      />
      <ellipse cx={cx} cy={high} rx={rx} ry={ry} fill={c} />
      {top !== c && (
        <ellipse
          cx={cx}
          cy={round(high + 1.5)}
          rx={round(rx * 0.84)}
          ry={round(ry * 0.82)}
          fill={top}
        />
      )}
    </>
  );
}

export type Look = [skin: string, hair: string, top: string];

/** Someone taking a seat we have no name for. */
const STRANGERS: Look[] = [
  ['#e3b18b', '#a9a6a2', '#4b8f74'],
  ['#8a5a3c', '#3a2a22', '#c77b9b'],
  ['#c98e66', '#22222a', '#e9b23a'],
  ['#f0c8a8', '#7a4b2b', '#5867a8'],
  ['#6b4430', '#22222a', '#39506b'],
  ['#f3d2b6', '#c9a263', '#d98b3f'],
];
export const strangerLook = (index: number) =>
  STRANGERS[index % STRANGERS.length]!;
/** And the one at a desk whose name isn't shown. */
export const NO_LOOK: Look = ['#c9c2ba', '#8b8680', '#8d8a94'];

export function Figure({
  x,
  y,
  z,
  look: [skin, hair, top],
  isStanding,
  t,
}: {
  x: number;
  y: number;
  z: number;
  look: Look;
  isStanding?: boolean;
  t: Light;
}) {
  const [a, b] = P(x, y, isStanding ? z + 0.55 : z);
  return (
    <g transform={`translate(${a} ${b})`}>
      {isStanding && (
        <path d="M-6 -2V15H-1V-2ZM1 -2V15H6V-2Z" fill={t('#3b3a4a')} />
      )}
      <path d="M-9 0V-13q0 -8 9 -8t9 8V0Z" fill={t(top)} />
      <path d="M9 0V-13q0 -8 -9 -8q5 3 5 10V0Z" fill="#000000" opacity={0.1} />
      <circle cx={0} cy={-28} r={7.4} fill={t(skin)} />
      <path
        d="M-7.6 -27v-2a7.6 7.6 0 0 1 15.2 0v1.4q-4 -4.4 -9 -3.6q-3 .4 -6.2 4.2Z"
        fill={t(hair)}
      />
    </g>
  );
}

export function Plant({
  x,
  y,
  size,
  t,
}: {
  x: number;
  y: number;
  size: number;
  t: Light;
}) {
  const [a, b] = P(x, y, 0.5 * size);
  const at = (value: number) => round(value * size);
  return (
    <>
      <Box
        x={x - 0.22 * size}
        y={y - 0.22 * size}
        w={0.44 * size}
        d={0.44 * size}
        h={0.5 * size}
        c={t('#c8694b')}
      />
      {[-38, -16, 8, 30].map((turn, index) => (
        <path
          key={turn}
          d={`M${a} ${b}q${at(-9)} ${at(-18)} 0 ${at(-38)}q${at(9)} ${at(20)} 0 ${at(38)}Z`}
          transform={`rotate(${turn} ${a} ${b})`}
          fill={t(index % 2 ? '#4f9a6c' : '#3c8059')}
        />
      ))}
    </>
  );
}

/** One thing in a room, and how far forward it stands. */
export interface Thing {
  depth: number;
  art: ReactNode;
}

const CHAIR = '#6b7a86';

/** A desk and its chair, with whoever is at it. */
export function deskThings({
  x,
  y,
  color,
  isTaken,
  look,
  isDark,
  t,
}: {
  x: number;
  y: number;
  color: string;
  isTaken: boolean;
  look?: Look;
  isDark: boolean;
  t: Light;
}): Thing[] {
  return [
    {
      depth: x + y + 1.3,
      art: (
        <>
          {[
            [0.08, 0.08],
            [1.72, 0.08],
            [0.08, 0.8],
            [1.72, 0.8],
          ].map(([a, b]) => (
            <Box
              key={`${a}${b}`}
              x={x + a!}
              y={y + b!}
              w={0.08}
              d={0.08}
              h={0.62}
              c={t('#9aa3ab')}
            />
          ))}
          <Box x={x} y={y} z={0.62} w={1.9} d={0.95} h={0.1} c={color} />
          {isTaken && (
            <>
              <Box
                x={x + 0.55}
                y={y + 0.3}
                z={0.72}
                w={0.75}
                d={0.5}
                h={0.04}
                c={t('#c6ccd1')}
              />
              <path
                d={poly(
                  [x + 0.55, y + 0.3, 0.76],
                  [x + 1.3, y + 0.3, 0.76],
                  [x + 1.3, y + 0.16, 1.22],
                  [x + 0.55, y + 0.16, 1.22]
                )}
                fill={isDark ? '#ffdf9e' : '#39465a'}
              />
            </>
          )}
        </>
      ),
    },
    {
      depth: x + y + 2.5,
      art: (
        <>
          <Box
            x={x + 0.9}
            y={y + 1.45}
            w={0.1}
            d={0.1}
            h={0.34}
            c={t('#9aa3ab')}
          />
          <Box
            x={x + 0.65}
            y={y + 1.2}
            z={0.34}
            w={0.6}
            d={0.6}
            h={0.1}
            c={t(CHAIR)}
          />
          {look && (
            <Figure x={x + 0.95} y={y + 1.5} z={0.4} look={look} t={t} />
          )}
          <Box
            x={x + 0.65}
            y={y + 1.74}
            z={0.44}
            w={0.6}
            d={0.08}
            h={0.5}
            c={t('#7f8d98')}
          />
        </>
      ),
    },
  ];
}

const TILES = [
  '#8cc7a5',
  '#3f6fb5',
  '#b8432e',
  '#e9b23a',
  '#f2ead9',
  '#7a4f93',
  '#2f7f86',
  '#e08f6a',
];
const CLAY = ['#d9a07c', '#cf8f6a', '#e3b596', '#c98360'];

/** A shelf of tiles, as long as the room has space for. */
function Shelf({
  x,
  y,
  w,
  row,
  colors,
  t,
}: {
  x: number;
  y: number;
  w: number;
  row: number;
  colors: string[];
  t: Light;
}) {
  const across = Math.floor((w - 0.2) / 0.68);
  return (
    <>
      <Box x={x} y={y} w={w} d={0.5} h={1.5} c={t('#a67c56')} />
      {Array.from({ length: across * 2 }, (_, index) => {
        const a = x + 0.14 + (index % across) * 0.68;
        const z = 0.16 + Math.floor(index / across) * 0.68;
        return (
          <path
            key={index}
            d={poly(
              [a, y + 0.5, z],
              [a + 0.54, y + 0.5, z],
              [a + 0.54, y + 0.5, z + 0.54],
              [a, y + 0.5, z + 0.54]
            )}
            fill={t(colors[(index * 3 + row * 2) % colors.length]!)}
          />
        );
      })}
    </>
  );
}

const WOOD = '#c99a67';

function meeting(
  room: Room,
  isBusy: boolean,
  tableColor: string | undefined,
  t: Light
): Thing[] {
  const w = room.w - 2.6;
  const d = room.d - 3;
  const x = room.x + 1.3;
  const y = room.y + 1.6;
  const aSide = room.seats! / 2;
  const chairs = [0, 1].flatMap(side =>
    Array.from({ length: aSide }, (_, index) => {
      const cx = x + ((index + 0.5) * w) / aSide;
      const cy = side ? y + d + 0.5 : y - 0.5;
      return {
        depth: cx + cy,
        art: (
          <>
            <Box
              x={cx - 0.05}
              y={cy - 0.05}
              w={0.1}
              d={0.1}
              h={0.34}
              c={t('#9aa3ab')}
            />
            <Box
              x={cx - 0.28}
              y={cy - 0.28}
              z={0.34}
              w={0.56}
              d={0.56}
              h={0.1}
              c={t(CHAIR)}
            />
            {/* Two to a side is enough to look busy. */}
            {isBusy && index < 2 && (
              <Figure
                x={cx}
                y={cy}
                z={0.4}
                look={strangerLook(side * 2 + index)}
                t={t}
              />
            )}
            {side === 1 && (
              <Box
                x={cx - 0.28}
                y={cy + 0.24}
                z={0.44}
                w={0.56}
                d={0.07}
                h={0.45}
                c={t('#7f8d98')}
              />
            )}
          </>
        ),
      };
    })
  );
  const screen = Math.min(4.4, room.w - 1.2);
  return [
    ...chairs,
    {
      depth: x + w / 2 + y + d / 2,
      art: (
        <>
          <Box
            x={x + w / 2 - 0.3}
            y={y + d / 2 - 0.2}
            w={0.6}
            d={0.4}
            h={0.6}
            c={t('#9aa3ab')}
          />
          <Box
            x={x}
            y={y}
            z={0.6}
            w={w}
            d={d}
            h={0.12}
            c={tableColor ?? t(WOOD)}
          />
        </>
      ),
    },
    ...(room.y === 0
      ? [
          {
            depth: room.x + 0.2,
            art: (
              <path
                d={poly(
                  [room.x + 1.2, 0.05, 0.9],
                  [room.x + screen, 0.05, 0.9],
                  [room.x + screen, 0.05, 1.9],
                  [room.x + 1.2, 0.05, 1.9]
                )}
                fill={t(isBusy ? '#bfe3f2' : '#eef2f4')}
              />
            ),
          },
        ]
      : []),
  ];
}

function kitchen(room: Room, t: Light): Thing[] {
  const { x, y } = room;
  const long = room.w - 2.7;
  const tables: [number, number, string][] = [
    [2.2, 4, '#d9573f'],
    [Math.min(6, room.w - 1.8), 4.2, '#5867a8'],
  ];
  return [
    {
      depth: x + y + 2.6,
      art: (
        <>
          <Box
            x={x + 0.3}
            y={y + 0.25}
            w={long}
            d={0.9}
            h={0.9}
            c={t('#fbf8f2')}
          />
          <Box
            x={x + 0.3}
            y={y + 0.25}
            z={0.9}
            w={long}
            d={0.9}
            h={0.07}
            c={t('#a9c9c0')}
          />
          <Box
            x={x + 1}
            y={y + 0.4}
            z={0.97}
            w={0.8}
            d={0.5}
            h={0.65}
            c={t('#c8502e')}
          />
          <Box
            x={x + 2.3}
            y={y + 0.45}
            z={0.97}
            w={0.25}
            d={0.25}
            h={0.3}
            c={t('#ffffff')}
          />
          <Box
            x={x + 2.75}
            y={y + 0.5}
            z={0.97}
            w={0.25}
            d={0.25}
            h={0.3}
            c={t('#8fb9d8')}
          />
        </>
      ),
    },
    ...tables.flatMap(([a, b, color], index) => {
      const cx = x + a;
      const cy = y + b;
      const sides: [number, number][] = [
        [-1, 0],
        [0, -1],
        [1, 0],
        [0, 1],
      ];
      return [
        ...sides.map(([p, q], seat) => ({
          depth: cx + p + cy + q,
          art: (
            <>
              <Box
                x={cx + p * 1.05 - 0.25}
                y={cy + q * 1.05 - 0.25}
                w={0.5}
                d={0.5}
                h={0.45}
                c={t(color)}
              />
              {index === 0 && seat < 2 && (
                <Figure
                  x={cx + p * 1.05}
                  y={cy + q * 1.05}
                  z={0.45}
                  look={strangerLook(4 + seat)}
                  t={t}
                />
              )}
            </>
          ),
        })),
        {
          depth: cx + cy,
          art: (
            <>
              <Box
                x={cx - 0.1}
                y={cy - 0.1}
                w={0.2}
                d={0.2}
                h={0.7}
                c={t('#9aa3ab')}
              />
              <Drum x={cx} y={cy} z={0.66} r={0.78} h={0.1} c={t(WOOD)} />
            </>
          ),
        },
      ];
    }),
  ];
}

function shelves(room: Room, t: Light): Thing[] {
  const isClay = room.id === 'works/drying';
  const w = room.w - 2.4;
  const rows = Math.floor((room.d - 0.5) / 2);
  return Array.from({ length: rows }, (_, row) => {
    const y = room.y + 1.1 + row * 2;
    return {
      depth: room.x + 1 + w / 2 + y + 0.3,
      art: (
        <Shelf
          x={room.x + 1}
          y={y}
          w={w}
          row={row}
          colors={isClay ? CLAY : TILES}
          t={t}
        />
      ),
    };
  });
}

function quiet(room: Room, t: Light): Thing[] {
  const { x, y } = room;
  return [
    {
      depth: x + y + 3.6,
      art: (
        <>
          <Box
            x={x + 0.9}
            y={y + 0.7}
            w={3.4}
            d={0.35}
            h={1}
            c={t('#4f7f86')}
          />
          <Box
            x={x + 0.9}
            y={y + 1.05}
            w={3.4}
            d={0.95}
            h={0.5}
            c={t('#6b9ca3')}
          />
          <Box
            x={x + 1}
            y={y + 1.08}
            z={0.5}
            w={0.6}
            d={0.2}
            h={0.4}
            c={t('#e9b23a')}
          />
        </>
      ),
    },
    {
      depth: x + y + 6,
      art: (
        <>
          <Box x={x + 1.7} y={y + 2.9} w={1.8} d={0.9} h={0.36} c={t(WOOD)} />
          <Box
            x={x + 2.2}
            y={y + 3.1}
            z={0.36}
            w={0.5}
            d={0.4}
            h={0.08}
            c={t('#d9573f')}
          />
        </>
      ),
    },
    {
      depth: x + y + 7.9,
      art: (
        <>
          <Box x={x + 6} y={y + 0.8} w={1.4} d={0.3} h={1} c={t('#b66a4c')} />
          <Box x={x + 6} y={y + 1.1} w={1.4} d={1} h={0.48} c={t('#d08766')} />
        </>
      ),
    },
  ];
}

function kilns(room: Room, isDark: boolean, t: Light): Thing[] {
  const brick = t('#b5694c');
  const lamps = ['#7ccf8f', '#e9a83a', '#d9573f'];
  return [
    ...lamps.map((lamp, index) => {
      const x = room.x + 1 + index * 3.6;
      const y = room.y + 0.9;
      const front = y + 2.5;
      return {
        depth: x + y + 2.6,
        art: (
          <>
            <Box x={x} y={y} w={2.6} d={2.5} h={2.3} c={brick} />
            <Box
              x={x + 0.9}
              y={y + 0.9}
              z={2.3}
              w={0.7}
              d={0.7}
              h={0.9}
              c={t('#8d99a3')}
            />
            {/* The door, its window and its lamp. */}
            <path
              d={poly(
                [x + 0.4, front, 0.15],
                [x + 2.2, front, 0.15],
                [x + 2.2, front, 1.95],
                [x + 0.4, front, 1.95]
              )}
              fill={t('#5d6872')}
            />
            <path
              d={poly(
                [x + 0.9, front, 0.9],
                [x + 1.7, front, 0.9],
                [x + 1.7, front, 1.5],
                [x + 0.9, front, 1.5]
              )}
              fill={isDark ? '#ffb057' : '#f0a24e'}
            />
            <path
              d={poly(
                [x + 2.32, front, 1.6],
                [x + 2.5, front, 1.6],
                [x + 2.5, front, 1.85],
                [x + 2.32, front, 1.85]
              )}
              fill={lamp}
            />
          </>
        ),
      };
    }),
    ...[1.2, 7.6].map((along, index) => {
      const x = room.x + along;
      const y = room.y + 5.9;
      return {
        depth: x + y + 1.8,
        art: (
          <>
            <Box
              x={x}
              y={y}
              z={0.2}
              w={2.2}
              d={1.1}
              h={0.12}
              c={t('#8d99a3')}
            />
            {[0.1, 0.8, 1.5].map((gap, pile) => (
              <Box
                key={gap}
                x={x + gap}
                y={y + 0.2}
                z={0.32}
                w={0.55}
                d={0.65}
                h={0.3 + ((pile + index) % 3) * 0.22}
                c={t(CLAY[(pile + index) % CLAY.length]!)}
              />
            ))}
          </>
        ),
      };
    }),
  ];
}

function glaze(room: Room, t: Light): Thing[] {
  const { x, y } = room;
  return [
    ...['#8cc7a5', '#3f6fb5', '#b8432e', '#e9b23a'].map((color, index) => {
      const cx = x + 1.5 + (index % 2) * 1.9;
      const cy = y + 1.5 + Math.floor(index / 2) * 1.9;
      return {
        depth: cx + cy,
        art: (
          <Drum
            x={cx}
            y={cy}
            r={0.68}
            h={0.8}
            c={t('#c3cad0')}
            top={t(color)}
          />
        ),
      };
    }),
    {
      depth: x + 5.6 + y + 1.6,
      art: (
        <>
          <Box
            x={x + 4.9}
            y={y + 0.5}
            w={1.5}
            d={1.9}
            h={1.9}
            c={t('#dfe5e6')}
          />
          <path
            d={poly(
              [x + 5.1, y + 2.4, 0.5],
              [x + 6.2, y + 2.4, 0.5],
              [x + 6.2, y + 2.4, 1.6],
              [x + 5.1, y + 2.4, 1.6]
            )}
            fill={t('#4d5b66')}
          />
        </>
      ),
    },
    {
      depth: x + 3.4 + y + 7,
      art: (
        <>
          <Box x={x + 1.1} y={y + 6.5} w={4.4} d={1.2} h={0.75} c={t(WOOD)} />
          {['#8cc7a5', '#e08f6a', '#3f6fb5', '#8cc7a5', '#e9b23a'].map(
            (color, index) => (
              <Box
                key={index}
                x={x + 1.35 + index * 0.82}
                y={y + 6.8}
                z={0.75}
                w={0.6}
                d={0.6}
                h={0.06}
                c={t(color)}
              />
            )
          )}
        </>
      ),
    },
  ];
}

function dispatch(room: Room, t: Light): Thing[] {
  const { x, y } = room;
  const card = t('#d1a878');
  const piles: [number, number, number][] = [
    [1, 1.2, 2],
    [1, 3.6, 1],
    [5.6, 1.1, 3],
  ];
  return [
    ...piles.map(([a, b, high]) => ({
      depth: x + a + y + b + 1.4,
      art: (
        <>
          <Box x={x + a} y={y + b} w={1.5} d={1.3} h={0.15} c={t('#a67c56')} />
          {Array.from({ length: high }, (_, level) => (
            <Box
              key={level}
              x={x + a + 0.1 + (level % 2) * 0.1}
              y={y + b + 0.1}
              z={0.15 + level * 0.6}
              w={1.2}
              d={1.05}
              h={0.58}
              c={level % 2 ? shade(card, 0.08) : card}
            />
          ))}
        </>
      ),
    })),
    {
      depth: x + 4 + y + 6.6,
      art: (
        <>
          <Box
            x={x + 1}
            y={y + 6.2}
            z={0.5}
            w={5.8}
            d={0.9}
            h={0.14}
            c={t('#8d99a3')}
          />
          {[1.1, 6.5].map(at => (
            <Box
              key={at}
              x={x + at}
              y={y + 6.6}
              w={0.14}
              d={0.14}
              h={0.5}
              c={t('#6b7a86')}
            />
          ))}
          {[1.5, 3.4, 5.3].map(at => (
            <Box
              key={at}
              x={x + at}
              y={y + 6.3}
              z={0.64}
              w={0.9}
              d={0.65}
              h={0.5}
              c={card}
            />
          ))}
        </>
      ),
    },
  ];
}

function front(room: Room, t: Light): Thing[] {
  const { x, y } = room;
  return [
    {
      depth: x + 3 + y + 2.9,
      art: (
        <>
          <Box x={x + 1.4} y={y + 2.1} w={3.6} d={0.8} h={1} c={t('#fbf8f2')} />
          <Box x={x + 1.3} y={y + 2} z={1} w={3.8} d={1} h={0.1} c={t(WOOD)} />
          {/* The four tiles of the mark, on the front of the counter. */}
          {['#6b2a5b', '#8cc7a5', '#e9a83a', '#3f6fb5'].map((color, index) => (
            <path
              key={color}
              d={poly(
                [x + 1.8 + index * 0.72, y + 2.9, 0.2],
                [x + 2.4 + index * 0.72, y + 2.9, 0.2],
                [x + 2.4 + index * 0.72, y + 2.9, 0.8],
                [x + 1.8 + index * 0.72, y + 2.9, 0.8]
              )}
              fill={t(color)}
            />
          ))}
        </>
      ),
    },
    {
      depth: x + 6.9 + y + 2.4,
      art: (
        <>
          <Box
            x={x + 6.2}
            y={y + 1}
            w={0.35}
            d={2.6}
            h={0.95}
            c={t('#7a4f93')}
          />
          <Box
            x={x + 6.55}
            y={y + 1}
            w={0.9}
            d={2.6}
            h={0.48}
            c={t('#9672ad')}
          />
        </>
      ),
    },
  ];
}

/** Everything that stands in a room, apart from its desks. */
export function roomThings(
  room: Room,
  {
    isBusy,
    tableColor,
    isDark,
    t,
  }: {
    isBusy: boolean;
    /** The table of the room that's picked. */
    tableColor?: string;
    isDark: boolean;
    t: Light;
  }
): Thing[] {
  switch (room.kind) {
    case 'meeting':
      return meeting(room, isBusy, tableColor, t);
    case 'kitchen':
      return kitchen(room, t);
    case 'shelves':
      return shelves(room, t);
    case 'quiet':
      return quiet(room, t);
    case 'kilns':
      return kilns(room, isDark, t);
    case 'glaze':
      return glaze(room, t);
    case 'dispatch':
      return dispatch(room, t);
    case 'front':
      return front(room, t);
    case 'desks':
      return [];
  }
}

/** The slab it all stands on, its shadow, and the two back walls. */
export function Shell({ isDark, t }: { isDark: boolean; t: Light }) {
  const wall = t('#fffdf8');
  const slab = [
    [-0.25, -0.25],
    [WIDE + 0.25, -0.25],
    [WIDE + 0.25, DEEP + 0.25],
    [-0.25, DEEP + 0.25],
  ] as Spot[];
  return (
    <>
      <path
        d={poly(
          [-0.5, DEEP + 0.5, -0.5],
          [WIDE + 0.5, DEEP + 0.5, -0.5],
          [WIDE + 0.5, -0.5, -0.5],
          [-0.5, -0.5, -0.5]
        )}
        fill="#000000"
        opacity={isDark ? 0.35 : 0.1}
        transform="translate(0 16)"
      />
      <path
        d={poly(
          [-0.25, DEEP + 0.25, -0.5],
          [WIDE + 0.25, DEEP + 0.25, -0.5],
          [WIDE + 0.25, DEEP + 0.25, 0],
          [-0.25, DEEP + 0.25, 0]
        )}
        fill={t('#b9a58c')}
      />
      <path
        d={poly(
          [WIDE + 0.25, -0.25, -0.5],
          [WIDE + 0.25, DEEP + 0.25, -0.5],
          [WIDE + 0.25, DEEP + 0.25, 0],
          [WIDE + 0.25, -0.25, 0]
        )}
        fill={t('#a18d75')}
      />
      <path d={poly(...slab)} fill={t('#e9dfd0')} />
      <Box x={-0.25} y={-0.25} w={WIDE + 0.5} d={0.25} h={WALL} c={wall} />
      <Box x={-0.25} y={-0.25} w={0.25} d={DEEP + 0.5} h={WALL} c={wall} />
    </>
  );
}

/** Windows in the back walls, where no screen hangs. */
export function Windows({
  along,
  isDark,
  t,
}: {
  /** Where the windows of the long wall stop. */
  along: number;
  isDark: boolean;
  t: Light;
}) {
  const wall = t('#fffdf8');
  return (
    <>
      {[1, 4.4, 7.8, 11.2]
        .filter(x => x + 2.5 <= along)
        .map(x => (
          <path
            key={x}
            d={poly(
              [x, 0, 0.9],
              [x + 2.5, 0, 0.9],
              [x + 2.5, 0, 2.3],
              [x, 0, 2.3]
            )}
            fill={isDark ? '#3b4a7a' : '#bfe0ee'}
            stroke={shade(wall, -0.12)}
            strokeWidth={2}
          />
        ))}
      {[1.2, 4.6, 8, 12.3].map(y => (
        <path
          key={y}
          d={poly(
            [0, y, 0.9],
            [0, y + 2.3, 0.9],
            [0, y + 2.3, 2.3],
            [0, y, 2.3]
          )}
          fill={isDark ? '#35426c' : '#abd3e4'}
          stroke={shade(wall, -0.18)}
          strokeWidth={2}
        />
      ))}
    </>
  );
}

/** A room's tiled floor, outlined while it's picked. */
export function RoomFloor({
  room,
  outline,
  isDark,
  t,
}: {
  room: Room;
  outline?: string;
  isDark: boolean;
  t: Light;
}) {
  const { x, y, w, d } = room;
  const inset = 0.12;
  const line = (from: Spot, to: Spot) =>
    `M${P(...from).join(' ')}L${P(...to).join(' ')}`;
  return (
    <>
      <path
        d={poly(
          [x + inset, y + inset],
          [x + w - inset, y + inset],
          [x + w - inset, y + d - inset],
          [x + inset, y + d - inset]
        )}
        fill={t(room.color)}
        style={outline ? { stroke: outline } : undefined}
        strokeWidth={outline ? 4 : 0}
      />
      <path
        d={[
          ...Array.from({ length: Math.ceil(w) - 1 }, (_, index) =>
            line([x + index + 1, y + inset], [x + index + 1, y + d - inset])
          ),
          ...Array.from({ length: Math.ceil(d) - 1 }, (_, index) =>
            line([x + inset, y + index + 1], [x + w - inset, y + index + 1])
          ),
        ].join('')}
        stroke={isDark ? '#ffffff' : '#000000'}
        strokeOpacity={isDark ? 0.05 : 0.055}
      />
    </>
  );
}
