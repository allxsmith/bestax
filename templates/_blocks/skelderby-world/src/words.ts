/** Lookups, dates and words for the lists in `world.ts`. */
import {
  FINDINGS,
  PROMISE,
  SERVICES,
  TEAMS,
  type Finding,
  type Service,
  type ServiceId,
  type Team,
  type TeamId,
} from './world';

export const team = (id: TeamId): Team => TEAMS.find(one => one.id === id)!;

export const service = (id: ServiceId): Service =>
  SERVICES.find(one => one.id === id)!;

/** The finding with this id, which has to be one of the list's. */
export const finding = (id: string): Finding =>
  FINDINGS.find(one => one.id === id)!;

/** The team that mends a finding: its service's. */
export const teamOf = (one: Finding): TeamId => service(one.service).team;

const DAY = 24 * 60 * 60 * 1000;

/** A day written as `2027-04-06`. Every date here is UTC, for one answer anywhere. */
export const date = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const addDays = (day: Date, days: number) =>
  new Date(day.getTime() + days * DAY);

/** When a finding should be fixed by, as the company promises. */
export const due = (one: Finding) =>
  addDays(date(one.found), PROMISE[one.severity]);

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(
  ' '
);

/** A date as `Apr 12`. */
export const md = (day: Date) =>
  `${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}`;

/** A date's weekday, as `Monday`. */
export const wd = (day: Date) => DAYS[day.getUTCDay()]!;

export const sum = (list: number[]) => list.reduce((all, one) => all + one, 0);

const NUMBERS =
  'No One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve'.split(
    ' '
  );

/** A count in words as a sentence starts with it, and in figures above twelve. */
export const words = (count: number) => NUMBERS[count] ?? String(count);

/** The same inside a sentence. */
export const low = (count: number) => words(count).toLowerCase();

/** The word that goes with a count: `s(1, 'fix', 'fixes')` is `fix`. */
export const s = (count: number, one: string, many = `${one}s`) =>
  count === 1 ? one : many;

/**
 * A stream of numbers from 0 to 1, the same one for the same seed. It's
 * Mulberry32, by Tommy Ettinger (2017), dedicated to the public domain under
 * CC0 1.0: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
export function rng(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
