// The timetable's dates: the week's classes on real days, by the visitor's
// clock, and what can be done with each. No React.
import {
  CLOSED,
  CLUB,
  COACHES,
  FORMATS,
  HOURS,
  WEEK,
  type Coach,
  type Format,
} from './content';
import type { TypeKey } from './types';

/** How many days ahead a class opens for booking. */
export const AHEAD = 7;

/** A class on its day. */
export interface Session {
  /** `2026-12-16-1730-boxing-basics`, which the timetable's address uses. */
  id: string;
  name: string;
  format: Format;
  coach: Coach;
  room: string;
  /** Where the calendar sends a visitor, and where the coach meets them. */
  address: string;
  meet: string;
  start: Date;
  /** Its start as the timetable's row, `17:30`. */
  time: string;
  /** Its day as the timetable's column, `2026-12-16`. */
  day: string;
  booked: number;
  cap: number;
  waiting: number;
}

const two = (value: number) => String(value).padStart(2, '0');

/** `2026-12-16`, on the visitor's calendar. */
export const dayKey = (day: Date) =>
  `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;

const addDays = (day: Date, days: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

const daysBetween = (from: Date, to: Date) =>
  Math.round((addDays(to, 0).getTime() - addDays(from, 0).getTime()) / 864e5);

/** The seven days of the week `offset` weeks from now, Monday first. */
export function weekDays(offset: number, now = new Date()): Date[] {
  const monday = addDays(now, offset * 7 - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const isClosed = (day: Date) =>
  CLOSED.includes(`${two(day.getMonth() + 1)}-${two(day.getDate())}`);

const ROOMS: Partial<Record<TypeKey, string>> = {
  cycle: 'The Loft',
  yoga: 'Mat Room',
  run: 'Treadmill row',
};

/** The classes of the week `offset` weeks from now, in order. */
export function sessionsOf(offset: number, now = new Date()): Session[] {
  const days = weekDays(offset, now);
  return WEEK.filter(({ day }) => !isClosed(days[day]))
    .map(({ day, time, name, coach, booked, cap, waiting }) => {
      const format = FORMATS[name];
      const date = days[day];
      const [hours, minutes] = time.split(':').map(Number);
      const start = new Date(date);
      start.setHours(hours, minutes, 0, 0);
      const away = name === 'Track Club';
      const room = away
        ? 'Depot Park track'
        : (ROOMS[format.type] ?? 'Rail Floor');
      return {
        id: `${dayKey(date)}-${time.replace(':', '')}-${name.toLowerCase().replace(/ /g, '-')}`,
        name,
        format,
        coach: COACHES.find(one => one.id === coach) ?? COACHES[0],
        room,
        address: away ? room : `${room}, ${CLUB.address}`,
        meet: away ? 'at the track gate' : 'at the front door',
        start,
        time,
        day: dayKey(date),
        // A class a week away has fewer people in it so far.
        booked: offset > 0 ? Math.round(booked * 0.45) : booked,
        cap,
        waiting: offset > 0 ? 0 : waiting,
      };
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** This week's classes and the next, which is all the timetable shows. */
export const allSessions = (now = new Date()) => [
  ...sessionsOf(0, now),
  ...sessionsOf(1, now),
];

/** Whether a class has started, isn't open for booking yet, or can be booked. */
export function stateOf(session: Session, now = new Date()) {
  if (session.start <= now) return 'past';
  return daysBetween(now, session.start) > AHEAD ? 'later' : 'open';
}

/** How many hours before a class its spot can last be given up. */
export const GIVE_UP_HOURS = 2;

/** Whether it is too late to give up a spot in a class. */
export const isLate = (session: Session, now = new Date()) =>
  session.start.getTime() - now.getTime() < GIVE_UP_HOURS * 36e5;

/** The day a class more than a week away opens for booking. */
export const opensOn = (session: Session) => addDays(session.start, -AHEAD);

/** The next day with classes still to come, and those classes. */
export function upNext(now = new Date()) {
  const coming = allSessions(now).filter(session => session.start > now);
  const day = coming[0]?.start ?? now;
  const away = daysBetween(now, day);
  return {
    day,
    word: away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : 'Next',
    sessions: coming.filter(session => session.day === dayKey(day)),
  };
}

/** The line of the opening hours for a day, or none when the club is closed. */
export const hoursOn = (day: Date) =>
  isClosed(day)
    ? undefined
    : HOURS.find(({ days }) => days.includes(day.getDay()));

export function isOpen(now = new Date()) {
  const hours = hoursOn(now);
  const time = `${two(now.getHours())}:${two(now.getMinutes())}`;
  return Boolean(hours && time >= hours.open && time < hours.close);
}

/** "Wed, Dec 16". */
export const shortDay = (day: Date) =>
  day.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

/** "Dec 14 to 20", or "Dec 28 to Jan 3" across two months. */
export function weekLabel(days: Date[]) {
  const [from, to] = [days[0], days[6]];
  const month = (day: Date) =>
    day.toLocaleDateString('en-US', { month: 'short' });
  return `${month(from)} ${from.getDate()} to ${
    from.getMonth() === to.getMonth() ? '' : `${month(to)} `
  }${to.getDate()}`;
}
