/**
 * Makes passwords. Every pick comes from the browser's own source of random
 * numbers, never from `Math.random`, whose next number can be worked out.
 */
import { WORDS } from './words';

export type Recipe =
  | {
      kind: 'words';
      length: number;
      hasCapital: boolean;
      hasNumber: boolean;
      hasHyphens: boolean;
      hasSymbol: boolean;
    }
  | {
      kind: 'letters';
      length: number;
      hasCapitals: boolean;
      hasNumbers: boolean;
      hasSymbols: boolean;
    }
  | { kind: 'numbers'; length: number };

export type RecipeKind = Recipe['kind'];

/** What the page opens with, for each kind. */
export const RECIPES: { [K in RecipeKind]: Extract<Recipe, { kind: K }> } = {
  words: {
    kind: 'words',
    length: 5,
    hasCapital: true,
    hasNumber: true,
    hasHyphens: true,
    hasSymbol: false,
  },
  letters: {
    kind: 'letters',
    length: 16,
    hasCapitals: true,
    hasNumbers: true,
    hasSymbols: true,
  },
  numbers: { kind: 'numbers', length: 6 },
};

/** The fewest and the most of each, words or characters. */
export const LENGTHS: Record<RecipeKind, { min: number; max: number }> = {
  words: { min: 3, max: 8 },
  letters: { min: 8, max: 32 },
  numbers: { min: 4, max: 12 },
};

// Without the letters and digits that are easy to take for one another.
const SMALL = 'abcdefghijkmnpqrstuvwxyz';
const CAPITALS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const ALL_DIGITS = '0123456789';
const SYMBOLS = '!#$%&*+?@=';

/** A whole number under `limit`, each as likely as the next. */
function randomUnder(limit: number) {
  // The last numbers that don't fill a round would favor the low ones.
  const fair = Math.floor(2 ** 32 / limit) * limit;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= fair);
  return box[0] % limit;
}

const pick = <T>(from: ArrayLike<T>): T => from[randomUnder(from.length)];
const capitalized = (word: string) => word[0].toUpperCase() + word.slice(1);

const lettersOf = (recipe: Extract<Recipe, { kind: 'letters' }>) =>
  SMALL +
  (recipe.hasCapitals ? CAPITALS : '') +
  (recipe.hasNumbers ? DIGITS : '') +
  (recipe.hasSymbols ? SYMBOLS : '');

/** A new password, as the recipe says. */
export function makePassword(recipe: Recipe): string {
  const { length } = recipe;
  if (recipe.kind === 'numbers')
    return Array.from({ length }, () => pick(ALL_DIGITS)).join('');
  if (recipe.kind === 'letters') {
    const letters = lettersOf(recipe);
    const wanted = [
      SMALL,
      recipe.hasCapitals && CAPITALS,
      recipe.hasNumbers && DIGITS,
      recipe.hasSymbols && SYMBOLS,
    ].filter(set => set !== false);
    // Sites ask for one of each, so one that lacks any is made again.
    for (;;) {
      const made = Array.from({ length }, () => pick(letters));
      if (wanted.every(set => made.some(letter => set.includes(letter))))
        return made.join('');
    }
  }
  const words = Array.from({ length }, () => pick(WORDS));
  if (recipe.hasCapital) {
    const at = randomUnder(length);
    words[at] = capitalized(words[at]);
  }
  // Never first or last, where people put them.
  const inside = () => 1 + randomUnder(words.length - 1);
  if (recipe.hasNumber) words.splice(inside(), 0, pick(DIGITS));
  if (recipe.hasSymbol) words.splice(inside(), 0, pick(SYMBOLS));
  return words.join(recipe.hasHyphens ? '-' : '');
}

/**
 * How many coin flips guessing one is worth, to someone who knows the recipe.
 * A capital, a number or a symbol among the words is left out of the count.
 */
export function flipsOf(recipe: Recipe): number {
  const each =
    recipe.kind === 'words'
      ? Math.log2(WORDS.length)
      : recipe.kind === 'numbers'
        ? Math.log2(ALL_DIGITS.length)
        : Math.log2(lettersOf(recipe).length);
  return Math.round(each * recipe.length);
}
