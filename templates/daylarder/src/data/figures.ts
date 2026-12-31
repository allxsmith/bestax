/**
 * What the pages show, added up from the meter. A circuit's power is rounded
 * to a tenth of a kWh by where it came from, and its money to a cent, and
 * every total is a sum of those, so a column adds up to the figure above it.
 */
import {
  NOW,
  PAST_DAYS,
  SELL_PRICE,
  priceAt,
  type CircuitId,
} from './building';
import { measured, slotAt, type HalfHour, type Sources } from './meter';

const tenth = (value: number) => Math.round(value * 10) / 10;
const cent = (value: number) => Math.round(value * 100) / 100;

/**
 * Rounds parts so they add up to their rounded total. Each is rounded down to
 * `1 / per`, and what's left over goes to the ones that lost the most.
 */
function roundParts(parts: number[], per: number) {
  const exact = parts.map(part => part * per);
  const rounded = exact.map(Math.floor);
  let left =
    Math.round(exact.reduce((total, part) => total + part, 0)) -
    rounded.reduce((total, part) => total + part, 0);
  const lost = (index: number) => exact[index]! - rounded[index]!;
  const order = exact.map((_, index) => index);
  order.sort((a, b) => lost(b) - lost(a));
  for (const index of order) {
    if (left <= 0) break;
    rounded[index]! += 1;
    left -= 1;
  }
  return rounded.map(part => part / per);
}

const add = <T>(rows: readonly T[], of: (row: T) => number) =>
  rows.reduce((total, row) => total + of(row), 0);

/** A circuit's part of a half hour, from each source in the building's own mix. */
function shareOf(slot: HalfHour, id: CircuitId): Sources {
  const share = slot.load[id] / slot.use;
  return {
    sun: slot.from.sun * share,
    battery: slot.from.battery * share,
    grid: slot.from.grid * share,
  };
}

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
      const parts = slots.map(slot => ({
        ...shareOf(slot, id),
        price: priceAt(slot.half),
      }));
      const [sun = 0, battery = 0, grid = 0] = roundParts(
        [
          add(parts, part => part.sun),
          add(parts, part => part.battery),
          add(parts, part => part.grid),
        ],
        10
      );
      const [sunSaved = 0, batterySaved = 0, paid = 0] = roundParts(
        [
          add(parts, part => part.sun * part.price),
          add(parts, part => part.battery * part.price),
          add(parts, part => part.grid * part.price),
        ],
        100
      );
      return {
        id,
        sun,
        battery,
        grid,
        use: sun + battery + grid,
        paid,
        sunSaved,
        batterySaved,
      };
    })
    .sort((a, b) => b.use - a.use);
  const total = (key: Exclude<keyof CircuitTally, 'id'>) =>
    add(circuits, circuit => circuit[key]);
  const [paid, sunSaved, batterySaved] = [
    total('paid'),
    total('sunSaved'),
    total('batterySaved'),
  ];
  return {
    circuits,
    use: total('use'),
    sun: total('sun'),
    battery: total('battery'),
    grid: total('grid'),
    paid,
    sunSaved,
    batterySaved,
    full: paid + sunSaved + batterySaved,
    stored: tenth(add(slots, slot => slot.stored)),
    sold: tenth(add(slots, slot => slot.sold)),
    earned: cent(add(slots, slot => slot.sold) * SELL_PRICE),
  };
}

/** What a circuit usually draws in a half hour: its mean on the same weekday in the weeks before. */
export function usualAt(day: number, half: number, id: CircuitId) {
  const days = [1, 2, 3, 4]
    .map(weeks => day - weeks * 7)
    .filter(before => before >= -PAST_DAYS);
  return days.length
    ? add(days, before => slotAt(before, half).load[id]) / days.length
    : null;
}

/** What circuits usually draw over some half hours, or null with no weeks before. */
export function usualOver(slots: HalfHour[], ids: readonly CircuitId[]) {
  let total = 0;
  for (const slot of slots)
    for (const id of ids) {
      const usual = usualAt(slot.day, slot.half, id);
      if (usual === null) return null;
      total += usual;
    }
  return tenth(total);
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
  slotAt(day, hour * 2).load[id] + slotAt(day, hour * 2 + 1).load[id];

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
}

/** Every whole hour a circuit has had since the first of its days. */
export function hoursOf(id: CircuitId): HourRow[] {
  const ranges = Array.from({ length: 24 }, (_, hour) => usualRange(hour, id));
  const rows: HourRow[] = [];
  for (let day = 1 - CIRCUIT_DAYS; day <= 0; day += 1)
    for (let hour = 0; hour < 24; hour += 1) {
      if (day === 0 && hour * 2 + 1 >= NOW) break;
      const [low, high] = ranges[hour]!;
      const drawn = drawnIn(day, hour, id);
      const { use, sun, battery, grid, paid } = tally(
        [slotAt(day, hour * 2), slotAt(day, hour * 2 + 1)],
        [id]
      );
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
        isAbove: drawn > high * 1.25 && drawn > high + 0.8,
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
