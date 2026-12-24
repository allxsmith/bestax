// A travel notice as the dialog sends it, and the API's own look at one.
import { isoDay, parseDay } from './days';

/** Where a card's holder is going, and the first and last day, as YYYY-MM-DD. */
export interface TravelNotice {
  countries: string[];
  from: string;
  to: string;
}

/** The most countries a notice takes, and the most letters in each. */
export const MOST = 12;
export const LETTERS = 40;

const isDay = (day: unknown): day is string =>
  typeof day === 'string' && /^\d{4}-/.test(day) && parseDay(day) !== null;

/** The notice in what was sent, ready to keep, or what to say is wrong with it. */
export function readNotice(
  asked: Partial<TravelNotice>
): TravelNotice | string {
  const countries = (Array.isArray(asked.countries) ? asked.countries : [])
    .map(country => String(country).trim())
    .filter(Boolean);
  const { from, to } = asked;
  if (!countries.length) return "Say where you're going.";
  if (countries.length > MOST || countries.some(name => name.length > LETTERS))
    return `Name ${MOST} countries at most, each in ${LETTERS} letters.`;
  if (!isDay(from) || !isDay(to))
    return 'Give the first and the last day of the trip.';
  if (to < from) return "The last day can't be before the first one.";
  if (to < isoDay(new Date()))
    return 'That trip is over. Give a last day from today on.';
  return { countries, from, to };
}
