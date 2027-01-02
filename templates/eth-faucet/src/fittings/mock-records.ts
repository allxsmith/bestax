import { now } from '../clock.ts';
import { mock } from './mock-state.ts';
import type { Activity, Claim } from './types.ts';

/** The demo's four weeks of claims, made up once from the figures below. */
export const DROP = 0.5;
export const ALLOWANCE = 100;
export const RESERVOIR = 4182.5;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const TODAY = Date.UTC(2027, 0, 12);
const LAST_ID = 18204;

/** Claims in each hour so far today, and on a day when the tank is emptied. */
const HOURS = [6, 4, 3, 3, 4, 6, 9, 12, 14, 16, 15, 13, 11, 8, 3];
const HOURS_EMPTIED = [9, 7, 5, 5, 6, 9, 14, 18, 21, 24, 23, 20, 18, 14, 7];

/** Claims on each day before today, from December 16. */
const BEFORE = [
  176, 188, 169, 101, 92, 158, 164, 139, 77, 41, 68, 84, 131, 149, 162, 118, 52,
  83, 95, 172, 188, 200, 196, 171, 104, 97, 183,
];
/** When January 6's two hundredth claim came. */
const RAN_OUT = { index: 21, at: Date.UTC(2027, 0, 6, 21, 40) };

/** How a day's claims usually fall across its hours. */
const SHAPE = [
  5, 4, 3, 3, 4, 5, 8, 10, 12, 13, 12, 11, 10, 11, 12, 12, 11, 9, 8, 7, 6, 6, 5,
  5,
];

/** The latest claims: the minute each was asked for, and the seconds it took. */
const LATEST: [minute: string, seconds: number | null][] = [
  ['14:17', null],
  ['14:11', 22],
  ['14:04', 19],
  ['13:55', 31],
  ['13:47', 14],
  ['13:41', 27],
  ['13:32', 23],
  ['13:26', 52],
  ['13:18', 18],
  ['13:11', 21],
  ['13:02', 34],
  ['12:58', 9],
  ['12:51', 26],
  ['12:46', 17],
  ['12:40', 29],
];

const BUCKETS = [12, 24, 36, 48, Infinity];

const total = (all: readonly number[]) =>
  all.reduce((sum, one) => sum + one, 0);

/** The same numbers every time, from 0 up to 1. */
function stream(seed: number) {
  let x = seed * 7919 + 13;
  return () => {
    x = (x * 48271) % 2147483647;
    return (x % 65536) / 65536;
  };
}

/** An invented address: each starts 0x7e57, and no one holds a key to it. */
export function addressOf(index: number, length = 40) {
  const next = stream(index + 3);
  let digits = '7e57';
  while (digits.length < length)
    digits += '0123456789abcdef'[Math.floor(next() * 16)];
  return `0x${digits}`;
}

/** Seconds a claim took: most land in the second of the buckets. */
function secondsFrom(next: () => number) {
  const roll = next();
  if (roll < 0.07) return 8 + Math.floor(next() * 4);
  if (roll < 0.6) return 13 + Math.floor(next() * 12);
  if (roll < 0.88) return 25 + Math.floor(next() * 12);
  if (roll < 0.96) return 37 + Math.floor(next() * 12);
  return 49 + Math.floor(next() * 30);
}

function record(id: number, askedAt: number, seconds: number | null): Claim {
  const claim: Claim = {
    id: `T-${id}`,
    to: addressOf(LAST_ID - id),
    amount: DROP,
    askedAt: new Date(askedAt),
    sentAt: new Date(askedAt + 2000),
    reference: addressOf(id, 64),
    state: 'sending',
  };
  if (seconds === null) return claim;
  const inBlock = askedAt + Math.round(seconds * 0.4) * 1000;
  return {
    ...claim,
    state: 'settled',
    inBlockAt: new Date(inBlock),
    block: 9_418_207 - Math.round((TODAY + 14.34 * HOUR - inBlock) / 12_000),
    settledAt: new Date(askedAt + seconds * 1000),
  };
}

/** `count` moments in the hour from `start`, newest first. */
function momentsIn(
  start: number,
  count: number,
  next: () => number,
  span = HOUR
) {
  return Array.from({ length: count }, (_, i) => {
    const slot = span / count;
    return start + Math.floor((count - 1 - i + next() * 0.9) * slot);
  });
}

