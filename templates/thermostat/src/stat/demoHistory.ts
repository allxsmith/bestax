/**
 * The demo's past: a year of days and what each used, and a pen's reading every
 * ten minutes since November. It's all worked out from the weather below, so a
 * page's figures agree with each other.
 */
import { scheduled } from './plan';
import {
  addDays,
  atMinutes,
  DAY,
  HOUR,
  isSameDay,
  midnightOf,
  MINUTE,
} from './time';
import type { Controls, DayUse, Doing, Reading, Room, Week } from './types';

/** The demo is always here: a Tuesday in January, at 7:40 PM. */
export const NOW = new Date(2027, 0, 19, 19, 40);
/** The pens' first day. */
export const SINCE = new Date(2026, 10, 1);

const workday = [
  { at: 0, target: 62 },
  { at: 6 * 60, target: 68 },
  { at: 8.5 * 60, target: 65 },
  { at: 16.5 * 60, target: 68 },
  { at: 22 * 60, target: 62 },
];
const weekend = [
  { at: 0, target: 62 },
  { at: 7.5 * 60, target: 68 },
  { at: 22.5 * 60, target: 62 },
];
export const WEEK: Week = [
  workday,
  workday,
  workday,
  workday,
  workday,
  weekend,
  weekend,
];

/** kWh a day for each degree the house is kept over what it's let to be. */
const PER_DEGREE = 0.85;
/** Degrees the sun, the stove and the people in it give for nothing. */
const FREE = 4;
/** kWh a day the fan takes. */
const FAN = 1.5;

/** No two days alike, and every visit the same. */
const wobble = (seed: number, by: number) =>
  by * (0.6 * Math.sin(seed * 1.9 + 0.7) + 0.4 * Math.cos(seed * 3.7));
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

/** How the heat's work falls across a day: most of it as the schedule warms the house back up. */
const HEAT_BY_HOUR = [
  3.2, 3.2, 3.3, 3.4, 3.5, 4.2, 7.4, 6.9, 4.9, 3.9, 3.5, 3.2, 3, 2.9, 2.9, 3.1,
  5.2, 6.3, 5.3, 4.7, 4.5, 4.3, 3.6, 3.2,
];
/** And the cooling's, most of it once the afternoon has warmed it. */
const COOL_BY_HOUR = [
  1, 0.8, 0.6, 0.5, 0.4, 0.4, 0.6, 1, 1.6, 2.4, 3.4, 4.6, 5.8, 6.8, 7.6, 8, 8,
  7.4, 6.4, 5.2, 4, 3, 2.2, 1.5,
];
const NONE = Array.from({ length: 24 }, () => 0);

const spread = (kwh: number, by: readonly number[], date: Date) =>
  by.map(
    (share, hour) =>
      ((kwh * share) / sum(by)) *
      (1 + 0.16 * Math.sin(hour * 2.7 + date.getDate() * 1.3)) *
      // An hour still to come has used nothing, and this one a part.
      Math.min(
        1,
        Math.max(
          0,
          (NOW.getTime() - atMinutes(date, hour * 60).getTime()) / HOUR
        )
      )
  );

/** Months the pens weren't there for: the average outside, and the meter's kWh of each. */
const METERED: Record<number, [outside: number, heat: number, cool: number]> = {
  1: [31, 812, 0],
  2: [39, 640, 0],
  3: [50, 318, 0],
  4: [60, 96, 38],
  5: [70, 0, 214],
  6: [76, 0, 402],
  7: [75, 0, 371],
  8: [65, 12, 148],
};

/** A back door stood open all one evening. */
export const OPEN_DOOR = new Date(2027, 0, 8, 17, 30);

function heatedDay(date: Date): DayUse {
  const month = date.getMonth();
  const day = date.getDate();
  const seed =
    (month === 0 ? 31 : month === 11 ? 0 : month === 10 ? -30 : -61) + day;
  const base =
    month === 9
      ? 58 - day * 0.34
      : month === 10
        ? 44 - day * 0.16
        : month === 11
          ? 39 - day * 0.14
          : 31 - day * 0.1;
  const coldSpell =
    month === 0 && day >= 11 && day <= 15
      ? -9
      : month === 11 && day >= 20 && day <= 23
        ? -7
        : 0;
  const outside = Math.round(base + coldSpell + wobble(seed, 7));
  const isAway = month === 10 && day >= 25 && day <= 28;
  const target = isAway ? 58 : month === 0 ? 65 : 66;
  const kwh =
    PER_DEGREE * Math.max(0, target - FREE - outside) +
    FAN +
    wobble(seed * 2.3, 1.5) +
    (isSameDay(date, OPEN_DOOR) ? 9 : 0);
  return {
    date,
    outside,
    target,
    heat: spread(Math.max(0.5, kwh), HEAT_BY_HOUR, date),
    cool: NONE,
  };
}

