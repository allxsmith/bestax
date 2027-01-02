/**
 * The meter: what every circuit drew in each half hour of four weeks, today
 * and tomorrow, and which of the roof, the battery and the grid it came from.
 * It stands where your own meter's readings go. It reads in tenths of a kWh,
 * and everything on the pages is a sum of those readings, never rounded again,
 * so a half hour, an hour, a day and a month agree.
 */
import {
  CAPACITY,
  CIRCUIT_IDS,
  HALF_HOURS,
  NOW,
  PAST_DAYS,
  RESERVE,
  priceAt,
  weekdayOf,
  type CircuitId,
} from './building';

/** Kilowatt hours from each of the three places power comes from. */
export interface Sources {
  sun: number;
  battery: number;
  grid: number;
}

/** One half hour. Every amount is in kWh. */
export interface HalfHour {
  day: number;
  half: number;
  load: Record<CircuitId, number>;
  /** All the circuits together. */
  use: number;
  from: Sources;
  /** The same by circuit. They add up to `load` and to `from`, tenth by tenth. */
  parts: Record<CircuitId, Sources>;
  /** What the roof made to spare: kept, and sold. */
  stored: number;
  sold: number;
  /** What the battery holds as the half hour ends. */
  level: number;
}

/** The most the battery takes or gives in half an hour. */
const FLOW = 15;

/** The share of what goes into the battery that comes out again. */
const KEPT = 0.94;

/** Down to a tenth, past the hair a sum of tenths can be under one. */
const tenthsIn = (value: number) => Math.floor(value * 10 + 1e-6);
const toTenth = (value: number) => Math.round(value * 10) / 10;

/**
 * Hands `total` tenths out by weight, whole ones, none past its weight. What
 * rounding down leaves goes to those that lost the most.
 */
function handOut(total: number, weights: number[]) {
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map(weight => (all ? (weight * total) / all : 0));
  const given = exact.map(part => Math.floor(part + 1e-9));
  const order = exact.map((_, index) => index);
  order.sort((a, b) => exact[b]! - given[b]! - (exact[a]! - given[a]!));
  let left = total - given.reduce((sum, part) => sum + part, 0);
  for (const index of order) {
    if (left <= 0) break;
    given[index]! += 1;
    left -= 1;
  }
  return given;
}

/** Each circuit's part of a half hour's sources, in the building's own mix. */
function partsOf(load: Record<CircuitId, number>, from: Sources) {
  let left = CIRCUIT_IDS.map(id => Math.round(load[id] * 10));
  const take = (source: number) => {
    const given = handOut(Math.round(source * 10), left);
    left = left.map((rest, index) => rest - given[index]!);
    return given;
  };
  const sun = take(from.sun);
  const battery = take(from.battery);
  return Object.fromEntries(
    CIRCUIT_IDS.map((id, index) => [
      id,
      {
        sun: sun[index]! / 10,
        battery: battery[index]! / 10,
        grid: left[index]! / 10,
      },
    ])
  ) as Record<CircuitId, Sources>;
}

/**
 * A number from 0 to 1 that is the same every time for the same seed. Its
 * mixing step is the one in Mulberry32, by Tommy Ettinger (2017), dedicated to
 * the public domain under
 * CC0 1.0: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
function noise(seed: number) {
  let t = (seed * 2654435761 + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** How clear the last days were, and tomorrow is to be, from 0 to 1. */
const SKY: Record<number, number> = {
  1: 0.86,
  0: 0.97,
  [-1]: 0.78,
  [-2]: 0.93,
  [-3]: 0.52,
  [-4]: 0.88,
  [-5]: 0.95,
  [-6]: 0.4,
  [-7]: 0.71,
};

/** What the roof makes in a half hour. */
function madeIn(day: number, half: number) {
  const hour = half / 2 + 0.25;
  if (hour < 5 || hour > 21) return 0;
  const clear = SKY[day] ?? 0.42 + 0.56 * noise(day + 900);
  const cloud =
    1 -
    (1 - clear) * 1.1 * noise((day + 60) * 31 + half * 5) -
    (clear > 0.9 ? 0 : 0.05);
  const height = Math.sin(((hour - 5) / 16) * Math.PI);
  return (47 * height ** 1.45 * Math.max(0.1, (clear + cloud) / 2)) / 2;
}

/** Kilowatts by the time of day: the first row the hour is inside, or `rest`. */
const during = (
  hour: number,
  rest: number,
  ...rows: [from: number, to: number, power: number][]
) => rows.find(([from, to]) => hour >= from && hour < to)?.[2] ?? rest;

