import { niceTicks } from './ticks';

/** The size of a tick's label, in pixels. */
export const TICK_SIZE = 12;

/** The size of the words under the figures, in pixels. */
export const STATUS_SIZE = 13;

/** The room between two tick labels, in pixels. */
const TICK_GAP = 6;

/** The most ticks a scale is asked for, whatever `tickCount` says. */
const MOST_TICKS = 50;

/** The characters drawn about half as wide as a digit. */
const NARROW = /[\s.,:;'’|()[\]!ijlt\p{M}]/u;

/** The scripts whose characters are drawn about as wide as they're tall. */
const WIDE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u;

/**
 * About how wide a text is drawn. An SVG can't say before it's in the page,
 * so each character is taken as a width a little over what most fonts give
 * it.
 */
export const textWidth = (text: string, size: number) =>
  [...text].reduce(
    (sum, character) =>
      sum + (WIDE.test(character) ? 1 : NARROW.test(character) ? 0.33 : 0.6),
    0
  ) * size;

/** One tick of a scale: its value as written. */
export interface Tick {
  value: number;
  text: string;
}

/** The ticks a scale is offered: both its ends, with round values between. */
export function gaugeTicks(
  { min, max }: { min: number; max: number },
  count: number,
  write: (value: number) => string
): Tick[] {
  const between = niceTicks(min, max, Math.min(count, MOST_TICKS)).filter(
    value => value > min && value < max
  );
  return [min, max, ...between].map(value => ({ value, text: write(value) }));
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const apart = (a: Box, b: Box) =>
  a.right + TICK_GAP <= b.left ||
  b.right + TICK_GAP <= a.left ||
  a.bottom <= b.top ||
  b.bottom <= a.top;

/**
 * The ticks there's room for: the ends first, then each of the others whose
 * label keeps clear of the ones already kept and doesn't repeat one of them.
 */
function fitTicks<T extends Tick>(ticks: T[], boxOf: (tick: T) => Box): T[] {
  const kept: { tick: T; box: Box }[] = [];
  for (const tick of ticks) {
    const box = boxOf(tick);
    if (
      kept.every(
        other => other.tick.text !== tick.text && apart(other.box, box)
      )
    ) {
      kept.push({ tick, box });
    }
  }
  return kept.map(({ tick }) => tick);
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Rounds to a hundredth, so the server and the browser write one number. */
const round = (value: number) => Math.round(value * 100) / 100;

/** Where a round gauge's scale starts and how far it turns, in degrees. */
export interface Sweep {
  start: number;
  /** Counter-clockwise when positive, as the angles are, and at most a turn. */
  turn: number;
}

/** The sweep two angles make, or nothing where they make none. */
export function readSweep(start: number, end: number): Sweep | null {
  if (!Number.isFinite(start) || !Number.isFinite(end) || start === end) {
    return null;
  }
  return { start, turn: Math.min(360, Math.max(-360, end - start)) };
}

/** How thick the ring is, and how long and wide its pointer, by radius. */
const RING = 0.15;
const LONG = 0.17;
const SPREAD = LONG * 0.42;

/**
 * The box a sweep fits in, on a circle of radius 1, y upward: its arc, and
 * the pointer at either end, which hangs below an arc too shallow to reach
 * the level of its center.
 */
function sweepBox({ start, turn }: Sweep) {
  const low = Math.min(start, start + turn);
  const high = Math.max(start, start + turn);
  const angles = [low, high];
  for (let at = Math.ceil(low / 90) * 90; at <= high; at += 90) angles.push(at);
  const xs = angles.map(angle => Math.cos(radians(angle)));
  const ys = angles.map(angle => Math.sin(radians(angle)));
  for (const angle of [radians(low), radians(high)]) {
    for (const aside of [-SPREAD, SPREAD]) {
      const base = 1 - RING - LONG;
      xs.push(Math.cos(angle) * base - Math.sin(angle) * aside);
      ys.push(Math.sin(angle) * base + Math.cos(angle) * aside);
    }
  }
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    bottom: Math.min(...ys),
    top: Math.max(...ys),
  };
}

/** How wide a round gauge is drawn before the browser has measured it. */
export const ROUND_WIDTH = 260;

/** The radius of a ring as a share of the width it's given. */
const ROUND_SHARE = 0.354;

/** The room above and below a round gauge's ring, for its tick labels. */
const ROUND_TOP = 24;
const ROUND_BOTTOM = 20;

/**
 * How tall a round gauge is for its width: a share of it, for the ring, and
 * the pixels its labels take, which don't shrink with it.
 */
export function roundHeight(sweep: Sweep) {
  const box = sweepBox(sweep);
  return {
    share: round(
      ((box.top - box.bottom) * ROUND_SHARE * 2) / (box.right - box.left)
    ),
    pixels: ROUND_TOP + ROUND_BOTTOM,
  };
}

/** How far inside the ring each pointer's base sits past its length. */
const INNER = 3;
const OUTER = 6;

/** The least room between a pointer and the figures, in pixels. */
const CLEAR = 5;

/** A tick placed beside a round gauge's ring. */
export interface PlacedTick extends Tick {
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  /** The mark between the ring and the label, where there's one. */
  mark?: string | undefined;
}

/** A round gauge laid out in a box of a size. */
export interface RoundLayout {
  radius: number;
  /** How thick the ring is. */
  ring: number;
  ticks: PlacedTick[];
  /** The path of the ring from one value to another. */
  arc: (from: number, to: number) => string;
  /** The path of a limit's mark across the ring. */
  cross: (value: number) => string;
  /** The path of the pointer at a value; `outer` for the one around it. */
  pointer: (value: number, outer?: boolean) => string;
  /** The radius of the circle the figures have to themselves. */
  room: number;
  center: { x: number; y: number };
  /** The edges of the ring and its pointers from its center, in pixels, y upward. */
  bounds: Box;
}

/**
 * Lays a round gauge out: the largest ring whose tick labels fit the box,
 * with fewer ticks where all of them would shrink it a lot. An end of the
 * scale in the lower half has its label under it, where the ring leaves that
 * clear, and the others have theirs outside the ring.
 */
export function layoutRound({
  width,
  height,
  sweep,
  scale,
  ticks,
  hasOuter,
}: {
  width: number;
  height: number;
  sweep: Sweep;
  scale: { min: number; max: number };
  ticks: Tick[];
  /** Whether the larger pointer around the first is drawn too. */
  hasOuter: boolean;
}): RoundLayout {
  const box = sweepBox(sweep);
  const middle = (box.left + box.right) / 2;
  const angleOf = (value: number) =>
    sweep.start +
    Math.min(1, Math.max(0, (value - scale.min) / (scale.max - scale.min))) *
      sweep.turn;

  const sides = ticks.map((tick, index) => {
    const angle = radians(angleOf(tick.value));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      ...tick,
      cos,
      sin,
      under:
        index < 2 &&
        sin < 0.01 &&
        Math.abs(cos) >= 0.2 &&
        // The ring leaves this end upward, and doesn't come back round
        // beneath it, so there's nothing under it to write over.
        cos * sweep.turn * (index === 0 ? 1 : -1) > 0 &&
        Math.abs(sweep.turn) <= 300,
    };
  });
  type Side = (typeof sides)[number];
  /** How far a label reaches past the ring to its left and right. */
  const reach = (side: Side) => {
    const text = textWidth(side.text, TICK_SIZE);
    if (side.under || Math.abs(side.cos) < 0.2) return [text / 2, text / 2];
    const gap = Math.abs(side.cos) * 11;
    return side.cos > 0 ? [0, gap + text] : [gap + text, 0];
  };
  const tallest = (height - ROUND_TOP - ROUND_BOTTOM) / (box.top - box.bottom);
  const radiusFor = (wanted: Side[]) => {
    let radius = Math.min(tallest, (width - 12) / (box.right - box.left));
    for (const side of wanted) {
      const [left, right] = reach(side);
      const past = side.cos - middle;
      if (past > 0.01) radius = Math.min(radius, (width / 2 - right) / past);
      if (past < -0.01) radius = Math.min(radius, (width / 2 - left) / -past);
    }
    return Math.max(radius, 12);
  };
  const ends = sides.slice(0, 2);
  const widest = radiusFor(ends);
  const all = radiusFor(sides);
  const offered =
    all >= widest * 0.85
      ? sides
      : // The ones above or below the ring, which take none of its width.
        sides.filter(
          (side, index) => index < 2 || radiusFor([side]) >= widest * 0.95
        );
  const radius = offered === sides ? all : radiusFor(offered);

  const ring = Math.max(6, radius * RING);
  const inner = radius - ring;
  const center = {
    x: width / 2 - middle * radius,
    y:
      (height - ROUND_TOP - ROUND_BOTTOM - (box.top - box.bottom) * radius) /
        2 +
      ROUND_TOP +
      box.top * radius,
  };
  const at = (angle: number, distance: number) =>
    `${round(center.x + distance * Math.cos(angle))} ${round(
      center.y - distance * Math.sin(angle)
    )}`;

  const placed = fitTicks(
    offered.map(side => {
      const { cos, sin, under } = side;
      const angle = Math.atan2(sin, cos);
      return {
        value: side.value,
        text: side.text,
        x: round(center.x + cos * (under ? radius - ring / 2 : radius + 11)),
        y: round(
          under
            ? center.y - sin * radius + 15
            : center.y - sin * (radius + 13) + 4
        ),
        anchor:
          under || Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end',
        mark: under
          ? undefined
          : `M${at(angle, radius + 2)}L${at(angle, radius + 7)}`,
      } satisfies PlacedTick;
    }),
    tick => {
      const text = textWidth(tick.text, TICK_SIZE);
      const left =
        tick.x -
        (tick.anchor === 'middle'
          ? text / 2
          : tick.anchor === 'end'
            ? text
            : 0);
      return {
        left,
        right: left + text,
        top: tick.y - TICK_SIZE + 1,
        bottom: tick.y + 3,
      };
    }
  );

  // The pointer reaches from the ring toward the middle, and the figures
  // keep to a circle inside it, so they're clear of it at every angle.
  const long = Math.max(8, radius * LONG);
  const wide = (long * SPREAD) / LONG;
  return {
    radius,
    ring,
    ticks: placed,
    arc: (from, to) => {
      const first = radians(angleOf(from));
      const last = radians(angleOf(to));
      const half = (first + last) / 2;
      // In two halves, since one arc can't draw a whole turn.
      const out = last > first ? 0 : 1;
      const outer = (angle: number) =>
        `A${round(radius)} ${round(radius)} 0 0 ${out} ${at(angle, radius)}`;
      const back = (angle: number) =>
        `A${round(inner)} ${round(inner)} 0 0 ${1 - out} ${at(angle, inner)}`;
      return `M${at(first, radius)}${outer(half)}${outer(last)}L${at(last, inner)}${back(half)}${back(first)}Z`;
    },
    cross: value => {
      const angle = radians(angleOf(value));
      return `M${at(angle, inner - 3)}L${at(angle, radius + 3)}`;
    },
    pointer: (value, outer = false) => {
      const angle = radians(angleOf(value));
      const tip = inner - (outer ? 0.5 : 3);
      const base = inner - long - (outer ? OUTER : INNER);
      const spread = Math.atan2(wide + (outer ? 4 : 0), base);
      const corner = Math.hypot(wide + (outer ? 4 : 0), base);
      return `M${at(angle, tip)}L${at(angle + spread, corner)}L${at(angle - spread, corner)}Z`;
    },
    room: Math.max(0, inner - long - (hasOuter ? OUTER : INNER) - CLEAR),
    center: { x: round(center.x), y: round(center.y) },
    bounds: {
      left: box.left * radius,
      right: box.right * radius,
      top: box.top * radius,
      bottom: box.bottom * radius,
    },
  };
}

/** Splits words into two lines where the longer comes out shortest. */
const inTwo = (text: string): string[] => {
  const words = text.split(' ');
  let best = [text];
  for (let at = 1; at < words.length; at++) {
    const split = [words.slice(0, at).join(' '), words.slice(at).join(' ')];
    if (
      Math.max(...split.map(line => line.length)) <
      Math.max(...best.map(line => line.length))
    ) {
      best = split;
    }
  }
  return best;
};

/** The room the status' icon takes before its words, in pixels. */
export const ICON_ROOM = 18;

/** What's written in the middle of a round gauge. */
export interface Figures {
  value: string;
  unit: string;
  status: string;
}

/** The figures and words placed in the middle of a round gauge. */
export interface PlacedFigures {
  x: number;
  /** The baseline of the figures, and their size. */
  y: number;
  size: number;
  /** The unit's baseline on a line of its own, or nothing beside them. */
  unitY: number | null;
  /** The size the unit is written in. */
  unitSize: number;
  /** The words' lines, where there was room for them. */
  status: { y: number; text: string }[];
  /** How wide the words are with their shape, which starts their block. */
  statusWidth: number;
}

/** The largest and the smallest the figures are written, in pixels. */
const LARGEST = 30;
const SMALLEST = 12;

/** The smallest the figures go to let something else in beside them. */
const SHARED = 18;

const LINE = 1.15;

/**
 * Writes the figures as large as the circle clear of the pointer allows:
 * with the unit and the words, else with the unit, on a line of its own if it
 * has to be. Nothing where there isn't room for the figures at a size that
 * can be read, and the gauge writes them under the drawing.
 */
export function placeFigures(
  { room, center, bounds }: Pick<RoundLayout, 'room' | 'center' | 'bounds'>,
  { value, unit, status }: Figures
): PlacedFigures | null {
  const attempt = (
    smallest: number,
    statusLines: string[],
    ownLine: boolean
  ): PlacedFigures | null => {
    const statusWidth =
      ICON_ROOM +
      Math.max(0, ...statusLines.map(line => textWidth(line, STATUS_SIZE)));
    for (let size = LARGEST; size >= smallest; size--) {
      const unitSize = Math.max(11, Math.round(size * 0.47));
      const figures = textWidth(value, size);
      const suffix = textWidth(unit, unitSize);
      const lines = [
        { width: ownLine ? figures : figures + suffix, height: size * 0.9 },
        ...(ownLine ? [{ width: suffix, height: unitSize * LINE }] : []),
        ...statusLines.map((_, index) => ({
          width: statusWidth,
          height: STATUS_SIZE * LINE + (index === 0 ? 3 : 0),
        })),
      ];
      const tall = lines.reduce((sum, line) => sum + line.height, 0);
      const wide = Math.max(...lines.map(line => line.width));
      if (
        wide > bounds.right - bounds.left ||
        tall > bounds.top - bounds.bottom
      ) {
        continue;
      }
      // In the middle of the circle, or as near as the ring's sweep allows,
      // such as above the ends of a half ring.
      const x = Math.min(
        bounds.right - wide / 2,
        Math.max(bounds.left + wide / 2, 0)
      );
      const up = Math.min(
        bounds.top - tall / 2,
        Math.max(bounds.bottom + tall / 2, 0)
      );
      let edge = up + tall / 2;
      const fits = lines.every(line => {
        const top = edge;
        edge -= line.height;
        const farX = Math.abs(x) + line.width / 2;
        const farY = Math.max(Math.abs(top), Math.abs(edge));
        return Math.hypot(farX, farY) <= room;
      });
      if (!fits) continue;
      let from = center.y - up - tall / 2;
      const baselines = lines.map(line => {
        from += line.height;
        return from - line.height * 0.18;
      });
      const first = ownLine ? 2 : 1;
      return {
        x: round(center.x + x),
        y: round(baselines[0]),
        size,
        unitY: ownLine ? round(baselines[1]) : null,
        unitSize,
        status: statusLines.map((text, index) => ({
          text,
          y: round(baselines[first + index]),
        })),
        statusWidth,
      };
    }
    return null;
  };
  return (
    (status
      ? (attempt(SHARED, [status], false) ??
        attempt(SHARED, inTwo(status), false))
      : null) ??
    attempt(SHARED, [], false) ??
    (unit ? attempt(SMALLEST, [], true) : null) ??
    attempt(SMALLEST, [], false)
  );
}

/** How a straight gauge's parts sit across its scale, in pixels. */
export const STRAIGHT = {
  /** The room for the pointer. */
  pointer: 22,
  /** How thick the scale is. */
  track: 14,
  /** How thick it is upright. */
  upright: 28,
} as const;

/** A tick placed along a straight gauge's scale. */
export interface StraightTick extends Tick {
  at: number;
}

/** A straight gauge laid out along a length. */
export interface StraightLayout {
  ticks: StraightTick[];
  /** How far along the drawing a value is, in pixels. */
  place: (value: number) => number;
}

/**
 * Lays a straight gauge's scale out along `length`, inset at both ends by
 * `inset`. `reverse` runs it from the far end, as an upright scale runs up
 * from the bottom and a right-to-left page's runs from the right.
 */
export function layoutStraight({
  length,
  inset,
  reverse,
  isUpright,
  scale,
  ticks,
}: {
  length: number;
  inset: number;
  reverse: boolean;
  isUpright: boolean;
  scale: { min: number; max: number };
  ticks: Tick[];
}): StraightLayout {
  const run = Math.max(0, length - inset * 2);
  const place = (value: number) => {
    const share = Math.min(
      1,
      Math.max(0, (value - scale.min) / (scale.max - scale.min))
    );
    return round(inset + run * (reverse ? 1 - share : share));
  };
  return {
    place,
    ticks: fitTicks(
      ticks.map(tick => ({ ...tick, at: place(tick.value) })),
      tick => {
        const half = isUpright
          ? TICK_SIZE / 2 + 1
          : textWidth(tick.text, TICK_SIZE) / 2;
        // Along one axis, so upright ticks are told apart by their height.
        return isUpright
          ? { left: 0, right: 0, top: tick.at - half, bottom: tick.at + half }
          : { left: tick.at - half, right: tick.at + half, top: 0, bottom: 1 };
      }
    ),
  };
}

/** The inset a flat scale needs for its end labels, which are centered on its ends. */
export const straightInset = (ticks: Tick[], length: number) =>
  Math.min(
    Math.max(
      10,
      ...ticks.slice(0, 2).map(tick => textWidth(tick.text, TICK_SIZE) / 2)
    ),
    length / 4
  );