function meteredMonth(first: Date): DayUse[] {
  const month = first.getMonth();
  const [mean, heat, cool] = METERED[month];
  const length = new Date(first.getFullYear(), month + 1, 0).getDate();
  const days = Array.from({ length }, (_, index) => ({
    date: addDays(first, index),
    outside: Math.round(mean + wobble(index + month * 31, 7)),
  }));
  const colder = days.map(({ outside }) => Math.max(0.1, 62 - outside));
  const warmer = days.map(({ outside }) => Math.max(0.1, outside - 62));
  return days.map(({ date, outside }, index) => ({
    date,
    outside,
    target: cool > heat ? 74 : 66,
    heat: spread((heat * colder[index]) / sum(colder), HEAT_BY_HOUR, date),
    cool: spread((cool * warmer[index]) / sum(warmer), COOL_BY_HOUR, date),
  }));
}

/** Every day from last February to today. */
export const DAYS: readonly DayUse[] = [
  ...Object.keys(METERED).flatMap(month =>
    meteredMonth(new Date(2026, Number(month), 1))
  ),
  ...Array.from({ length: 31 + 30 + 31 + 19 }, (_, index) =>
    heatedDay(addDays(new Date(2026, 9, 1), index))
  ),
];

interface Past {
  from: Date;
  until: Date;
  target: number;
  by: 'hold' | 'away';
}
const AWAY: readonly Past[] = [
  {
    from: new Date(2026, 10, 25),
    until: new Date(2026, 10, 29),
    target: 58,
    by: 'away',
  },
  {
    from: new Date(2027, 0, 16, 9),
    until: new Date(2027, 0, 16, 18),
    target: 60,
    by: 'away',
  },
];
/** What was held in each room, and since when. */
const HELD: Record<string, readonly Past[]> = {
  living: [
    {
      from: new Date(2027, 0, 15, 18),
      until: new Date(2027, 0, 15, 22),
      target: 70,
      by: 'hold',
    },
  ],
  bedroom: [
    {
      from: new Date(2027, 0, 10, 21),
      until: addDays(NOW, 1),
      target: 64,
      by: 'hold',
    },
  ],
};
/** What a room gains from what goes on in it, in degrees every ten minutes, and how damp it runs. */
const HABITS: Record<string, { gain: (hour: number) => number; damp: number }> =
  {
    living: { gain: () => -0.01, damp: 38 },
    kitchen: { gain: h => (h >= 17 && h < 20 ? 0.16 : -0.002), damp: 43 },
    bedroom: { gain: () => -0.002, damp: 41 },
    work: { gain: () => -0.01, damp: 35 },
  };

const TEN = 10 * MINUTE;

function draw(room: Room, controls: Controls): Reading[] {
  const held = [...(HELD[room.id] ?? []), ...AWAY];
  const habits = HABITS[room.id] ?? HABITS.living;
  const { offset } = room;
  const plain = { ...room, hold: null };
  const list: Reading[] = [];
  const past = DAYS.filter(({ date }) => date >= SINCE);
  let inside = 63 + offset / 2;
  let isOn = false;
  for (const [index, { date, outside: mean }] of past.entries()) {
    for (let step = 0; step < 144; step += 1) {
      const at = new Date(date.getTime() + step * TEN);
      if (at > NOW) return list;
      const hour = step / 6;
      const over = held.find(one => one.from <= at && at < one.until);
      // It was kept a degree warmer before the new year.
      const extra = date.getFullYear() < 2027 ? 1 : 0;
      const target = over
        ? over.target
        : scheduled(controls, plain, at) + extra;
      const near = past[index + (hour < 12 ? -1 : 1)]?.outside ?? mean;
      const mix = Math.abs(hour - 12) / 24;
      const outside =
        mean * (1 - mix) +
        near * mix +
        6 * Math.sin(((hour - 9) / 12) * Math.PI) +
        0.5 * Math.sin(step * 0.37 + index) * Math.cos(step * 0.11);
      if (inside < target - 0.5) isOn = true;
      if (inside > target + 0.5) isOn = false;
      inside +=
        (isOn ? 0.52 : 0) + habits.gain(hour) - (inside - outside) * 0.0043;
      const doing: Doing | null = isOn ? 'heat' : null;
      list.push({
        at,
        inside,
        outside,
        target,
        damp:
          habits.damp +
          3 * Math.cos(((hour - 5) / 12) * Math.PI) +
          Math.sin(step * 0.21 + index * 2),
        doing,
        by: over?.by ?? 'schedule',
      });
    }
  }
  return list;
}

const drawn = new Map<string, Reading[]>();

/** A room's readings, drawn the first time they're asked for. */
export function readingsOf(room: Room, controls: Controls): Reading[] {
  const have = drawn.get(room.id);
  if (have) return have;
  const made = draw(room, controls);
  drawn.set(room.id, made);
  return made;
}

/** Whole days between two moments, both included. */
export const daysOf = (from: Date, to: Date) =>
  DAYS.filter(
    ({ date }) =>
      date >= midnightOf(from) &&
      date.getTime() < midnightOf(to).getTime() + DAY
  );
