/**
 * How many cuts a password's key gets, from 1 to 9: a rough count of how hard
 * it is to guess. It's for the demo's drawing. A real product uses a tested
 * estimator, which knows the passwords people pick and the ones that leaked.
 */

/** What each part of a password is worth, in coin flips. */
const PER_LETTER_OF_A_WORD = 1.5;
const MOST_A_WORD_IS_WORTH = 14;
const PER_RANDOM_LETTER = 5.7;
const PER_DIGIT = 3.3;
const PER_SYMBOL = 4;
const A_YEAR = 7;

/** From how many coin flips a key has one more cut. */
const STEPS = [8, 14, 18, 21, 26, 31, 36, 44];

/** A digit that only repeats or counts on from the last one adds little. */
function digitsWorth(digits: string) {
  if (/^(19|20)\d\d$/.test(digits)) return A_YEAR;
  return [...digits].reduce((sum, digit, at) => {
    const isNext =
      at > 0 && Math.abs(Number(digit) - Number(digits[at - 1])) < 2;
    return sum + (isNext ? 1 : PER_DIGIT);
  }, 0);
}

function lettersWorth(letters: string) {
  const isWord =
    letters.length > 2 &&
    /[aeiouy]/i.test(letters) &&
    /^.[a-z]+$/.test(letters);
  if (!isWord) return letters.length * PER_RANDOM_LETTER;
  const capital = /^[A-Z]/.test(letters) ? 1 : 0;
  return (
    Math.min(letters.length * PER_LETTER_OF_A_WORD, MOST_A_WORD_IS_WORTH) +
    capital
  );
}

/** How many coin flips a password is worth, roughly. */
export function coinFlips(password: string) {
  let sum = 0;
  for (const [part] of password.matchAll(/[a-z]+|\d+|[^a-z\d]/gi)) {
    if (/^\d/.test(part)) sum += digitsWorth(part);
    else if (/^[a-z]/i.test(part)) sum += lettersWorth(part);
    else sum += part === '-' || part === ' ' ? 1 : PER_SYMBOL;
  }
  // The same few characters over and over are as easy as they look.
  return Math.min(sum, new Set(password).size * PER_RANDOM_LETTER);
}

/** How many cuts its key gets, from 1 to 9. */
export function cutsOf(password: string) {
  const flips = coinFlips(password);
  return 1 + STEPS.filter(step => flips >= step).length;
}

/** The most cuts a key can have and still be easy to guess. */
export const WEAK_CUTS = 3;
/** The most it can have and still take only some guessing. */
export const FAIR_CUTS = 6;

export const howHard = (cuts: number) =>
  cuts <= WEAK_CUTS
    ? 'Easy to guess'
    : cuts <= FAIR_CUTS
      ? 'Takes some guessing'
      : 'Hard to guess';
