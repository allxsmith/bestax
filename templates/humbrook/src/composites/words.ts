// How the pages write a message in one line, a moment, and a file's size.
import { timeIn } from '../blocks/scripted-team';
import { dayName, dayOf } from './days';

/** A message's words without their markdown, in one line. */
export const plain = (text: string) =>
  text
    // A list reads on in the sentence it's under.
    .replace(/(:?)[ \t]*\n+\s*(?:[-*]|\d+\.)\s+/g, (_, colon: string) =>
      colon ? ': ' : ', '
    )
    .replace(/^\s*(?:[-*>]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** A message's words to the one it names first, without their name. */
export const withoutName = (text: string, name = '') =>
  name && text.startsWith(`@${name} `)
    ? capital(text.slice(name.length + 2))
    : text;

const DAY = 86_400_000;

/** "today", "yesterday" or "January 7". */
export function dayAgo(at: number, now: number, timeZone: string) {
  const day = dayOf(at, timeZone);
  if (day === dayOf(now, timeZone)) return 'today';
  if (day === dayOf(now - DAY, timeZone)) return 'yesterday';
  return dayName(at, timeZone);
}

/** "today at 10:20 AM", "yesterday at 3:20 PM", or "January 7". */
export function whenSaid(at: number, now: number, timeZone: string) {
  const day = dayAgo(at, now, timeZone);
  return day === dayName(at, timeZone)
    ? day
    : `${day} at ${timeIn(at, timeZone)}`;
}

export const sizeOf = (bytes: number) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1000))} KB`;

/** "Edda", "Edda and Joss", "Edda, Joss and Ludo". */
export const listed = (words: string[]) =>
  new Intl.ListFormat('en-US', { type: 'conjunction' })
    .format(words)
    .replace(', and ', ' and ');

/** "Edda or Joss", "Edda, Joss or Ludo". */
export const either = (words: string[]) =>
  new Intl.ListFormat('en-US', { type: 'disjunction' })
    .format(words)
    .replace(', or ', ' or ');

const NUMBERS =
  'None One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve'.split(
    ' '
  );

/** A count as a sentence starts with it. */
export const counted = (count: number) => NUMBERS[count] ?? String(count);
