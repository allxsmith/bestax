/** What the days used, and the sums the Energy page is made of. */
import { addDays, isSameDay, midnightOf, minutesOf } from '../stat/time';
import type { DayUse } from '../stat/types';

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

export const usedOn = ({ heat, cool }: DayUse) => sum(heat) + sum(cool);
export const sumOf = <T>(list: readonly T[], of: (one: T) => number) =>
  sum(list.map(of));
export const meanOf = <T>(list: readonly T[], of: (one: T) => number) =>
  list.length ? sumOf(list, of) / list.length : 0;

/** A day only as far as an hour, such as 19.67. */
const cutAt = (day: DayUse, hour: number): DayUse => {
  const upTo = (list: readonly number[]) =>
    list.map((kwh, at) => kwh * Math.min(1, Math.max(0, hour - at)));
  return { ...day, heat: upTo(day.heat), cool: upTo(day.cool) };
};

export interface Month {
  first: Date;
  /** Its days so far. */
  days: readonly DayUse[];
  /** As much of the month before, to the same hour of the same day of it. */
  before: readonly DayUse[];
  /** All of the month before. */
  whole: readonly DayUse[];
  /** Whether it's still going. */
  isNow: boolean;
  /** How much of its last day has gone by, from 0 to 1. */
  part: number;
  /** And how much of the last day in `before` counts: all of it, once that month has run out. */
  partBefore: number;
}

const inMonth = (days: readonly DayUse[], first: Date) => {
  const next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
  return days.filter(({ date }) => date >= first && date < next);
};

export function monthOf(all: readonly DayUse[], first: Date, now: Date): Month {
  const days = inMonth(all, first);
  const whole = inMonth(
    all,
    new Date(first.getFullYear(), first.getMonth() - 1, 1)
  );
  const isNow =
    now.getFullYear() === first.getFullYear() &&
    now.getMonth() === first.getMonth();
  const hour = minutesOf(now) / 60;
  return {
    first,
    days,
    whole,
    before: isNow
      ? whole
          .slice(0, days.length)
          .map((day, at) => (at === days.length - 1 ? cutAt(day, hour) : day))
      : whole,
    isNow,
    part: isNow ? hour / 24 : 1,
    partBefore: isNow && days.length <= whole.length ? hour / 24 : 1,
  };
}

/** A month's cost beside the one before, in the whole dollars it's printed in, so the figures add up. */
export function billOf({ days, before }: Month, price: number) {
  const cost = Math.round(sumOf(days, usedOn) * price);
  const was = Math.round(sumOf(before, usedOn) * price);
  return { cost, was, more: cost - was };
}

/** The months it has readings for, newest first. */
export function monthsSince(since: Date, now: Date): Date[] {
  const months: Date[] = [];
  for (
    let first = new Date(now.getFullYear(), now.getMonth(), 1);
    first >= new Date(since.getFullYear(), since.getMonth(), 1);
    first = new Date(first.getFullYear(), first.getMonth() - 1, 1)
  )
    months.push(first);
  return months;
}

/** What this house takes: so many kWh for each degree it's kept over the outdoors, and a little besides. */
export interface Rule {
  perDegree: number;
  base: number;
}

const over = ({ target, outside }: DayUse) => target - outside;

function line(days: readonly DayUse[]): Rule {
  const midX = meanOf(days, over);
  const midY = meanOf(days, usedOn);
  const spread = sumOf(days, day => (over(day) - midX) ** 2);
  const perDegree = spread
    ? sumOf(days, day => (over(day) - midX) * (usedOn(day) - midY)) / spread
    : 0;
  return { perDegree, base: midY - perDegree * midX };
}

export const asked = ({ perDegree, base }: Rule, target: number, out: number) =>
  Math.max(0, perDegree * (target - out) + base);

/** How far over its rule a day went. */
export const overRule = (rule: Rule, day: DayUse) =>
  usedOn(day) - asked(rule, day.target, day.outside);

/** kWh over the rule that make a day worth asking about. */
const ODD = 5;
export const isOdd = (rule: Rule, day: DayUse) => overRule(rule, day) > ODD;

/** The rule the days themselves give, by a straight line through them, less any odd ones. */
export function ruleOf(days: readonly DayUse[]): Rule {
  const heated = days.filter(day => sum(day.heat) > 0);
  const first = line(heated);
  return line(heated.filter(day => !isOdd(first, day)));
}

/** Whole days alone: one that isn't over would read as a cheap one. */
export const wholeDays = (days: readonly DayUse[], now: Date) =>
  days.filter(({ date }) => !isSameDay(date, now));

/** Each of the last twelve months, oldest first. */
export const byMonth = (all: readonly DayUse[], now: Date) =>
  Array.from({ length: 12 }, (_, at) => {
    const first = new Date(now.getFullYear(), now.getMonth() - 11 + at, 1);
    const days = inMonth(all, first);
    return {
      first,
      heat: sumOf(days, day => sum(day.heat)),
      cool: sumOf(days, day => sum(day.cool)),
    };
  });

export const yearBefore = (now: Date) =>
  new Date(now.getFullYear(), now.getMonth() - 12, 1);

export const lastDays = (days: readonly DayUse[], now: Date, many: number) =>
  days.filter(({ date }) => date > addDays(midnightOf(now), -many));
