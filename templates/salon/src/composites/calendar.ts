import { saveFile } from '../blocks/file-save';
import { dateAt, fromIso, iso } from '../data/dates';
import { SALON, personOf, serviceOf } from '../data/salon';
import type { Visit } from '../data/visits';

/** Words as a calendar file holds them, with what would end or split them escaped. */
const text = (words: string) =>
  words.replace(/[\\;,]/g, mark => `\\${mark}`).replace(/\r?\n/g, '\\n');

const stamp = (date: Date) =>
  `${iso(date).replaceAll('-', '')}T${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}00`;

/** Saves a visit as a calendar file, at the salon's own time. */
export function saveToCalendar(visit: Visit) {
  const service = serviceOf(visit.service)?.name ?? 'Visit';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ribbonfern//Bookings//EN',
    'BEGIN:VEVENT',
    `UID:${visit.id}@ribbonfern.example`,
    `DTSTAMP:${stamp(fromIso(iso(new Date())))}Z`,
    `DTSTART:${stamp(dateAt(visit.day, visit.at))}`,
    `DTEND:${stamp(dateAt(visit.day, visit.at + visit.slots))}`,
    `SUMMARY:${text(`${service} with ${personOf(visit.who).name}`)}`,
    `LOCATION:${text(`${SALON.name}, ${SALON.street}, ${SALON.town}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  saveFile('ribbonfern-visit.ics', lines.join('\r\n'), 'text/calendar');
}
