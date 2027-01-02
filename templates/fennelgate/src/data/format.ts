/** Times are minutes since midnight, in the clinic's own day, on a 24-hour clock. */
export const clock = (hours: number, minutes = 0) => hours * 60 + minutes;

/** A time as it's written: `15:10`. */
export const time = (minutes: number) => {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
};

export const whole = (value: number) => value.toLocaleString('en-US');

/** `1 visit`, `4 visits`. */
export const count = (value: number, one: string, many = `${one}s`) =>
  `${whole(value)} ${value === 1 ? one : many}`;

/** `A`, `A and B`, `A, B and C`. */
export const list = (items: readonly string[]) =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

/** A small number as a word, inside a sentence. */
export const word = (value: number) => WORDS[value] ?? String(value);

export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

export const average = (values: readonly number[]) =>
  values.length > 0 ? sum(values) / values.length : 0;

/**
 * The same run of numbers each time, so the page's figures never change. It's
 * Mulberry32, by Tommy Ettinger (2017), dedicated to the public domain under
 * CC0 1.0: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number around zero, seldom further than two or three away from it. */
export const spread = (next: () => number) =>
  (next() + next() + next() + next() - 2) / 0.58;
