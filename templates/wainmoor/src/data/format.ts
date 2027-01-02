/** Times are minutes since midnight, in the depot's own day, on a 24-hour clock. */
export const clock = (hours: number, minutes = 0) => hours * 60 + minutes;

/** A time as it's written: `14:20`. */
export const time = (minutes: number) => {
  const whole = Math.round(minutes);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(Math.floor(whole / 60))}:${two(whole % 60)}`;
};

/** Minutes behind (`+38`) or ahead (`−14`) of the plan. */
export const signed = (minutes: number) =>
  minutes > 0 ? `+${minutes}` : minutes < 0 ? `−${-minutes}` : '0';

/** A share of one, to a tenth of a percent. */
export const percent = (share: number) =>
  `${(Math.round(share * 1000) / 10).toFixed(1)}%`;

export const whole = (value: number) => value.toLocaleString('en-US');

/** `one stop`, `4 stops`. */
export const count = (value: number, one: string, many = `${one}s`) =>
  `${whole(value)} ${value === 1 ? one : many}`;

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

/** A small number as a word, to open a sentence with. */
export const word = (value: number) => WORDS[value] ?? String(value);

export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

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
