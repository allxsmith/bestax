// When everyone is busy, and the times that suit them all. Hours are minutes
// past midnight on Corrow's clock, where a call is planned from.
import type { Planned } from './agenda';
import { momentOf } from './zones';

/** When both workshops are in: noon to five in Corrow, nine to two in Saltern Bay. */
export const BOTH_IN = { from: 12 * 60, to: 17 * 60 };

export interface Busy {
  from: number;
  to: number;
  /** What it is, for the visitor's own. Everyone else's is only busy. */
  what?: string;
  /** Whether a call can go over it, if they'd like. */
  isSoft?: boolean;
}

/** Sunday to Saturday, as `Date` counts them. */
type Week = Partial<Record<number, [from: number, to: number][]>>;

const h = (hour: number, minute = 0) => hour * 60 + minute;

/** What fills a week at Marrowby, beside the calls on the agenda. */
const WEEKS: Record<string, Week> = {
  greer: {
    1: [[h(12), h(13)]],
    2: [
      [h(12), h(13)],
      [h(15, 30), h(17)],
    ],
    3: [[h(14), h(16)]],
    4: [[h(12), h(14)]],
    5: [[h(12), h(13, 30)]],
  },
  perrin: {
    1: [[h(13), h(14)]],
    2: [
      [h(12, 30), h(13, 30)],
      [h(16), h(17)],
    ],
    3: [[h(12), h(12, 30)]],
    4: [[h(15), h(16)]],
    5: [[h(13), h(14, 30)]],
  },
  yusra: {
    1: [[h(15), h(16)]],
    2: [
      [h(12), h(12, 30)],
      [h(14, 30), h(15)],
    ],
    3: [[h(14), h(15)]],
    4: [[h(13), h(13, 30)]],
    5: [[h(15), h(16)]],
  },
  joss: {
    1: [[h(12), h(13)]],
    2: [
      [h(12), h(13)],
      [h(14), h(15)],
    ],
    3: [[h(15), h(17)]],
    4: [[h(14), h(15)]],
    5: [[h(12), h(14)]],
  },
  mabry: {
    1: [[h(14), h(15)]],
    2: [
      [h(12), h(13)],
      [h(15), h(16, 30)],
    ],
    3: [[h(12), h(13)]],
    4: [[h(15, 30), h(17)]],
    5: [[h(13, 30), h(15)]],
  },
  ludo: {
    1: [[h(16), h(17)]],
    2: [[h(14), h(15)]],
    3: [[h(13, 30), h(14, 30)]],
    4: [[h(12), h(13)]],
    5: [[h(14), h(15)]],
  },
  edda: {
    1: [[h(12), h(14)]],
    // On a train.
    2: [[h(12), h(15)]],
    3: [[h(15), h(16)]],
    4: [[h(13), h(14)]],
    5: [[h(12), h(13)]],
  },
};

/** Launch day, which nobody has an hour to spare on. */
export const LAUNCH_DAY = '2027-01-22';

const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
export const isWeekend = (day: string) => [0, 6].includes(weekday(day));

/** What fills someone's hours on a day, the earliest first. */
export function busyOn(
  day: string,
  who: string,
  me: string,
  plans: readonly Planned[]
): Busy[] {
  const isMe = who === me;
  const midnight = momentOf(day, 0);
  const planned = plans
    .filter(plan => plan.who.includes(who))
    .map(({ at, minutes, title }): Busy => {
      const from = (at - midnight) / 60_000;
      return { from, to: from + minutes, what: isMe ? title : undefined };
    })
    .filter(({ from }) => from >= 0 && from < 24 * 60);
  if (day === LAUNCH_DAY)
    return [
      { ...BOTH_IN, what: isMe ? 'Launch day' : undefined },
      ...planned,
    ].slice(0, 1);
  const week = (WEEKS[who]?.[weekday(day)] ?? []).map(([from, to]) => ({
    from,
    to,
  }));
  const desk: Busy[] =
    isMe && !isWeekend(day)
      ? [{ from: h(15), to: h(16), what: 'Desk time', isSoft: true }]
      : [];
  const all = [...week, ...desk, ...planned].sort((a, b) => a.from - b.from);
  if (isMe) return all;
  // Nobody sees what fills someone else's hours, so what runs on is one.
  return all.reduce<Busy[]>((hours, { from, to }) => {
    const last = hours.at(-1);
    if (last && from <= last.to) last.to = Math.max(last.to, to);
    else hours.push({ from, to });
    return hours;
  }, []);
}

/** How far apart the times looked at are, in minutes. */
const STEP = 30;
/** Lunch on each clock, in Corrow's minutes. */
const LUNCHES = [
  { from: h(12), to: h(13), place: 'Corrow' },
  { from: h(15), to: h(16), place: 'Saltern Bay' },
];

export interface Time {
  /** When it starts, in minutes past midnight in Corrow. */
  from: number;
  /** Whether it goes over something of the visitor's that can move. */
  needs?: string;
  /** Whose lunch it's in. */
  lunch?: string;
}

const meets = (a: { from: number; to: number }, from: number, to: number) =>
  a.from < to && from < a.to;

/**
 * Up to three times that suit everyone on a day, the best first, and after
 * `now`. None, where there isn't an hour for it or the workshops are shut.
 */
export function timesFor(
  day: string,
  minutes: number,
  hours: readonly Busy[][],
  now: number
): Time[] {
  if (isWeekend(day)) return [];
  const found: Time[] = [];
  for (let from = BOTH_IN.from; from + minutes <= BOTH_IN.to; from += STEP) {
    const to = from + minutes;
    if (momentOf(day, from) < now) continue;
    const over = hours.flat().filter(one => meets(one, from, to));
    if (over.some(({ isSoft }) => !isSoft)) continue;
    found.push({
      from,
      needs: over[0]?.what,
      lunch: LUNCHES.find(one => meets(one, from, to))?.place,
    });
  }
  const cost = ({ needs, lunch }: Time) => (needs ? 2 : 0) + (lunch ? 1 : 0);
  const picked: Time[] = [];
  for (const time of found.sort((a, b) => cost(a) - cost(b) || a.from - b.from))
    // Two times that overlap are one choice.
    if (
      picked.length < 3 &&
      picked.every(
        one => Math.abs(one.from - time.from) >= Math.max(60, minutes)
      )
    )
      picked.push(time);
  return picked;
}
