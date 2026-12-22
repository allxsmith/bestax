import type { EventItem } from '../blocks/event-list';
import { saveFile } from '../blocks/file-save';
import { PTA } from '../content';

const compact = (day: string) => day.replaceAll('-', '');

/** The day after, since iCalendar's end is the first day it no longer runs. */
function dayAfter(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + 1))
    .toISOString()
    .slice(0, 10);
}

/** Text as iCalendar writes it, with its commas and breaks escaped. */
const escaped = (text: string) =>
  text.replace(/[\\;,]/g, mark => `\\${mark}`).replace(/\n/g, '\\n');

/**
 * Saves events as a calendar file, made in the browser, which every calendar
 * app opens. Each is a day, or a run of them, with its hours in the notes.
 */
export function saveEvents(name: string, events: EventItem[]) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${PTA.name}//Events//EN`,
    ...events.flatMap(({ id, title, date, end, time, place }) =>
      date
        ? [
            'BEGIN:VEVENT',
            `UID:${id}@thimbleberrypta.example`,
            `DTSTAMP:${compact(date)}T000000Z`,
            `DTSTART;VALUE=DATE:${compact(date)}`,
            `DTEND;VALUE=DATE:${compact(dayAfter(end ?? date))}`,
            `SUMMARY:${escaped(title)}`,
            ...(time ? [`DESCRIPTION:${escaped(time)}`] : []),
            ...(place ? [`LOCATION:${escaped(place)}`] : []),
            'END:VEVENT',
          ]
        : []
    ),
    'END:VCALENDAR',
  ];
  saveFile(name, `${lines.join('\r\n')}\r\n`, 'text/calendar');
}