interface Books {
  claims: Claim[];
  hours: readonly number[];
}

function keep(isEmptied: boolean): Books {
  const hours = isEmptied ? HOURS_EMPTIED : HOURS;
  const next = stream(41);
  const moments: { at: number; seconds: number | null }[] = [];
  // Today, from the latest back. The first few are set, so the home page's
  // table reads the same as its drawing.
  const made = hours
    .map((count, hour) =>
      momentsIn(
        TODAY + hour * HOUR,
        count,
        next,
        hour === hours.length - 1 ? 17 * 60 * 1000 : HOUR
      )
    )
    .reverse()
    .flat();
  made.forEach((at, i) => {
    const set = isEmptied ? undefined : LATEST[i];
    if (!set) return void moments.push({ at, seconds: secondsFrom(next) });
    const [hour, minute] = set[0].split(':').map(Number);
    moments.push({
      at:
        TODAY +
        hour * HOUR +
        minute * 60 * 1000 +
        Math.floor(next() * 50) * 1000,
      seconds: set[1],
    });
  });
  for (let day = 1; day <= BEFORE.length; day += 1) {
    const index = BEFORE.length - day;
    const start = TODAY - day * DAY;
    const last = index === RAN_OUT.index ? RAN_OUT.at - start : DAY;
    const shape = SHAPE.map((one, hour) => (hour * HOUR < last ? one : 0));
    let left = BEFORE[index];
    let weight = total(shape);
    const counts = shape.map(one => {
      const count = weight ? Math.round((left * one) / weight) : 0;
      left -= count;
      weight -= one;
      return count;
    });
    counts
      .map((count, hour) =>
        momentsIn(
          start + hour * HOUR,
          count,
          next,
          Math.max(0, Math.min(HOUR, last - hour * HOUR))
        )
      )
      .reverse()
      .flat()
      .forEach(at => moments.push({ at, seconds: secondsFrom(next) }));
  }
  return {
    hours,
    claims: moments.map(({ at, seconds }, i) =>
      record(LAST_ID - i, at, seconds)
    ),
  };
}

const kept = new Map<boolean, Books>();

const isEmptied = () => mock.behavior.payout === 'day-empty';

function books() {
  const key = isEmptied();
  const found = kept.get(key) ?? keep(key);
  kept.set(key, found);
  return found;
}

/** Every claim, the visitor's own first, newest first. */
export function allClaims(): Claim[] {
  const { claims } = books();
  return mock.claim ? [mock.claim, ...claims] : claims;
}

export const claimsToday = () => total(books().hours) + (mock.claim ? 1 : 0);

export function activity(): Activity {
  const { hours } = books();
  const week = total(BEFORE.slice(-7)) / 7;
  const settled = allClaims()
    .slice(0, claimsToday())
    .flatMap(({ askedAt, settledAt }) =>
      settledAt ? [(settledAt.getTime() - askedAt.getTime()) / 1000] : []
    );
  const hourNow = now().getUTCHours();
  const given = (hour: number) =>
    ((hours[hour] ?? 0) + (mock.claim && hour === hourNow ? 1 : 0)) * DROP;
  return {
    claimsToday: claimsToday(),
    hours: SHAPE.map((share, hour) => ({
      hour,
      given: given(hour),
      usual: (week * DROP * share) / total(SHAPE),
    })),
    days: [
      ...BEFORE.map((claims, i) => ({
        day: new Date(TODAY - (BEFORE.length - i) * DAY),
        claims,
        given: claims * DROP,
        ranOutAt: i === RAN_OUT.index ? new Date(RAN_OUT.at) : undefined,
      })),
      {
        day: new Date(TODAY),
        claims: claimsToday(),
        given: claimsToday() * DROP,
        ranOutAt: isEmptied() ? books().claims[0].askedAt : undefined,
      },
    ],
    took: BUCKETS.map((upToSeconds, i) => ({
      upToSeconds,
      claims: settled.filter(
        seconds => seconds <= upToSeconds && seconds > (BUCKETS[i - 1] ?? 0)
      ).length,
    })),
  };
}
