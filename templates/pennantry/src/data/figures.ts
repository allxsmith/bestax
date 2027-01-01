import { LEDGER, type Entry } from './ledger';
import {
  CAMPAIGNS,
  DAYS,
  DAYS_LEFT,
  LEFT,
  PER_BOOKING,
  WEEKS,
  dateOf,
  weekOf,
  type Campaign,
} from './season';

export interface Total {
  spend: number;
  booked: number;
  visits: number;
  looked: number;
  /** What the bookings brought in. */
  brought: number;
  /** What's left of that after the spend: made above zero, lost below it. */
  net: number;
}

export function totalOf(entries: Entry[]): Total {
  const total = { spend: 0, booked: 0, visits: 0, looked: 0 };
  for (const entry of entries) {
    total.spend += entry.spend;
    total.booked += entry.booked;
    total.visits += entry.visits;
    total.looked += entry.looked;
  }
  const brought = total.booked * PER_BOOKING;
  return { ...total, brought, net: brought - total.spend };
}

/** The whole season, a week at a time, or its last four weeks by the day. */
export type Range = 'season' | 'month';

export const MONTH_FROM = DAYS - 28;

export const inRange = (range: Range) => (entry: Entry) =>
  range === 'season' || entry.day >= MONTH_FROM;

export const entriesOf = (id: string) =>
  LEDGER.filter(entry => entry.campaign === id);

/** The last week a campaign ran. */
export const lastWeekOf = (id: string) =>
  Math.max(...entriesOf(id).map(entry => entry.week));

export const isRunning = (id: string) => lastWeekOf(id) === WEEKS - 1;

export interface Point extends Omit<Total, 'net'> {
  /** The name it goes by in a chart: `Oct 12 to Oct 18`, or `Oct 12`. */
  when: string;
  week: number;
  /** Null outside the campaign's run, where its line breaks. */
  net: number | null;
}

/** A point for each week or day of the range. */
export function pointsOf(entries: Entry[], range: Range): Point[] {
  const weeks = entries.map(entry => entry.week);
  const [first, last] = [Math.min(...weeks), Math.max(...weeks)];
  const isWeekly = range === 'season';
  return Array.from({ length: isWeekly ? WEEKS : 28 }, (_, index) => {
    const at = isWeekly ? index : MONTH_FROM + index;
    const week = isWeekly ? at : Math.floor(at / 7);
    const total = totalOf(
      entries.filter(entry => (isWeekly ? entry.week : entry.day) === at)
    );
    return {
      ...total,
      when: isWeekly ? weekOf(at) : dateOf(at),
      week,
      net: week < first || week > last ? null : total.net,
    };
  });
}

/** What a dollar brought back over some weeks. */
const returnOf = (points: Point[]) => {
  const sum = (key: 'brought' | 'spend') =>
    points.reduce((total, point) => total + point[key], 0);
  return sum('brought') / sum('spend');
};

/** How a campaign's last four weeks compare with its first four. */
export function trendOf(entries: Entry[]) {
  const ran = pointsOf(entries, 'season').filter(point => point.spend > 0);
  const last = ran.at(-1)!.week;
  const recent = ran.filter(point => point.week > last - 4);
  const before = ran.filter(point => point.week <= last - 4);
  const now = returnOf(recent);
  const first = before.length ? returnOf(before.slice(0, 4)) : null;
  const words =
    now < 1 && (first ?? 0) < 1
      ? 'It has cost more than it brought in all season.'
      : first !== null && now < first * 0.85
        ? 'It’s wearing out.'
        : first !== null && now > first * 1.25
          ? 'It’s getting better.'
          : 'It’s holding steady.';
  return { recent, before, first, now, words };
}

/** What's planned for each running campaign, in dollars, October 19 to 31. */
export type Plan = Record<string, number>;

export const RUNNING = CAMPAIGNS.filter(campaign => isRunning(campaign.id));

/** The plan the season started with. */
export const PLAN_BEFORE: Plan = Object.fromEntries(
  RUNNING.map(({ id, planned = 0 }) => [id, planned])
);

const WEEKS_LEFT = DAYS_LEFT / 7;

/** The bookings a sum should bring by October 31, from how the campaign answers to money. */
export const bringsBy = ({ most, half, pullNext }: Campaign, sum: number) =>
  most * pullNext * WEEKS_LEFT * (sum / (sum + half * WEEKS_LEFT));

/** What the next $100 should bring back, on top of a sum. */
export const nextHundred = (campaign: Campaign, sum: number) =>
  (bringsBy(campaign, sum + 100) - bringsBy(campaign, sum)) * PER_BOOKING;

export const placedIn = (plan: Plan) =>
  Object.values(plan).reduce((total, sum) => total + sum, 0);

/** A plan's bookings: each campaign's, rounded as its row shows it, added up. */
export const bookingsOf = (plan: Plan) =>
  RUNNING.reduce(
    (total, campaign) =>
      total + Math.round(bringsBy(campaign, plan[campaign.id]!)),
    0
  );

/** The better split: each $100 in turn goes where it should bring back the most. */
export const PLAN_BETTER: Plan = (() => {
  const plan: Plan = Object.fromEntries(
    RUNNING.map(campaign => [campaign.id, 0])
  );
  for (let placed = 0; placed < LEFT; placed += 100) {
    const next = RUNNING.reduce((best, campaign) =>
      nextHundred(campaign, plan[campaign.id]!) >
      nextHundred(best, plan[best.id]!)
        ? campaign
        : best
    );
    plan[next.id]! += 100;
  }
  return plan;
})();

export const isSamePlan = (one: Plan, other: Plan) =>
  RUNNING.every(({ id }) => one[id] === other[id]);

/** A plan in the address: its dollars, in the campaigns' order. */
export const planToAddress = (plan: Plan) =>
  RUNNING.map(({ id }) => plan[id]!).join('-');

export function planFromAddress(text: string | null): Plan | null {
  if (!text || !/^\d{1,5}(-\d{1,5})*$/.test(text)) return null;
  const sums = text.split('-').map(Number);
  if (sums.length !== RUNNING.length) return null;
  const plan = Object.fromEntries(
    RUNNING.map(({ id }, index) => [id, sums[index]!])
  );
  return placedIn(plan) <= LEFT ? plan : null;
}
