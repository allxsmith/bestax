/** The demo's day stands still: Tuesday, June 8, 2027, at 10:20 in the morning. */
const SMALL = 'none one two three four five six seven eight nine'.split(' ');

/** A count in words up to nine, the way it's written in a sentence. */
export const countWords = (count: number) => SMALL[count] ?? String(count);

export const TODAY = '2027-06-08';
/** The time, as hours since midnight, which is how bookings are kept. */
export const NOW = 10 + 20 / 60;
export const NOW_WORDS = '10:20 am';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** A day's date at noon here, so no clock change moves it. */
export const dateOf = (day: string) => new Date(`${day}T12:00:00`);
export const dayOf = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

export const weekdayOf = (day: string) => DAYS[dateOf(day).getDay()]!;
/** `June 9` */
export const dayWords = (day: string) =>
  `${MONTHS[dateOf(day).getMonth()]} ${dateOf(day).getDate()}`;

/** `July 19 to 23`, or `July 30 to August 3`. */
export function spanWords(from: string, to: string) {
  if (from === to) return dayWords(from);
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${dayWords(from)} to ${dateOf(to).getDate()}`
    : `${dayWords(from)} to ${dayWords(to)}`;
}

export const isWeekend = (day: string) => [0, 6].includes(dateOf(day).getDay());

/** Every day from one to the other, both counted. */
export function daysFrom(from: string, to: string): string[] {
  const days: string[] = [];
  const date = dateOf(from);
  while (dayOf(date) <= to) {
    days.push(dayOf(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}
export const workdaysFrom = (from: string, to: string) =>
  daysFrom(from, to).filter(day => !isWeekend(day));

/** `10:30 am`, from 10.5. */
export function timeWords(time: number) {
  const minutes = Math.round((time % 1) * 60);
  const hour = Math.floor(time);
  return `${hour % 12 || 12}:${String(minutes).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}
/** `11:30`, where the half of the day is plain. */
export const shortTime = (time: number) => timeWords(time).split(' ')[0]!;
/** `9 am`, for the hours along a day. */
export const hourWords = (hour: number) =>
  `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`;
