import type { Year } from './resume';

const SMALL =
  'no one two three four five six seven eight nine ten eleven twelve'.split(
    ' '
  );

/** `three` up to twelve, and figures from there. */
export const inWords = (count: number) => SMALL[count] ?? String(count);

/** `2018 to 2022` */
export const years = ({ from, to }: { from: number; to: Year }) =>
  `${from} to ${to}`;

export const and = (words: string[]) =>
  new Intl.ListFormat('en-US').format(words);

/** A name for an address: `Ferrowby Freight` is `ferrowby-freight`. */
export const slug = (text: string) =>
  text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');
