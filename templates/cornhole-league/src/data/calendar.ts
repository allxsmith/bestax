import { addDays, icsDay } from './dates';

/** Words as a calendar file holds them, with what would end or split them escaped. */
const text = (words: string) =>
  words.replace(/[\\;,]/g, mark => `\\${mark}`).replace(/\r?\n/g, '\\n');

/** An all-evening event as a calendar file's text, for the file-save block. */
export function calendarFile(event: {
  id: string;
  title: string;
  date: Date;
  /** The start and the end, as "190000". */
  from: string;
  to: string;
  place: string;
  notes: string;
}) {
  const stamp = `${icsDay(addDays(new Date(), 0))}T000000Z`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Clovermead Cornhole//League calendar//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@clovermead.example`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsDay(event.date)}T${event.from}`,
    `DTEND:${icsDay(event.date)}T${event.to}`,
    `SUMMARY:${text(event.title)}`,
    `LOCATION:${text(event.place)}`,
    `DESCRIPTION:${text(event.notes)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
