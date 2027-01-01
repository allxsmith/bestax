import { address, REASONS, type Reason } from './day.ts';
import { random } from './format.ts';
import { VANS, type Van } from './vans.ts';

/** A stop that failed on an earlier day. */
export interface Failure {
  id: string;
  /** The day, as a time in UTC, and as it's written: `Jan 13`. */
  day: number;
  date: string;
  van: Van;
  no: number;
  address: string;
  reason: Reason;
}

/** A working day before today. */
export interface PastDay {
  day: number;
  date: string;
  stops: number;
  /** Stops reached in their promised hour. */
  onTime: number;
  failures: readonly Failure[];
}

const CHRISTMAS = Date.UTC(2026, 11, 25);
const HOLIDAYS = [CHRISTMAS, Date.UTC(2027, 0, 1)];
/** Snow closed the hill roads, and the day after was slow too. */
export const SNOW = Date.UTC(2027, 0, 5);
const AFTER_SNOW = Date.UTC(2027, 0, 6);

const LAST_DAY = Date.UTC(2027, 0, 13);
const A_DAY = 24 * 60 * 60 * 1000;

const short = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

function pastDays(): PastDay[] {
  const next = random(4411);
  const where = random(907);
  const days: PastDay[] = [];
  for (let back = 27; back >= 0; back -= 1) {
    const day = LAST_DAY - back * A_DAY;
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0 || HOLIDAYS.includes(day)) continue;
    const date = short.format(day);
    const isBusy = day < CHRISTMAS;
    const usual = isBusy ? 452 : weekday === 6 ? 236 : 372;
    const stops = Math.round(usual * (0.95 + next() * 0.1));
    const snow = day === SNOW ? 0.092 : day === AFTER_SNOW ? 0.051 : 0;
    const late = 0.028 + next() * 0.024 + (isBusy ? 0.03 : 0) + snow;
    const some = (share: number) =>
      Math.round(stops * share * (0.6 + next() * 0.8));
    const failed: [Reason, number][] = [
      ['Nobody in', some(0.016)],
      ['Address wrong', some(0.0052)],
      ['Ran out of time', some(snow ? 0.02 : isBusy ? 0.006 : 0.0018)],
      ['Refused', some(0.0029)],
      ['Damaged', some(0.0016)],
    ];
    const taken = new Set<string>();
    const failures = failed.flatMap(([reason, count]) =>
      Array.from({ length: count }, (): Failure => {
        for (;;) {
          const van = VANS[Math.floor(where() * VANS.length)];
          // A van that ran out of time left its last stops.
          const from = reason === 'Ran out of time' ? van.size - 5 : 0;
          const no = from + 1 + Math.floor(where() * (van.size - from));
          const id = `${date} ${van.id} ${no}`;
          if (taken.has(id)) continue;
          taken.add(id);
          return { id, day, date, van, no, address: address(where), reason };
        }
      })
    );
    failures.sort(
      (one, two) => one.van.id.localeCompare(two.van.id) || one.no - two.no
    );
    days.push({
      day,
      date,
      stops,
      onTime: Math.round(stops * (1 - late)),
      failures,
    });
  }
  return days;
}

/** The working days up to yesterday, Monday to Saturday, the oldest first. */
export const PAST_DAYS: readonly PastDay[] = pastDays();

/** How far back a page looks, in working days. */
export const PERIODS = [
  { id: '1w', label: '1 week', days: 6 },
  { id: '2w', label: '2 weeks', days: 12 },
  { id: '4w', label: '4 weeks', days: PAST_DAYS.length },
] as const;
export type Period = (typeof PERIODS)[number]['id'];

export const daysIn = (period: Period) =>
  PAST_DAYS.slice(-(PERIODS.find(({ id }) => id === period)?.days ?? 0));

/** How many stops failed for each reason, the most first. */
export const failuresByReason = (days: readonly PastDay[]) => {
  const failures = days.flatMap(day => day.failures);
  return REASONS.map(reason => ({
    reason,
    stops: failures.filter(one => one.reason === reason).length,
  })).sort((one, two) => two.stops - one.stops);
};
