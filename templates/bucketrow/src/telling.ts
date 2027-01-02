/** What the pages say about an incident, all of it worked out from its moments. */
import { date, md, s, sum, wd } from './blocks/skelderby-world';
import type {
  FullIncident,
  Incident,
  Kind,
  Moment,
  PartId,
  Reader,
  ShortIncident,
  Standing,
} from './incidents.ts';

export const READERS: Record<
  Reader,
  { name: string; asks: string; lead: string }
> = {
  responders: {
    name: 'Responders',
    asks: 'What happened, exactly?',
    lead: 'Every moment, as it happened.',
  },
  leaders: {
    name: 'Leaders',
    asks: 'How bad, and how long?',
    lead: 'What they’d ask in the hallway. No machine names.',
  },
  customers: {
    name: 'Customers',
    asks: 'Will I get on my boat?',
    lead: 'What to do, and whether your boat is going.',
  },
};

export const EVERYONE = Object.keys(READERS) as Reader[];

export const KINDS: Record<Kind, string> = {
  began: 'Began',
  learned: 'Learned',
  tried: 'Tried, no luck',
  worked: 'Worked',
  told: 'Said out loud',
};

/** What each part is called, and how a sentence about the time it took ends. */
const PARTS: Record<PartId, { name: string; went: string }> = {
  unnoticed: { name: 'Nobody knew', went: 'by before anyone knew' },
  why: { name: 'Working out why', went: 'to working out why' },
  stopping: { name: 'Stopping it', went: 'to stopping it' },
  restarting: { name: 'Getting going again', went: 'to getting going again' },
};

/** A time of day as minutes since midnight. */
export const minutesOf = (time: string) => {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return hour * 60 + minute;
};

/** Which half day a time is in, counted from the first midnight. */
export const halfOf = (minutes: number) => Math.floor(minutes / 720);

/** `8:04 AM`, or `8:04` without its half of the day. */
export function clock(minutes: number, hasHalf = true) {
  const time = `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, '0')}`;
  return hasHalf ? `${time}\u00a0${halfOf(minutes) % 2 ? 'PM' : 'AM'}` : time;
}

export const clockOf = ({ minutes }: HungMoment) => clock(minutes);

function inHours(minutes: number, hour: string, minute: string) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} ${hour}`, (rest || !hours) && `${rest} ${minute}`]
    .filter(Boolean)
    .join(' ');
}

/** `1 hour 44 minutes` */
export const long = (minutes: number) =>
  inHours(
    minutes,
    s(Math.floor(minutes / 60), 'hour'),
    s(minutes % 60, 'minute')
  );

/** `1 h 44 min` */
export const short = (minutes: number) => inHours(minutes, 'h', 'min');

const DAY = 24 * 60;

/** How long it is from one time of day to the next time it's the other. */
export const between = (from: string, to: string) =>
  (minutesOf(to) - minutesOf(from) + DAY) % DAY;

/** A moment with its place on the row, and a key of its own if two share a minute. */
export interface HungMoment extends Moment {
  key: string;
  /** Minutes since midnight on the first day, so a later day's go past 1,440. */
  minutes: number;
}

/** An incident told in full, with its times on one clock. */
export interface HungIncident extends Omit<FullIncident, 'moments'> {
  moments: HungMoment[];
  standing: Standing & { minutes: number };
}

export type ToldIncident = HungIncident | ShortIncident;

/** Puts an incident's times on one clock, so that one past midnight still adds up. */
export function hang(incident: Incident): ToldIncident {
  if (!('moments' in incident)) return incident;
  const { moments, standing } = incident;
  const start = minutesOf(moments[0]!.at);
  let minutes = start;
  const hung = moments.map((moment, index) => {
    minutes += between(moments[index - 1]?.at ?? moment.at, moment.at);
    const before = moments
      .slice(0, index)
      .filter(({ at }) => at === moment.at).length;
    return {
      ...moment,
      key: before ? `${moment.at}-${before + 1}` : moment.at,
      minutes,
    };
  });
  return {
    ...incident,
    moments: hung,
    standing: {
      ...standing,
      minutes: start + between(moments[0]!.at, standing.at),
    },
  };
}

export const isFull = (incident: ToldIncident): incident is HungIncident =>
  'moments' in incident;

/** When it began and when it was over. */
export const spanOf = ({ moments }: HungIncident) => ({
  start: moments[0]!.minutes,
  end: moments.at(-1)!.minutes,
});

export function minutesLong(incident: ToldIncident) {
  if (!isFull(incident)) return incident.minutes;
  const { start, end } = spanOf(incident);
  return end - start;
}

/** `Friday, Apr 9` */
export const dayOf = ({ day }: ToldIncident) =>
  `${wd(date(day))}, ${md(date(day))}`;

/** The moments a reader is told of. */
export const toldTo = ({ moments }: HungIncident, reader: Reader) =>
  moments.filter(moment => moment[reader]);

const beginningOf = ({ moments }: HungIncident, part: PartId) =>
  moments.find(({ begins }) => begins === part);

/**
 * When a reader first heard, in minutes from the start. Responders heard once
 * somebody noticed, which can be later than the first moment.
 */
export function heardAfter(incident: HungIncident, reader: Reader) {
  const first =
    (reader === 'responders' && beginningOf(incident, 'why')) ||
    toldTo(incident, reader)[0];
  return first && first.minutes - spanOf(incident).start;
}

/** Whether customers ever heard what caused it. */
export const toldCustomersWhy = (incident: HungIncident) =>
  toldTo(incident, 'customers').some(({ saysWhy }) => saysWhy);

export interface Part {
  id: PartId;
  name: string;
  minutes: number;
  note: string;
}

/** The parts of an incident, each from the moment that begins it to the next. */
export function partsOf(incident: HungIncident): Part[] {
  const begins = incident.moments.flatMap(({ minutes, begins: id }) =>
    id ? [{ id, at: minutes }] : []
  );
  return begins.map(({ id, at }, index) => ({
    id,
    name: PARTS[id].name,
    minutes: (begins[index + 1]?.at ?? spanOf(incident).end) - at,
    note: incident.partNotes[id],
  }));
}

/** The part that took longest, if the incident is cut into any. */
export const longestOf = (parts: Part[]) =>
  [...parts].sort((a, b) => b.minutes - a.minutes)[0];

/** `Most of the time went to working out why`, or only how long it took. */
export function whereTimeWent(incident: HungIncident) {
  const parts = partsOf(incident);
  const longest = longestOf(parts);
  if (!longest) return `It took ${long(minutesLong(incident))}`;
  const { id, minutes } = longest;
  const isMost = minutes * 2 > sum(parts.map(part => part.minutes));
  return `${isMost ? 'Most' : 'The largest part'} of the time went ${PARTS[id].went}`;
}

/** The newest incident told in full, which the first three pages are about. */
export const latestOf = (incidents: ToldIncident[]) => incidents.find(isFull);

/** An incident's page. The newest full one is the home page. */
export const pageOf = (incident: ToldIncident, incidents: ToldIncident[]) =>
  incident.id === latestOf(incidents)?.id ? '/' : `/incidents/${incident.id}`;

/** The id a moment's row has in the list. */
export const rowOf = ({ key }: HungMoment) => `at-${key.replace(':', '')}`;

/** Words as a keyboard types them, for the search to match. */
export const typed = (text: string) =>
  text.replace(/’/g, "'").replace(/\u00a0/g, ' ');
