/** What the pages work out from a day of counts. */
import { low, s, sum, wd, words } from '../blocks/skelderby-world';
import type { Alert, Count, LogSource, Watch } from './store';

/** Minutes in one count. */
export const STEP = 10;
const MINUTE = 60 * 1000;
const AN_HOUR = 60 / STEP;

/** A stretch of the day with no lines, longer than the source is ever quiet. */
export interface Silence {
  /** The first count it covers, and the one after the last. */
  from: number;
  to: number;
  start: Date;
  /** When it ended, or the moment the day was read while it goes on. */
  end: Date;
  isOver: boolean;
  /** It was silent already when the day began, so nobody can say since when. */
  isOlder: boolean;
  /** All its lines turned up after all. */
  isLate: boolean;
  /** About how many lines are missing. */
  missing: number;
  /** When somebody was told: as soon as it counted as silent. */
  told: Date;
}

export interface SourceDay extends LogSource {
  counts: Count[];
  silences: Silence[];
  /** The one that's going on now. */
  silence: Silence | undefined;
  /** Every line of the day. */
  total: number;
  /** Lines in the last hour. */
  lastHour: number;
}

/** `Just now`, or when its lines stopped, long enough to be a silence or not. */
export function heard({ counts }: SourceDay) {
  if (counts.length === 0) return 'Never';
  const next = counts.findLastIndex(count => count.came > 0) + 1;
  if (next === 0) return 'Over a day ago';
  return next === counts.length ? 'Just now' : clock(counts[next]!.time);
}

/** The silences in a day of counts, oldest first. */
function silencesIn(counts: Count[], quiet: number): Silence[] {
  const found: Silence[] = [];
  let from = -1;
  for (let at = 0; at <= counts.length; at += 1) {
    if (counts[at]?.came === 0) {
      if (from < 0) from = at;
      continue;
    }
    if (from >= 0 && (at - from) * STEP >= quiet) {
      const gap = counts.slice(from, at);
      const start = gap[0]!.time;
      found.push({
        from,
        to: at,
        start,
        end: new Date(start.getTime() + gap.length * STEP * MINUTE),
        isOver: at < counts.length,
        isOlder: from === 0,
        isLate:
          gap.some(count => count.late > 0) &&
          gap.every(count => count.late > 0 || count.usual === 0),
        missing: sum(gap.map(count => (count.late ? 0 : count.usual))),
        told: new Date(start.getTime() + quiet * MINUTE),
      });
    }
    from = -1;
  }
  return found;
}

export function dayOf(source: LogSource, counts: Count[]): SourceDay {
  const silences = silencesIn(counts, source.quiet);
  return {
    ...source,
    counts,
    silences,
    silence: silences.find(one => !one.isOver),
    total: sum(counts.map(count => count.came + count.late)),
    lastHour: sum(counts.slice(-AN_HOUR).map(count => count.came)),
  };
}

/** The watches that say nothing, or can't be trusted, without these sources. */
export const blindTo = (watches: Watch[], silent: string[]) =>
  watches.filter(watch => watch.needs.some(id => silent.includes(id)));

/** The sources that were silent when an alert was raised, and stayed missing. */
export const silentAt = (days: SourceDay[], { time }: Alert) =>
  days.filter(day =>
    day.silences.some(one => !one.isLate && one.start <= time && time < one.end)
  );

/** `2:10 AM`. */
export function clock(time: Date) {
  const hours = time.getUTCHours();
  return `${hours % 12 || 12}:${String(time.getUTCMinutes()).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** `2:10 AM`, and `before 9:00 AM on Sunday` where the day began without it. */
export const since = ({ start, isOlder }: Silence) =>
  isOlder ? `before ${clock(start)} on ${wd(start)}` : clock(start);

/** `2 AM`, where there's only room for the hour. */
export const hourOf = (time: Date) => clock(time).replace(':00', '');

/** `6 hours 50 minutes`, held together so a line never breaks inside it. */
export function span(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const left = minutes % 60;
  return [
    hours ? `${hours} ${s(hours, 'hour')}` : '',
    left || !hours ? `${left} ${s(left, 'minute')}` : '',
  ]
    .filter(Boolean)
    .join(' ')
    .replaceAll(' ', '\u00a0');
}

/** `3h 10m`, and `40 min` under an hour. */
export const shortSpan = (minutes: number) =>
  minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

export const lasted = ({ start, end }: Silence) =>
  Math.round((end.getTime() - start.getTime()) / MINUTE);

/** `6 hours 50 minutes`, or `at least 24 hours` for one older than the day. */
export const forHowLong = (silence: Silence) =>
  `${silence.isOlder ? 'at least ' : ''}${span(lasted(silence))}`;

export const figure = (count: number) => count.toLocaleString('en-US');

/** `Door badges`, `Door badges and Payments`, and so on. */
export const names = (list: string[]) =>
  list.length < 2
    ? (list[0] ?? '')
    : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;

/** `Five alerts, one that nobody has`. A closed one isn't waiting. */
export function alertsInWords(all: number, free: number) {
  if (all === 0) return 'No alerts in the last day';
  const count = `${words(all)} ${s(all, 'alert')}`;
  if (free === 0) return `${count}, and nothing is waiting`;
  return `${count}, ${low(free)} that nobody has`;
}

/** `Eleven talking, one silent`. */
export function sourcesInWords(all: number, silent: number) {
  if (all === 0) return 'No sources yet';
  if (silent === 0 && all === 1) return 'One source, and it’s talking';
  if (silent === 0) return `All ${low(all)} are talking`;
  return `${words(all - silent)} talking, ${low(silent)} silent`;
}
