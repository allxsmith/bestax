// The figures, worked out from the objectives, the incidents and a moment.
// Every one asks the same question, what share of requests an incident or an
// ordinary day broke between two moments, so a check's bars, an objective's
// budget and its burn rate always agree. A real store answers the same
// questions, so each function here is a query to replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import { signal, type Moments } from '../blocks/dashboard-shell';
import {
  CHECKS,
  INCIDENTS,
  LOCATIONS,
  OBJECTIVES,
  type Check,
  type Incident,
  type Location,
  type Objective,
  type Team,
} from './checks.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** When checks.ts was true: its incidents are counted back from here. */
const OPENED = Date.now();

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
const round = (value: number, places = 0) =>
  Math.round(value * 10 ** places) / 10 ** places;

/** To two places, down, so a goal that's missed never reads as met. */
const roundDown = (value: number) => Math.floor(value * 100 + 1e-6) / 100;

/** What the page shows: every team's checks or one team's, over a window, from one location or all of them. */
export interface Shown {
  team: Team | null;
  location: Location | null;
  /** The days an objective is measured over. */
  days: number;
  checks: Check[];
  objectives: Objective[];
  incidents: Incident[];
}

export function shownOf(
  team: Team | null,
  location: Location | null,
  days: number
): Shown {
  const checks = CHECKS.filter(check => team === null || check.team === team);
  const mine = ({ check }: { check: string }) =>
    checks.some(({ id }) => id === check);
  return {
    team,
    location,
    days,
    checks,
    objectives: OBJECTIVES.filter(mine),
    incidents: INCIDENTS.filter(
      incident =>
        mine(incident) &&
        (location === null ||
          incident.felt === undefined ||
          incident.felt.includes(location))
    ),
  };
}

// ---------------------------------------------------------------- what broke

const beganAt = ({ hoursAgo }: Incident) => OPENED - hoursAgo * HOUR;
const endedAt = (incident: Incident) =>
  incident.minutes === null
    ? Infinity
    : beganAt(incident) + incident.minutes * MINUTE;

/** The share of the requests on show that an incident broke while it lasted, in percent. */
const brokenShare = ({ location }: Shown, { share, felt }: Incident) =>
  location === null && felt ? (share * felt.length) / LOCATIONS.length : share;

/** The minutes' worth of a check's requests that incidents broke between two moments. */
export const minutesBroken = (
  shown: Shown,
  check: string,
  from: number,
  to: number
) =>
  sum(
    shown.incidents
      .filter(incident => incident.check === check)
      .map(
        incident =>
          (Math.max(
            0,
            Math.min(to, endedAt(incident)) - Math.max(from, beganAt(incident))
          ) /
            MINUTE) *
          (brokenShare(shown, incident) / 100)
      )
  );

/** The share of its requests that broke an objective between two moments, in percent. */
function missedShare(shown: Shown, objective: Objective) {
  const usual = signal(objective.seed, {
    base: objective.usual,
    spread: objective.usual * 0.5,
  });
  return (from: number, to: number) =>
    usual((from + to) / 2) +
    (minutesBroken(shown, objective.check, from, to) / ((to - from) / MINUTE)) *
      100;
}

// ---------------------------------------------------------------- objectives

export interface Budget {
  objective: Objective;
  /** The share of requests that kept the promise over the window, in percent. */
  kept: number;
  /** The whole minutes of failures the goal allows over the window, and those spent. */
  allowed: number;
  spent: number;
  /** The minutes spent in incidents, and on the small failures of ordinary days. */
  inIncidents: number;
  outside: number;
  isOver: boolean;
  /** What's left in percent, or how far over it is. */
  percent: number;
}

export function budgetOf(
  shown: Shown,
  objective: Objective,
  at: number
): Budget {
  const minutes = shown.days * 24 * 60;
  const allowed = ((100 - objective.goal) / 100) * minutes;
  const broken = minutesBroken(
    shown,
    objective.check,
    at - shown.days * DAY,
    at
  );
  const spent = (objective.usual / 100) * minutes + broken;
  const isOver = spent > allowed;
  const apart = (Math.abs(allowed - spent) / allowed) * 100;
  return {
    objective,
    kept: roundDown(100 - (spent / minutes) * 100),
    allowed: Math.round(allowed),
    spent: Math.round(spent),
    inIncidents: Math.round(broken),
    outside: Math.round(spent) - Math.round(broken),
    isOver,
    // Over by less than one percent is still over, and says so.
    percent: isOver ? Math.ceil(apart) : Math.floor(apart),
  };
}

/** How many times faster than its goal allows an objective is spending, over the `hours` up to a moment. */
export function burnRate(shown: Shown, objective: Objective, hours: number) {
  const missed = missedShare(shown, objective);
  return (at: number) => missed(at - hours * HOUR, at) / (100 - objective.goal);
}

/** The objective on show that's burning fastest. */
export const fastest = (shown: Shown, at: number) =>
  shown.objectives.reduce<Objective | undefined>(
    (top, objective) =>
      top === undefined ||
      burnRate(shown, objective, 1)(at) > burnRate(shown, top, 1)(at)
        ? objective
        : top,
    undefined
  );

