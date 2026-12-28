// The course's calendar: what's on each day, worked out from the calendar
// itself so there's always something coming up. Your own site would load these
// from its API instead, as moments in time, and EventCalendar would show them
// in the visitor's time zone.
import type { EventCalendarEvent } from '@allxsmith/bestax-bulma';
import { dayKey } from './course';

export type ClassKind = 'live' | 'hour' | 'stars' | 'sight' | 'away';

export interface ClassEvent extends EventCalendarEvent {
  id: string;
  kind: ClassKind;
  /** What happens, for the dialog. */
  text: string;
}

/** Each kind's icon and color, its name in the key, and the short one on a day. */
export const CLASS_KINDS = {
  live: {
    icon: 'chalkboard-user',
    color: 'primary',
    label: 'Live class',
    short: 'Live class',
  },
  hour: {
    icon: 'comments',
    color: 'success',
    label: 'Open hour',
    short: 'Open hour',
  },
  stars: {
    icon: 'star',
    color: 'info',
    label: 'Star walk',
    short: 'Star walk',
  },
  sight: {
    icon: 'sun',
    color: 'warning',
    label: 'New sight to work',
    short: 'New sight',
  },
  away: {
    icon: 'sailboat',
    color: 'link',
    label: 'Thea’s at sea',
    short: 'Thea’s at sea',
  },
} as const;

/** The kinds you save a seat for. */
export const hasSeats = ({ kind }: ClassEvent) =>
  kind === 'live' || kind === 'hour' || kind === 'stars';

const TOPICS = [
  {
    title: 'Live class: your questions',
    text: 'Bring anything that’s stuck. Thea works through your questions on the board, and it’s recorded if you can’t come.',
  },
  {
    title: 'Live class: when the horizon’s bad',
    text: 'Haze, swell and a sun behind cloud. What to do with a sight you don’t trust.',
  },
  {
    title: 'Live class: a passage, worked through',
    text: 'One student’s log from last summer, day by day, with the two places it went wrong.',
  },
];

const at = (day: Date, hour = 0, minute = 0) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);

const plus = (day: Date, days: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

/** The third Wednesday of a month, when Thea goes sailing until Saturday. */
function sailing(year: number, month: number) {
  const first = new Date(year, month, 1).getDay();
  const start = new Date(year, month, 1 + ((3 - first + 7) % 7) + 14);
  return { start, end: plus(start, 3) };
}

function eventsOn(day: Date): ClassEvent[] {
  const key = dayKey(day);
  const weekday = day.getDay();
  const nth = Math.ceil(day.getDate() / 7);
  const trip = sailing(day.getFullYear(), day.getMonth());
  const events: ClassEvent[] = [];
  if (dayKey(trip.start) === key)
    events.push({
      id: `away-${key}`,
      kind: 'away',
      title: 'Thea’s at sea',
      text: 'She’s on a delivery, taking a noon sight every day. Answers and marked sights wait until she’s back.',
      start: trip.start,
      end: trip.end,
      allDay: true,
    });
  if (weekday === 1)
    events.push({
      id: `sight-${key}`,
      kind: 'sight',
      title: 'New sight',
      text: 'A fresh noon to work, the same one for the whole class.',
      start: day,
      end: day,
      allDay: true,
    });
  if (weekday === 2)
    events.push({
      id: `hour-${key}`,
      kind: 'hour',
      title: 'Open hour',
      text: 'Drop in with a sight you can’t make come out. Thea’s there for the hour, with no plan but your questions.',
      start: at(day, 12),
      end: at(day, 13),
    });
  if (weekday === 4 && nth === 1)
    events.push({
      id: `live-${key}`,
      kind: 'live',
      ...TOPICS[day.getMonth() % TOPICS.length],
      start: at(day, 19),
      end: at(day, 20),
    });
  if (weekday === 5 && nth === 2)
    events.push({
      id: `stars-${key}`,
      kind: 'stars',
      title: 'Star walk',
      text: 'Go outside with your phone in your pocket and one earbud in. Thea names the sky as it comes out.',
      start: at(day, 18, 30),
      end: at(day, 19, 15),
    });
  return events.map(event => ({
    ...event,
    color: CLASS_KINDS[event.kind].color,
  }));
}

/** What's on from `start` up to `end`, a trip that began before it included. */
export function eventsBetween(start: Date, end: Date): ClassEvent[] {
  const events: ClassEvent[] = [];
  for (let day = plus(start, -7); day < end; day = plus(day, 1))
    events.push(...eventsOn(day));
  return events.filter(event =>
    event.allDay ? plus(event.end, 1) > start : event.end > start
  );
}

/** The next things on, from now, of the kinds asked for. */
export const comingUp = (now: Date, count: number, kinds?: ClassKind[]) =>
  eventsBetween(now, plus(now, 70))
    .filter(
      event =>
        event.start >= at(now) &&
        (event.allDay || event.end > now) &&
        (!kinds || kinds.includes(event.kind))
    )
    .slice(0, count);

/** The event an id names, or nothing for one that isn't on. */
export function findEvent(id: string | null) {
  const found = id?.match(/^[a-z]+-(\d{4})-(\d{2})-(\d{2})$/);
  if (!found) return undefined;
  const day = new Date(+found[1], +found[2] - 1, +found[3]);
  return eventsOn(day).find(event => event.id === id);
}

const time = (when: Date) =>
  when.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const date = (when: Date) =>
  when.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

/** When it is: `Thursday, January 7, 7:00 PM to 8:00 PM`. */
export function whenOf({ start, end, allDay }: ClassEvent) {
  if (!allDay) return `${date(start)}, ${time(start)} to ${time(end)}`;
  return dayKey(start) === dayKey(end)
    ? date(start)
    : `${date(start)} to ${date(end)}`;
}

/** The time alone, for a line under a date. */
export const timeOf = ({ start, allDay }: ClassEvent) =>
  allDay ? 'All day' : time(start);
