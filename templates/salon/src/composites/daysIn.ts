import type { Salon } from '../data/store';

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The days someone works, of those the salon is open, in a few words: "Tue to Sat", or "Tue, Thu". */
export const daysIn = (book: Salon, who: string) => {
  const sorted = (book.works[who] ?? [])
    .filter(day => book.hours[day].open)
    .sort((a, b) => a - b);
  if (!sorted.length) return 'Away for now';
  const run =
    sorted.length > 2 &&
    sorted[sorted.length - 1] - sorted[0] === sorted.length - 1;
  return run
    ? `${NAMES[sorted[0]]} to ${NAMES[sorted[sorted.length - 1]]}`
    : sorted.map(day => NAMES[day]).join(', ');
};
