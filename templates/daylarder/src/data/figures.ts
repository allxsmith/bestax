/**
 * What the pages show, added up from the meter. Its readings are tenths of a
 * kWh, and a circuit's money is worked out to the cent for each half hour, so
 * every figure is a sum of the same parts, and agrees with the others.
 */
import {
  NOW,
  PAST_DAYS,
  SELL_PRICE,
  priceAt,
  type CircuitId,
} from './building';
import { measured, slotAt, type HalfHour, type Sources } from './meter';

/** A sum of tenths, or of cents, without the hair a computer adds to one. */
const tenth = (value: number) => Math.round(value * 10) / 10;
const cent = (value: number) => Math.round(value * 100) / 100;

const add = <T>(rows: readonly T[], of: (row: T) => number) =>
  rows.reduce((total, row) => total + of(row), 0);

export interface Power extends Sources {
  use: number;
}

export interface CircuitTally extends Power {
  id: CircuitId;
  /** What the grid's part cost, and what the other two would have. */
  paid: number;
  sunSaved: number;
  batterySaved: number;
}

export interface Tally extends Omit<CircuitTally, 'id'> {
  /** The circuits, the one that drew the most first. */
  circuits: CircuitTally[];
  /** All of it at the grid's price. */
  full: number;
  /** The whole building's spare power, whichever circuits are counted. */
  stored: number;
  sold: number;
  earned: number;
}

export function tally(slots: HalfHour[], ids: readonly CircuitId[]): Tally {
  const circuits = ids
    .map((id): CircuitTally => {
      const kWh = (source: keyof Sources) =>
        tenth(add(slots, slot => slot.parts[id][source]));
      const dollars = (source: keyof Sources) =>
        cent(
          add(slots, slot => cent(slot.parts[id][source] * priceAt(slot.half)))
        );
      return {
        id,
        sun: kWh('sun'),
        battery: kWh('battery'),
        grid: kWh('grid'),
        use: tenth(add(slots, slot => slot.load[id])),
        paid: dollars('grid'),
        sunSaved: dollars('sun'),
        batterySaved: dollars('battery'),
      };
    })
    .sort((a, b) => b.use - a.use);
  const total = (key: Exclude<keyof CircuitTally, 'id'>) =>
    add(circuits, circuit => circuit[key]);
  const paid = cent(total('paid'));
  const sunSaved = cent(total('sunSaved'));
  const batterySaved = cent(total('batterySaved'));
  return {
    circuits,
    use: tenth(total('use')),
    sun: tenth(total('sun')),
    battery: tenth(total('battery')),
    grid: tenth(total('grid')),
    paid,
    sunSaved,
    batterySaved,
    full: cent(paid + sunSaved + batterySaved),
    stored: tenth(add(slots, slot => slot.stored)),
    sold: tenth(add(slots, slot => slot.sold)),
    earned: cent(add(slots, slot => cent(slot.sold * SELL_PRICE))),
  };
}

/** A reading in whole tenths, which add up with no hair to turn a tie. */
const inTenths = (value: number) => Math.round(value * 10);

/**
 * The mean of a circuit's same half hour on that weekday in the one to four
 * weeks before, or null with none. It's in twelfths of a tenth, which are whole
 * numbers for a mean of up to four, so nothing is rounded yet.
 */
function usualTwelfths(day: number, half: number, id: CircuitId) {
  const days = [1, 2, 3, 4]
    .map(weeks => day - weeks * 7)
    .filter(before => before >= -PAST_DAYS);
  return days.length
    ? add(days, before => inTenths(slotAt(before, half).load[id])) *
        (12 / days.length)
    : null;
}

/** What a circuit usually draws in a half hour, to a tenth, or null with no weeks before. */
export function usualAt(day: number, half: number, id: CircuitId) {
  const usual = usualTwelfths(day, half, id);
  return usual === null ? null : Math.round(usual / 12) / 10;
}

/**
 * How far over the usual circuits drew in some half hours, below zero for
 * under it, or null with no weeks before. It isn't rounded: whoever writes it
 * rounds it, once.
 */
export function overUsual(slots: HalfHour[], ids: readonly CircuitId[]) {
  let twelfths = 0;
  for (const slot of slots)
    for (const id of ids) {
      const usual = usualTwelfths(slot.day, slot.half, id);
      if (usual === null) return null;
      twelfths += inTenths(slot.load[id]) * 12 - usual;
    }
  return twelfths / 120;
}

/** Where each circuit group's power came from in one half hour or one day. */
export function powerOf(slots: HalfHour[], ids: readonly CircuitId[]): Power {
  const { use, sun, battery, grid } = tally(slots, ids);
  return { use, sun, battery, grid };
}

/* A circuit's page: two weeks of hours against what is usual for each. */

/** How many days a circuit's page goes back, today with them. */
export const CIRCUIT_DAYS = 14;

const drawnIn = (day: number, hour: number, id: CircuitId) =>
  tenth(slotAt(day, hour * 2).load[id] + slotAt(day, hour * 2 + 1).load[id]);

/** What an hour drew in 28 days, without its two highest and two lowest. */
function usualRange(hour: number, id: CircuitId): [number, number] {
  const seen: number[] = [];
  for (let day = -PAST_DAYS; day < 0; day += 1)
    seen.push(drawnIn(day, hour, id));
  seen.sort((a, b) => a - b);
  return [seen[2]!, seen[PAST_DAYS - 3]!];
}

export interface HourRow extends Power {
  day: number;
  hour: number;
  low: number;
  high: number;
  paid: number;
  isAbove: boolean;
  /** False for the hour that is still going, which has its first half alone. */
  isWhole: boolean;
}

/** Every hour a circuit has had since the first of its days, the one still going with them. */
export function hoursOf(id: CircuitId): HourRow[] {
  const ranges = Array.from({ length: 24 }, (_, hour) => usualRange(hour, id));
  const rows: HourRow[] = [];
  for (let day = 1 - CIRCUIT_DAYS; day <= 0; day += 1)
    for (let hour = 0; hour < 24; hour += 1) {
      const slots = [slotAt(day, hour * 2), slotAt(day, hour * 2 + 1)].filter(
        slot => day < 0 || slot.half < NOW
      );
      if (!slots.length) break;
      const isWhole = slots.length === 2;
      const [low, high] = ranges[hour]!;
      const { use, sun, battery, grid, paid } = tally(slots, [id]);
      const over = tenth(use - high);
      rows.push({
        day,
        hour,
        use,
        sun,
        battery,
        grid,
        paid,
        low,
        high,
        // Clearly over: by a quarter, and by enough to matter.
        isAbove: isWhole && over * 4 > high && over > 0.8,
        isWhole,
      });
    }
  return rows;
}

export interface Stretch {
  day: number;
  from: number;
  to: number;
  over: number;
}

/** Hours above usual that run on from each other, the furthest over first. */
export function stretchesOf(rows: HourRow[]): Stretch[] {
  const stretches: Stretch[] = [];
  for (const row of rows) {
    if (!row.isAbove) continue;
    const last = stretches.at(-1);
    const over = row.use - row.high;
    if (last && last.day === row.day && last.to === row.hour) {
      last.to += 1;
      last.over += over;
    } else
      stretches.push({ day: row.day, from: row.hour, to: row.hour + 1, over });
  }
  return stretches.sort((a, b) => b.over - a.over);
}

/** The last measured day before `day` on which any of the circuits drew power. */
export function lastDayWithPower(day: number, ids: readonly CircuitId[]) {
  for (let before = day - 1; before >= -PAST_DAYS; before -= 1)
    if (tally(measured(before), ids).use > 0) return before;
  return null;
}
