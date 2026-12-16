/**
 * What a booking is, and the words and file that go with one: its day and
 * time written out for a person, and an .ics file a calendar app opens.
 */

export interface Reason {
  value: string;
  title: string;
  /** How long a visit for it takes, in minutes. */
  minutes: number;
  /** A Font Awesome icon's name for the summary. */
  icon?: string;
}

export interface Provider {
  value: string;
  name: string;
  /** What they do, under their name in the summary. */
  focus: string;
}

export interface TimeGroup {
  /** `Morning`, `Afternoon` or `Evening`. */
  label: string;
  /** A Font Awesome icon's name beside the label. */
  icon: string;
  /** Each start time as `HH:MM`, 24-hour, and whether someone has it. */
  times: { time: string; taken?: boolean }[];
}

export interface Details {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** `YYYY-MM-DD`, or empty. */
  birthday: string;
  isNew: boolean;
  payment: string;
  notes: string;
  reminder: boolean;
  consent: boolean;
}

export interface Booking {
  /** Made when the visitor asks for the visit, and the same for that booking ever after. */
  id: string;
  reason: Reason;
  /** Who it's with, or null for whoever is free first. */
  provider: Provider | null;
  day: Date;
  /** The start, `HH:MM`, 24-hour. */
  time: string;
  details: Details;
}

/** "Thursday, December 17". */
export const formatDay = (day: Date, locale = 'en-US') =>
  day.toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

/** "3:30 PM" from `15:30`. */
export function formatTime(time: string, locale = 'en-US') {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * What a calendar file needs of a booking: its id, its day, its start and
 * how long it takes. A Booking is one, and a booking of another shape, such
 * as a table, is one with its length given as `reason.minutes`.
 */
export type Visit = Pick<Booking, 'id' | 'day' | 'time'> & {
  reason: Pick<Reason, 'minutes'>;
};

/** The visit's start and end, on the visitor's own clock. */
export function visitTimes(booking: Visit) {
  const [hours, minutes] = booking.time.split(':').map(Number);
  const start = new Date(booking.day);
  start.setHours(hours, minutes, 0, 0);
  const end = new Date(start.getTime() + booking.reason.minutes * 60_000);
  return { start, end };
}

const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

// RFC 5545 escapes backslashes, semicolons, commas and newlines in text.
const text = (value: string) =>
  value.replace(/[\\;,]/g, m => `\\${m}`).replace(/\n/g, '\\n');

/**
 * An .ics file for the visit, which a calendar app adds as an event. `uid`
 * should stay the same for the same booking and differ between bookings,
 * since a calendar takes a second file with the same one as a change to the
 * first: `${booking.id}@your-domain` does both.
 */
export function calendarFile(
  booking: Visit,
  { title, location, uid }: { title: string; location: string; uid: string }
) {
  const { start, end } = visitTimes(booking);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//bestax template//booking-form//EN',
    'BEGIN:VEVENT',
    `UID:${text(uid)}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text(title)}`,
    `LOCATION:${text(location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Save the visit's .ics file through the browser. */
export function downloadCalendarFile(
  booking: Visit,
  options: { title: string; location: string; uid: string; fileName?: string }
) {
  const blob = new Blob([calendarFile(booking, options)], {
    type: 'text/calendar',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = options.fileName ?? 'visit.ics';
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start the download after click() returns, so the file's
  // address has to outlive it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Whether `value` reads as an email address: a name, an @ and a domain with a dot. */
export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

/** Whether `value` has the seven digits or more a phone number we can text needs. */
export const isPhone = (value: string) => value.replace(/\D/g, '').length >= 7;

/** A booking's id: random where the browser can, else from the clock. */
export const bookingId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
