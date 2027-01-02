/**
 * Works the dates out. A team does one fix at a time, soonest due first, at
 * its weekly hours over five days. Every sentence, card and patch on the pages
 * reads what this returns.
 */
import {
  NOW,
  SEVERITIES,
  addDays,
  date,
  service,
  sum,
  type TeamId,
} from '../blocks/skelderby-world';
import type { Fix, Promises, TeamHours } from './tracker';

const WEEK = 5;
export const FEWEST = 1;
export const MOST = 30;
/** The most days a promise can be. */
export const LONGEST = 365;
/** The most one team is asked to lend, and what it always keeps. */
const MOST_LENT = 8;
const KEEPS = 2;

const DAY = 24 * 60 * 60 * 1000;
const TODAY = new Date(
  Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate())
);

export type Hours = Record<TeamId, number>;
export type Order = 'due' | 'severity';

/** What a plan is worked out from. */
export interface Desk {
  teams: TeamHours[];
  /** The fixes still to do. */
  fixes: Fix[];
  promises: Promises;
}

export interface Job {
  fix: Fix;
  team: TeamId;
  /** Working days from this morning to where it starts and where it ends. */
  start: number;
  end: number;
  /** The day it's started. */
  startOn: Date;
  /** Working days to the end of the day it's due. */
  due: number;
  dueOn: Date;
  /** The day it's finished. */
  doneOn: Date;
  /** Working days it runs past its due date, or 0. */
  late: number;
}

/**
 * Working days from this morning to the end of a date. Today is a Monday, which
 * the count leans on, and a weekend counts as the Friday before it.
 */
export function workdays(day: Date) {
  const days = Math.round((day.getTime() - TODAY.getTime()) / DAY) + 1;
  const weeks = Math.floor(days / 7);
  return weeks * WEEK + Math.min(WEEK, days - weeks * 7);
}

/** The date of a working day, 0 being today. */
export const dayOf = (count: number) =>
  addDays(TODAY, Math.floor(count / WEEK) * 7 + (count % WEEK));

export const teamOf = (fix: Fix): TeamId => service(fix.service).team;

export const dueOn = (fix: Fix, promises: Promises) =>
  addDays(date(fix.found), promises[fix.severity]);

export const hoursOf = (teams: TeamHours[]) =>
  Object.fromEntries(teams.map(team => [team.id, team.hours])) as Hours;

export const usualOf = (teams: TeamHours[]) =>
  Object.fromEntries(teams.map(team => [team.id, team.usual])) as Hours;

/** Every fix with its dates. `slack` is how long fixes take against the guess. */
export function plan(
  { teams, fixes, promises }: Desk,
  hours: Hours,
  { slack = 1, order = 'due' as Order } = {}
): Job[] {
  return teams.flatMap(team => {
    const perDay = hours[team.id] / WEEK;
    let at = 0;
    return fixes
      .filter(fix => teamOf(fix) === team.id)
      .map(fix => ({ fix, dueOn: dueOn(fix, promises) }))
      .sort(
        (a, b) =>
          (order === 'severity'
            ? SEVERITIES.indexOf(a.fix.severity) -
              SEVERITIES.indexOf(b.fix.severity)
            : 0) ||
          a.dueOn.getTime() - b.dueOn.getTime() ||
          a.fix.hours - b.fix.hours
      )
      .map(({ fix, dueOn: on }) => {
        const start = at;
        at += (fix.hours * slack) / perDay;
        const due = workdays(on);
        // The working days it starts and ends in. Sums of fractions land a hair
        // to either side of one.
        const first = Math.floor(start + 1e-9);
        const last = Math.max(0, Math.ceil(at - 1e-9) - 1);
        return {
          fix,
          team: team.id,
          start,
          end: at,
          startOn: dayOf(first),
          due,
          dueOn: on,
          doneOn: dayOf(last),
          late: Math.max(0, last + 1 - due),
        };
      });
  });
}

/** The ones that run late, soonest due first. */
export const lateOf = (jobs: Job[]) =>
  jobs
    .filter(job => job.late > 0)
    .sort((a, b) => a.dueOn.getTime() - b.dueOn.getTime());

const daysLate = (jobs: Job[]) => sum(jobs.map(job => job.late));

export interface Loan {
  from: TeamId;
  to: TeamId;
  hours: number;
  /** How many fixes run late with it, and by how many days together. */
  late: number;
  days: number;
}

export const lend = (
  hours: Hours,
  loan: Pick<Loan, 'from' | 'to' | 'hours'>
) => ({
  ...hours,
  [loan.from]: hours[loan.from] - loan.hours,
  [loan.to]: hours[loan.to] + loan.hours,
});

const better = (a: Loan, b: Loan) =>
  a.late - b.late || a.days - b.days || a.hours - b.hours;

/**
 * Every loan from one team to another that helps, best first: the fewest late,
 * then the fewest days late, then the fewest hours.
 */
function loans(desk: Desk, hours: Hours): Loan[] {
  const now = plan(desk, hours);
  const [late, days] = [lateOf(now).length, daysLate(now)];
  if (late === 0) return [];
  const found: Loan[] = [];
  for (const { id: from } of desk.teams)
    for (const { id: to } of desk.teams) {
      if (from === to) continue;
      const most = Math.min(MOST_LENT, hours[from] - KEEPS, MOST - hours[to]);
      for (let lent = 1; lent <= most; lent += 1) {
        const jobs = plan(desk, lend(hours, { from, to, hours: lent }));
        const loan = {
          from,
          to,
          hours: lent,
          late: lateOf(jobs).length,
          days: daysLate(jobs),
        };
        if (loan.late < late || (loan.late === late && loan.days < days))
          found.push(loan);
      }
    }
  return found.sort(better);
}

/** The best loan each pair of teams could make, best first, and at most `most`. */
export function offers(desk: Desk, hours: Hours, most = 4): Loan[] {
  const pairs = new Map<string, Loan>();
  for (const loan of loans(desk, hours)) {
    const pair = `${loan.from} ${loan.to}`;
    if (!pairs.has(pair)) pairs.set(pair, loan);
  }
  return [...pairs.values()].slice(0, most);
}

/** One fix's dates, were its team to have some hours more. */
export const withMore = (desk: Desk, hours: Hours, job: Job, more: number) =>
  plan(desk, { ...hours, [job.team]: hours[job.team] + more }).find(
    one => one.fix.id === job.fix.id
  )!;

/**
 * Where a team is shortest: the due date by which it has the fewest hours
 * against what's due, and how many hours short that is.
 */
export function shortest(jobs: Job[], hours: number) {
  let needed = 0;
  const gaps = jobs.map(job => {
    needed += job.fix.hours;
    return { job, short: needed - (hours / WEEK) * Math.max(0, job.due) };
  });
  return gaps.sort((a, b) => b.short - a.short)[0];
}
