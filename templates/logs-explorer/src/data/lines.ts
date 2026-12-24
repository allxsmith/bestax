// The lines, written a minute at a time from patterns.ts. A minute always
// holds the same lines, so stepping back shows the same past, and every count
// on the page is a count of them. A real store answers the same question, so
// `linesBetween` is the query to replace.
import {
  watch,
  type AlertRule,
  type LogLevel,
} from '../blocks/dashboard-panels';
import { formatClock, type Moments } from '../blocks/dashboard-shell';
import { seeded } from '../blocks/live-data';
import {
  HOSTS,
  PARTS,
  PATTERNS,
  TROUBLE,
  type Environment,
  type Pattern,
} from './patterns.ts';

const MINUTE = 60_000;

/** How many days of lines there are to look through. */
export const KEPT_DAYS = 2;

/** When patterns.ts was true: the trouble is counted back from here. */
const OPENED = Date.now();
const TROUBLED = OPENED - TROUBLE.minutesAgo * MINUTE;

export interface Line {
  id: string;
  /** In milliseconds. */
  time: number;
  level: LogLevel;
  service: string;
  host: string;
  /** The request it belongs to. */
  trace: string;
  pattern: Pattern;
  message: string;
  /** What filled the parts of its pattern, by name. */
  parts: Record<string, string>;
}

const HEX = '0123456789abcdef';

function writeMinute(environment: Environment, minute: number): Line[] {
  const draw = seeded(Math.imul(minute, 2654435) + environment.seed);
  const start = minute * MINUTE;
  // Most is written in the afternoon, and least before dawn.
  const busy = 1 + 0.35 * Math.sin((minute / 1440 - 0.375) * 2 * Math.PI);
  // A few requests pass through the services in a minute, each writing
  // some of its lines.
  const traces = Array.from({ length: Math.ceil(5 * environment.share) }, () =>
    Array.from({ length: 12 }, () => HEX[Math.floor(draw() * HEX.length)]).join(
      ''
    )
  );
  return PATTERNS.flatMap((pattern, p) => {
    const slow =
      environment.isTroubled && start >= TROUBLED ? pattern.trouble : undefined;
    const rate = pattern.rate * environment.share * (slow ?? busy);
    // The rate's whole part, and one more as often as the rest of it says.
    const count = Math.floor(rate + draw());
    return Array.from({ length: count }, (_, k): Line => {
      const parts: Record<string, string> = {};
      const message = pattern.text.replace(/\{(\w+)\}/g, (_match, name) => {
        parts[name] = PARTS[name](draw());
        return parts[name];
      });
      return {
        id: `${environment.id}-${minute}-${p}-${k}`,
        time: start + Math.floor(draw() * MINUTE),
        level: pattern.level,
        service: pattern.service,
        host: HOSTS[Math.floor(draw() * HOSTS.length)],
        trace: traces[Math.floor(draw() * traces.length)],
        pattern,
        message,
        parts,
      };
    });
  }).sort((a, b) => a.time - b.time);
}

/** The minutes already written, by environment. A page left open drops the ones too old to keep. */
const WRITTEN = new Map<string, Map<number, Line[]>>();

function minuteOf(environment: Environment, minute: number) {
  let minutes = WRITTEN.get(environment.id);
  if (!minutes) WRITTEN.set(environment.id, (minutes = new Map()));
  let lines = minutes.get(minute);
  if (!lines) minutes.set(minute, (lines = writeMinute(environment, minute)));
  return lines;
}

/** An environment's lines after one moment and up to another, oldest first. */
export function linesBetween(
  environment: Environment,
  from: number,
  to: number
): Line[] {
  const oldest = Date.now() - KEPT_DAYS * 1440 * MINUTE;
  const start = Math.max(from, oldest);
  const written = WRITTEN.get(environment.id);
  written?.forEach((_, minute) => {
    if ((minute + 1) * MINUTE < oldest) written.delete(minute);
  });
  const lines: Line[] = [];
  for (let m = Math.floor(start / MINUTE); m * MINUTE <= to; m += 1)
    for (const line of minuteOf(environment, m))
      if (line.time > start && line.time <= to) lines.push(line);
  return lines;
}

/** A line's fields, by the names a query gives them. */
export const fieldsOf = (line: Line): Record<string, string> => ({
  level: line.level,
  service: line.service,
  host: line.host,
  trace: line.trace,
  ...line.parts,
});

// ---------------------------------------------------------------- counts

export const LEVELS: LogLevel[] = ['error', 'warn', 'info', 'debug'];

/**
 * The moments the volume's bars end at. The range ends on a whole minute and
 * the newest lines land after it. Where a bar is about a minute, those get
 * one of their own rather than nearly doubling the last.
 */
export function barsOf(moments: Moments): Moments {
  const { times, labels } = moments;
  const last = times.length - 1;
  const step = times[1] - times[0];
  const end = times[0] + last * step;
  if (last < 2 || step >= 2 * MINUTE || times[last] - end < 1000)
    return moments;
  return {
    times: [...times.slice(0, -1), end, times[last]],
    labels: [...labels, formatClock(new Date(end + step))],
  };
}

/** How many lines of each level landed up to each moment since the one before. */
export function levelRows(
  lines: readonly Line[],
  times: readonly number[],
  labels: readonly string[]
) {
  const rows = times.slice(1).map((_, k) => ({
    time: labels[k + 1],
    error: 0,
    warn: 0,
    info: 0,
    debug: 0,
  }));
  let k = 0;
  for (const line of lines) {
    while (k < rows.length - 1 && line.time > times[k + 1]) k += 1;
    rows[k][line.level] += 1;
  }
  return rows;
}

export interface PatternRow {
  pattern: Pattern;
  count: number;
  /** Its lines over the range, in thirty equal parts. */
  trend: number[];
}

/** The patterns the lines were written from, the most common first. */
export function patternRows(
  lines: readonly Line[],
  from: number,
  to: number
): PatternRow[] {
  const rows = new Map<Pattern, PatternRow>();
  for (const line of lines) {
    let row = rows.get(line.pattern);
    if (!row) {
      row = { pattern: line.pattern, count: 0, trend: Array(30).fill(0) };
      rows.set(line.pattern, row);
    }
    row.count += 1;
    const part = Math.floor(((line.time - from) / (to - from)) * 30);
    row.trend[Math.min(29, Math.max(0, part))] += 1;
  }
  return [...rows.values()].sort((a, b) => b.count - a.count);
}

// ---------------------------------------------------------------- alerts

export function alertRules(environment: Environment, at: number): AlertRule[] {
  const recent = (level: LogLevel) => (time: number) =>
    linesBetween(environment, time - 5 * MINUTE, time).filter(
      line => line.level === level
    ).length;
  const rule = (level: LogLevel, limit: number, hold: number) =>
    watch(recent(level), {
      limit,
      hold,
      at,
      format: value => `${value} lines`,
    });
  return [
    {
      id: 'errors',
      name: 'Many errors in the logs',
      summary: 'Over 5 in 5 minutes, for 10 minutes',
      ...rule('error', 5, 10),
    },
    {
      id: 'warnings',
      name: 'Many warnings in the logs',
      summary: 'Over 40 in 5 minutes, for 10 minutes',
      ...rule('warn', 40, 10),
    },
  ];
}