export function burnRows(
  shown: Shown,
  objective: Objective,
  { times, labels }: Moments
) {
  // The most it reached since the moment before, which a short incident would
  // otherwise fall between on a long range. A rate over some hours turns where
  // an incident begins or ends, or leaves those hours, so it peaks at one of
  // those times.
  const step = times.length > 1 ? times[1] - times[0] : 0;
  const edges = shown.incidents
    .filter(({ check }) => check === objective.check)
    .flatMap(incident => [beganAt(incident), endedAt(incident)])
    .filter(Number.isFinite);
  const most = (hours: number) => {
    const rate = burnRate(shown, objective, hours);
    const turns = edges.flatMap(edge => [edge, edge + hours * HOUR]);
    return (time: number) =>
      round(
        Math.max(
          rate(time),
          ...turns.filter(turn => turn > time - step && turn < time).map(rate)
        ),
        2
      );
  };
  const hour = most(1);
  const six = most(6);
  return times.map((time, k) => ({
    time: labels[k],
    hour: hour(time),
    six: six(time),
  }));
}

export const formatBurn = (value: number) => `${round(value, 1)}×`;

// ---------------------------------------------------------------- checks

/** The days a check's bars go back. */
export const DAYS = 90;

export interface CheckDay {
  /** The day's start, in milliseconds. */
  time: number;
  /** The minutes' worth of requests that failed. */
  broken: number;
  level: 'success' | 'warning' | 'danger';
}

export interface CheckRow {
  check: Check;
  days: CheckDay[];
  /** The share of requests that worked over those days, in percent. */
  up: number;
  /** Whether an incident is on now. */
  isBroken: boolean;
}

/** A day with this many broken minutes counts as a bad one. */
const BAD_DAY = 30;

/** The start of the first day the bars show. */
const firstDay = (at: number) => Math.floor(at / DAY) * DAY - (DAYS - 1) * DAY;

export function checkRows(shown: Shown, at: number): CheckRow[] {
  const first = firstDay(at);
  return shown.checks.map(check => {
    const days = Array.from({ length: DAYS }, (_, k): CheckDay => {
      const time = first + k * DAY;
      const broken = minutesBroken(
        shown,
        check.id,
        time,
        Math.min(at, time + DAY)
      );
      return {
        time,
        broken,
        level:
          broken >= BAD_DAY ? 'danger' : broken > 0 ? 'warning' : 'success',
      };
    });
    const minutes = (at - days[0].time) / MINUTE;
    return {
      check,
      days,
      up: 100 - (sum(days.map(day => day.broken)) / minutes) * 100,
      isBroken: shown.incidents.some(
        incident =>
          incident.check === check.id &&
          beganAt(incident) <= at &&
          endedAt(incident) > at
      ),
    };
  });
}

/** `99.92%`, rounded down so that only a check nothing broke reads `100%`. */
export const formatUp = (up: number) =>
  up === 100 ? '100%' : `${roundDown(up).toFixed(2)}%`;

const day = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
/** A day as `Sep 18`, or `today` for the one it is. */
export const formatDay = (time: number) =>
  time >= Math.floor(Date.now() / DAY) * DAY ? 'today' : day.format(time);

// ---------------------------------------------------------------- incidents

export interface IncidentRow {
  id: string;
  title: string;
  check: string;
  began: number;
  /** Minutes it lasted, or has so far. */
  minutes: number;
  isOn: boolean;
  /** The minutes' worth of requests it broke. */
  broken: number;
}

/** The incidents that had begun by a moment, in the days the checks' bars show. */
export function incidentRows(shown: Shown, at: number): IncidentRow[] {
  return shown.incidents
    .filter(
      incident => beganAt(incident) <= at && endedAt(incident) > firstDay(at)
    )
    .map(incident => {
      const began = beganAt(incident);
      const isOn = endedAt(incident) > at;
      const minutes = Math.round(
        (Math.min(at, endedAt(incident)) - began) / MINUTE
      );
      return {
        id: incident.id,
        title: incident.title,
        check:
          CHECKS.find(({ id }) => id === incident.check)?.name ??
          incident.check,
        began,
        minutes,
        isOn,
        broken: round((minutes * brokenShare(shown, incident)) / 100, 1),
      };
    });
}

// ---------------------------------------------------------------- alerts

/** The burn rate that pages someone, which spends a 30-day budget in five days. */
export const PAGE_AT = 6;

/** A rule for each objective on show: it pages when the budget goes too fast. */
export function alertRules(
  shown: Shown,
  at: number
): (AlertRule & { row: 'objectives' })[] {
  return shown.objectives.map(objective => ({
    id: objective.id,
    row: 'objectives',
    name: `${objective.name}: burning fast`,
    summary: `Over ${PAGE_AT}× for 5 minutes`,
    ...watch(burnRate(shown, objective, 1), {
      limit: PAGE_AT,
      hold: 5,
      at,
      format: formatBurn,
    }),
  }));
}
