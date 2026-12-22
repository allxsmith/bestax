import { saveFile } from '../blocks/file-save';
import { CLUB, type Meeting } from '../content';

/** A day and a time as an iCalendar local date-time: `20261217T190000`. */
const stamp = (date: string, time: string) =>
  `${date.replaceAll('-', '')}T${time.replace(':', '')}00`;

/** A line of text as iCalendar writes it, with its commas and breaks escaped. */
const escaped = (text: string) =>
  text.replace(/[\\;,]/g, mark => `\\${mark}`).replace(/\n/g, '\\n');

/**
 * Saves meetings as a calendar file, which every calendar app opens. Each
 * is in floating time, the clock on the wall at the library, so it reads
 * the same wherever the file is opened.
 */
export function saveMeetings(
  name: string,
  meetings: { meeting: Meeting; title: string }[]
) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Halfleaf Book Club//Meetings//EN',
    ...meetings.flatMap(({ meeting, title }) => [
      'BEGIN:VEVENT',
      `UID:${meeting.id}-${meeting.date}@halfleaf.example.com`,
      `DTSTAMP:${stamp(meeting.date, '00:00')}Z`,
      `DTSTART:${stamp(meeting.date, meeting.start)}`,
      `DTEND:${stamp(meeting.date, meeting.end)}`,
      `SUMMARY:${escaped(`${CLUB.full}: ${title}`)}`,
      `LOCATION:${escaped(`${CLUB.venue}, ${meeting.place ?? CLUB.room}, ${CLUB.address}`)}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  saveFile(name, `${lines.join('\r\n')}\r\n`, 'text/calendar');
}
