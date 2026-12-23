// The files the site makes itself, in the browser: the calendar, the lunch
// menu and the office's forms.
import { saveFile } from '../blocks/file-save';
import { SCHOOL, sayDay, WEEKS, type SchoolEvent } from '../content';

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
 * Saves events as a calendar file, which every calendar app opens. Each is
 * a day, or a run of them, with its hours in the notes.
 */
export function saveEvents(name: string, events: SchoolEvent[]) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${SCHOOL.name}//Calendar//EN`,
    ...events.flatMap(event => [
      'BEGIN:VEVENT',
      `UID:${event.id}@thimbleberry.example`,
      `DTSTAMP:${compact(event.date)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(event.date)}`,
      `DTEND;VALUE=DATE:${compact(dayAfter(event.end ?? event.date))}`,
      `SUMMARY:${escaped(event.title)}`,
      ...(event.time ? [`DESCRIPTION:${escaped(event.time)}`] : []),
      ...(event.place ? [`LOCATION:${escaped(event.place)}`] : []),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  saveFile(name, `${lines.join('\r\n')}\r\n`, 'text/calendar');
}

export function saveMenu() {
  const lines = WEEKS.flat().map(day =>
    [
      sayDay(day.date, { weekday: 'long', month: 'long', day: 'numeric' }),
      `  Breakfast: ${day.breakfast}`,
      `  Lunch: ${day.main}${day.veg ? `, or ${day.veg.toLowerCase()}` : ''}`,
      `  With: ${day.sides}, ${day.fruit.toLowerCase()}`,
    ].join('\n')
  );
  saveFile(
    'thimbleberry-lunch-menu.txt',
    `${SCHOOL.name} lunch menu\n\n${lines.join('\n\n')}\n`,
    'text/plain'
  );
}

/** A form to print and fill in by hand: its title, and a line for each thing it asks. */
export function saveForm(title: string, asks: string[]) {
  const file = title.toLowerCase().replace(/[^a-z]+/g, '-');
  saveFile(
    `thimbleberry-${file}.txt`,
    `${SCHOOL.name}\n${title}\n\n${asks.map(ask => `${ask}: ____________________________`).join('\n\n')}\n\nBring it to the front office, or email it to ${SCHOOL.email}.\n`,
    'text/plain'
  );
}