/** What each circuit draws in a half hour, with tomorrow's ovens `late` half hours later. */
function drawIn(day: number, half: number, late: number) {
  const hour = half / 2;
  const weekday = weekdayOf(day);
  const bakeHour = day === 1 ? hour - late / 2 : hour;

  // The cold store works harder in the warm of the day, and three times
  // someone left its door open.
  let cold = 3.1 + 1.5 * Math.max(0, Math.sin(((hour - 8) / 14) * Math.PI));
  if (day === -2) cold += during(hour, 0, [13, 13.5, 2.6], [13.5, 17, 4.8]);
  if (day === -9) cold += during(hour, 0, [18, 20.5, 3.4]);
  if (day === -12) cold += during(hour, 0, [6, 7.5, 3.1]);

  const power: Record<CircuitId, number> = {
    // No bread on a Monday.
    'bread-ovens':
      weekday === 1
        ? 0
        : during(
            bakeHour,
            0,
            [3, 3.5, 12],
            [3.5, 6, 21],
            [6, 7, 15],
            [7, 7.5, 6]
          ),
    'cold-store': cold,
    // The kiln is fired on Tuesdays and Thursdays.
    'pottery-kiln':
      weekday === 2 || weekday === 4
        ? during(hour, 0, [9, 10, 6], [10, 13, 10.5], [13, 14.5, 8])
        : 0,
    'joinery-shop':
      weekday > 0 && weekday < 6
        ? during(hour, 0.3, [8, 12, 6.4], [13, 17, 5.6])
        : 0.3,
    cafe:
      weekday === 1
        ? 0.4
        : during(hour, 0.4, [7, 8, 3], [8, 15.5, 5.8], [15.5, 16.5, 2]),
    'lights-and-air': during(hour, 1, [6, 19, 2.8]),
    // The vans stay parked on a Sunday.
    'van-chargers':
      weekday === 0 ? 0 : during(hour, 0, [16.5, 18.5, 10.5], [18.5, 19.5, 5]),
  };

  const load = {} as Record<CircuitId, number>;
  CIRCUIT_IDS.forEach((id, index) => {
    const seed = (day + 50) * 97 + half * 13 + (index + 1) * 7919;
    // Kilowatts for half an hour are half as many kilowatt hours.
    load[id] = toTenth((power[id] * (1 + (noise(seed) - 0.5) * 0.16)) / 2);
  });
  return load;
}

/**
 * Every half hour from four weeks back to the end of tomorrow. The roof goes
 * to the circuits first, then into the battery, then to the grid. What the
 * roof can't cover comes from the battery down to its reserve, then the grid.
 */
function readMeter(late: number) {
  const slots: HalfHour[] = [];
  let level = 52;
  for (let day = -PAST_DAYS; day <= 1; day += 1)
    for (let half = 0; half < HALF_HOURS; half += 1) {
      const load = drawIn(day, half, late);
      const use = toTenth(
        CIRCUIT_IDS.reduce((total, id) => total + load[id], 0)
      );
      const made = toTenth(madeIn(day, half));
      const sun = Math.min(use, made);
      const battery =
        tenthsIn(Math.min(use - sun, FLOW, Math.max(0, level - RESERVE))) / 10;
      level -= battery;
      const stored =
        tenthsIn(Math.min(made - sun, FLOW, (CAPACITY - level) / KEPT)) / 10;
      const from = { sun, battery, grid: toTenth(use - sun - battery) };
      level += stored * KEPT;
      slots.push({
        day,
        half,
        load,
        use,
        from,
        parts: partsOf(load, from),
        stored,
        sold: toTenth(made - sun - stored),
        level,
      });
    }
  return slots;
}

/** The half hours the ovens can start in tomorrow, 03:00 to 05:00. */
export const OVEN_STARTS = [6, 7, 8, 9, 10];

/** How long a bake takes, in half hours. */
export const BAKE = 9;

/** The meter for each of `OVEN_STARTS`. They part only tomorrow. */
const PLANS = OVEN_STARTS.map((_, late) => readMeter(late));

const METER = PLANS[0]!;

/** One half hour, as measured, or as planned where it's still to come. */
export const slotAt = (day: number, half: number) =>
  METER[(day + PAST_DAYS) * HALF_HOURS + half]!;

/** A day's half hours, those of today still to come with the rest. */
export const wholeDay = (day: number) => METER.filter(slot => slot.day === day);

/** Every half hour measured so far from `from` to `to`, both included. */
export const measured = (from: number, to = from) =>
  METER.filter(
    slot =>
      slot.day >= from &&
      slot.day <= to &&
      (slot.day < 0 || (slot.day === 0 && slot.half < NOW))
  );

const sum = (slots: HalfHour[], of: (slot: HalfHour) => number) =>
  slots.reduce((total, slot) => total + of(slot), 0);

/** What the night comes to with the ovens on at `start`. */
export function planFor(start: number) {
  const plan = PLANS[OVEN_STARTS.indexOf(start)] ?? METER;
  const isAhead = (slot: HalfHour) =>
    (slot.day === 0 && slot.half >= NOW) || slot.day === 1;
  // To noon tomorrow, when the roof has long caught up.
  const ahead = plan.filter(
    slot => isAhead(slot) && (slot.day === 0 || slot.half < 24)
  );
  const short = ahead.find(slot => slot.from.grid > 0.05);
  // The battery gives out partway through that half hour.
  const gone = short
    ? short.half * 30 +
      (30 * short.from.battery) / (short.from.battery + short.from.grid)
    : null;
  return {
    /** From midday to ten tomorrow, for the chart. */
    slots: plan.filter(
      slot =>
        (slot.day === 0 && slot.half >= 24) ||
        (slot.day === 1 && slot.half < 20)
    ),
    ready: slotAt(0, NOW - 1).level - RESERVE,
    bake: sum(ahead, slot => slot.load['bread-ovens']),
    other: sum(
      ahead.filter(slot => slot.day === 0 || slot.half < 15),
      slot => slot.use - slot.load['bread-ovens']
    ),
    bought: sum(ahead, slot => slot.from.grid),
    cost: sum(ahead, slot => slot.from.grid * priceAt(slot.half)),
    /** Minutes past midnight, to the nearest five, or null if it never does. */
    gone: gone === null ? null : Math.round(gone / 5) * 5,
  };
}
