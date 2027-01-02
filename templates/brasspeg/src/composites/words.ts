const NUMBERS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

/** A count as a word, and as a figure past ten. */
export const inWords = (count: number) => NUMBERS[count] ?? String(count);

export const capitalized = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const plural = (count: number, one: string, many = `${one}s`) =>
  count === 1 ? one : many;

/** "Hemlark, Inkhollow and Noon Sight". */
export const listed = (names: readonly string[]) =>
  names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export const firstName = (name: string) => name.split(' ')[0];
