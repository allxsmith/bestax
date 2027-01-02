import type { Amount } from './wallet/types.ts';

/*
 * Sums on amounts. They are text, and are added up as whole numbers of the
 * smallest part any coin has, since a plain number in JavaScript can't hold
 * all the digits of some coins.
 */

/** More than any coin has. */
const PLACES = 36;
const SHAPE = new RegExp(`^(\\d{1,60})(?:\\.(\\d{1,${PLACES}}))?$`);

/** Whether `text` is an amount as this site writes one, such as "120" or "0.04". */
export const isAmount = (text: string) => SHAPE.test(text);

function parts(amount: Amount) {
  const isBelow = amount.startsWith('-');
  const shape = SHAPE.exec(amount.replace('-', ''));
  // Read as nothing, it would say a site can take nothing.
  if (!shape) throw new Error(`${amount} isn’t an amount.`);
  const [, whole, rest = ''] = shape;
  const units = BigInt(whole + rest.padEnd(PLACES, '0'));
  return isBelow ? -units : units;
}

function write(units: bigint): Amount {
  const digits = (units < 0n ? -units : units)
    .toString()
    .padStart(PLACES + 1, '0');
  const rest = digits.slice(-PLACES).replace(/0+$/, '');
  return `${units < 0n ? '-' : ''}${digits.slice(0, -PLACES)}${rest && `.${rest}`}`;
}

export const subtract = (from: Amount, amount: Amount) =>
  write(parts(from) - parts(amount));

/** Below zero when `a` is the smaller, above it when it is the larger. */
export const compare = (a: Amount, b: Amount) => Number(parts(a) - parts(b));

export const isZero = (amount: Amount) => parts(amount) === 0n;

/**
 * About a third of `amount`, as a round number: 600 of 1,840. Of an amount too
 * small to cut up, it's all of it.
 */
export function roughThird(amount: Amount): Amount {
  const third = parts(amount) / 3n;
  const digits = `${third}`.length;
  // Coins with fewer places than this couldn't hold a finer part.
  const finest = Math.max(18, amount.split('.')[1]?.length ?? 0);
  const unit = 10n ** BigInt(Math.max(digits - 1, PLACES - finest));
  const round = (third / unit) * unit;
  return round > 0n ? write(round) : amount;
}

export const smaller = (a: Amount, b: Amount) => (compare(a, b) < 0 ? a : b);

/** With commas and every digit it has: "1,719.96". */
export function grouped(amount: Amount) {
  const [whole, rest] = write(parts(amount)).split('.');
  return `${BigInt(whole).toLocaleString('en-US')}${rest ? `.${rest}` : ''}`;
}
