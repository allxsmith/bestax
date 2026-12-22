import { addDays, icsDay } from './dates';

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
    `SUMMARY:${event.title}`,
    `LOCATION:${event.place.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${event.notes.replace(/,/g, '\\,')}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
