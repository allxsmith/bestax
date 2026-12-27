import { SITE } from './content';
import type { ClassEvent } from './schedule';

const stamp = (when: Date) =>
  when
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

/** A whole day, which has no time zone: `20261228`. */
const dayStamp = (day: Date, plus = 0) => {
  const on = new Date(day.getFullYear(), day.getMonth(), day.getDate() + plus);
  return [on.getFullYear(), on.getMonth() + 1, on.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('');
};

// RFC 5545 escapes backslashes, semicolons and commas, and folds a line at
// 75 bytes. A fold at 60 characters stays under it with these words' marks.
const line = (name: string, value: string) =>
  `${name}:${value.replace(/[\\;,]/g, m => `\\${m}`)}`
    .match(/.{1,60}/gu)!
    .join('\r\n ');

/** An event as an .ics file, which a calendar app adds. */
export const icsFile = ({ id, title, text, start, end, allDay }: ClassEvent) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//bestax template//online-course//EN',
    'BEGIN:VEVENT',
    `UID:${id}@noonsight.example`,
    `DTSTAMP:${stamp(new Date())}`,
    ...(allDay
      ? // The day after the last one, which is how the format ends a day.
        [
          `DTSTART;VALUE=DATE:${dayStamp(start)}`,
          `DTEND;VALUE=DATE:${dayStamp(end, 1)}`,
        ]
      : [`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`]),
    line('SUMMARY', `${SITE.name}: ${title}`),
    line('DESCRIPTION', text),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
