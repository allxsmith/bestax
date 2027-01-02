import { store } from '../vault';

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

/** `2027-01-18` as "Jan 18, 2027". */
export function dayWords(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return `${MONTHS[month - 1].slice(0, 3)} ${day}, ${year}`;
}

/** `2029-08` as "August 2029". */
export function monthWords(month: string) {
  const [year, at] = month.split('-').map(Number);
  return `${MONTHS[at - 1]} ${year}`;
}

export const yearOf = (date: string) => date.slice(0, 4);

/** The demo's day, which never moves on, or the real one. */
function today() {
  if (store.demo) return store.demo.today;
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** Whether it's `years` or more since a day. */
export function isOlderThan(date: string, years: number) {
  const [year, ...rest] = today().split('-');
  return date <= [String(Number(year) - years), ...rest].join('-');
}

/** How many whole months ago a day was. */
export function monthsSince(date: string) {
  const [toYear, toMonth, toDay] = today().split('-').map(Number);
  const [year, month, day] = date.split('-').map(Number);
  return (toYear - year) * 12 + toMonth - month - (toDay < day ? 1 : 0);
}
