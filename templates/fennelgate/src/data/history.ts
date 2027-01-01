import { CLINICIANS, LUNCH, SLOT, type Clinician } from './clinicians.ts';
import { random, spread } from './format.ts';

/** How long before the day a visit was booked. */
export const AHEAD = [
  'Same day',
  'Within a week',
  '1 to 2 weeks',
  '2 to 4 weeks',
  'Over 4 weeks',
] as const;
export type Ahead = (typeof AHEAD)[number];

/** A visit nobody came for, on a day before this one. */
export interface PastNoShow {
  id: string;
  /** The day, as a time in UTC, and as it's written: `Mar 8`. */
  day: number;
  date: string;
  booked: number;
  clinician: Clinician;
  ahead: Ahead;
}

const TODAY = Date.UTC(2027, 2, 9);
const A_DAY = 24 * 60 * 60 * 1000;
const HOLIDAYS = [Date.UTC(2026, 11, 25), Date.UTC(2027, 0, 1)];

const short = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** Four weeks: what was booked, and how much of it nobody came for, by AHEAD. */
interface Weeks {
  booked: readonly number[];
  missed: readonly number[];
}

/** The last four weeks, the four before them, and the four before those. */
const BLOCKS: readonly Weeks[] = [
  { booked: [402, 468, 391, 297, 148], missed: [11, 27, 32, 34, 25] },
  { booked: [409, 461, 395, 305, 153], missed: [12, 29, 31, 35, 25] },
  { booked: [393, 462, 394, 309, 154], missed: [12, 26, 32, 34, 24] },
];

/** The days the clinic was open in four weeks, `back` blocks ago. */
const openDays = (back: number) =>
  Array.from(
    { length: 28 },
    (_, index) => TODAY - (back * 28 + index + 1) * A_DAY
  ).filter(
    day =>
      ![0, 6].includes(new Date(day).getUTCDay()) && !HOLIDAYS.includes(day)
  );

function pastNoShows(): PastNoShow[] {
  const next = random(311);
  const pick = <Item>(items: readonly Item[]) =>
    items[Math.floor(next() * items.length)];
  const all = new Map<string, PastNoShow>();
  BLOCKS.forEach(({ missed }, back) => {
    const days = openDays(back);
    missed.forEach((count, index) => {
      for (let made = 0; made < count;) {
        const day = pick(days);
        const clinician = pick(CLINICIANS);
        const slots = (clinician.to - clinician.from) / SLOT;
        const booked = clinician.from + Math.floor(next() * slots) * SLOT;
        const id = `${day} ${clinician.id} ${booked}`;
        if ((booked >= LUNCH[0] && booked < LUNCH[1]) || all.has(id)) continue;
        const date = short.format(day);
        all.set(id, { id, day, date, booked, clinician, ahead: AHEAD[index] });
        made += 1;
      }
    });
  });
  return [...all.values()].sort(
    (one, two) => two.day - one.day || one.booked - two.booked
  );
}

const PAST_NO_SHOWS = pastNoShows();

/** How far back a page looks. */
export const PERIODS = [
  { id: '4w', label: '4 weeks', blocks: 1 },
  { id: '8w', label: '8 weeks', blocks: 2 },
  { id: '12w', label: '12 weeks', blocks: 3 },
] as const;
export type Period = (typeof PERIODS)[number]['id'];

const blocksIn = (period: Period) =>
  PERIODS.find(({ id }) => id === period)?.blocks ?? 0;

export const noShowsIn = (period: Period) =>
  PAST_NO_SHOWS.filter(
    ({ day }) => day >= TODAY - blocksIn(period) * 28 * A_DAY
  );

/** For each stretch of time ahead, how many were booked and nobody came for. */
export const byAhead = (period: Period) => {
  const missed = noShowsIn(period);
  return AHEAD.map((ahead, index) => ({
    ahead,
    booked: BLOCKS.slice(0, blocksIn(period)).reduce(
      (total, block) => total + block.booked[index],
      0
    ),
    missed: missed.filter(one => one.ahead === ahead).length,
  }));
};

/** How many of a clinician's finished visits took how long. */
export interface Lengths {
  bins: readonly { from: number; name: string; visits: number }[];
  total: number;
  /** Visits that took as long as they are booked for, or longer. */
  over: number;
  /** The middle one, in minutes. */
  middle: number;
}

const BINS = [5, 10, 15, 20, 25, 30, 35];
const LAST_BIN = BINS[BINS.length - 1];

export function lengthsOf(clinician: Clinician): Lengths {
  const next = random(905 + CLINICIANS.indexOf(clinician));
  const minutes = Array.from({ length: clinician.counted }, () =>
    Math.max(
      8,
      clinician.visit + 1 + spread(next) * 4.4 + (next() < 0.12 ? 7 : 0)
    )
  ).sort((one, two) => one - two);
  return {
    bins: BINS.map(from => ({
      from,
      name: from === LAST_BIN ? `${from}+` : String(from),
      visits: minutes.filter(
        one => one >= from && (from === LAST_BIN || one < from + 5)
      ).length,
    })),
    total: minutes.length,
    over: minutes.filter(one => one >= SLOT).length,
    middle: Math.round(minutes[Math.floor(minutes.length / 2)]),
  };
}
