// The demo's card numbers, and the checks a card form makes with them. No
// real card can be typed: every test number starts 0000, a range no card
// network issues from, and a digit that leaves that range is dropped as it's
// typed, so a real number never reaches the page's state.

/** What a test number makes the demo do. */
export type TestOutcome = 'approved' | 'declined' | 'check';

export interface TestCard {
  /** Sixteen digits, starting 0000. */
  number: string;
  outcome: TestOutcome;
  /** What it does, in the list of numbers. */
  label: string;
}

/** What every test number starts with. */
export const TEST_PREFIX = '0000';

/**
 * The numbers every template that takes a card uses. A template words each
 * one's label for what it sells, and keeps the numbers and what they do.
 */
export const TEST_CARDS: TestCard[] = [
  { number: '0000000000000000', outcome: 'approved', label: 'Goes through' },
  {
    number: '0000000000000002',
    outcome: 'declined',
    label: 'Declined by the issuer',
  },
  {
    number: '0000000000000010',
    outcome: 'check',
    label: 'Asks for a fresh check first',
  },
];

export interface CardValue {
  /** The number's digits, with no spaces. */
  number: string;
  /** As typed and spaced: `08 / 30`, or `08 / 2030`. */
  expiry: string;
  code: string;
}

export const EMPTY_CARD: CardValue = { number: '', expiry: '', code: '' };

export type CardProblems = Partial<Record<keyof CardValue, string>>;

/**
 * The digits of what was typed or pasted that a test number can hold: at
 * most sixteen, cut at the first one that leaves the 0000 range. `refused`
 * says one was cut: the field then keeps the number it had and says why.
 */
export function takeDigits(typed: string): {
  digits: string;
  refused: boolean;
} {
  const all = typed.replace(/\D/g, '');
  let kept = '';
  for (const digit of all) {
    if (kept.length === 16) break;
    if (kept.length < TEST_PREFIX.length && digit !== TEST_PREFIX[kept.length])
      return { digits: kept, refused: true };
    kept += digit;
  }
  return { digits: kept, refused: false };
}

/** A number in fours: `0000 0000 0000 0002`. */
export const formatCardNumber = (digits: string) =>
  digits.replace(/(.{4})(?=.)/g, '$1 ');

/** The four digits a saved card is known by. */
export const lastFour = (digits: string) => digits.slice(-4);

/**
 * What was typed as a month and a year, spaced: `0830`, `08/30` and `8/30`
 * give `08 / 30`. A year may run to four digits, so `08/2030` can be typed.
 * A date already spaced is left as it's being edited: `1 / 30`, with the
 * month half retyped, stays as it is until its second digit lands.
 */
export function formatExpiry(typed: string): string {
  const slash = typed.indexOf('/');
  const digits = (text: string) => text.replace(/\D/g, '');
  let month: string;
  let year: string;
  if (slash >= 0) {
    month = digits(typed.slice(0, slash)).slice(0, 2);
    // A month typed as one digit straight before the slash is that month.
    // With a space before the slash the date was spaced already, so this is
    // an edit inside it, and padding now would put the next digit wrong.
    if (month.length === 1 && typed[slash - 1] !== ' ') month = `0${month}`;
    year = digits(typed.slice(slash + 1));
  } else {
    const all = digits(typed);
    month = all.slice(0, 2);
    year = all.slice(2);
  }
  year = year.slice(0, 4);
  // A slash with nothing either side of it is nothing, so it can be deleted.
  if (!month && !year) return '';
  return year || slash >= 0 ? `${month} / ${year}` : month;
}

/**
 * The expiry after an edit, from what the field held and what it holds now.
 * Deleting back over the ` / ` takes the month's last digit with it, since
 * the spacing alone can't be deleted.
 */
export function editExpiry(typed: string, before: string): string {
  const overSlash = /^(\d{1,2}) \/?$/.exec(typed);
  return typed.length < before.length && overSlash
    ? overSlash[1].slice(0, -1)
    : formatExpiry(typed);
}

/** Whether `part`'s characters are all in `whole`, in order. */
function within(part: string, whole: string): boolean {
  let at = 0;
  for (const char of part) {
    at = whole.indexOf(char, at) + 1;
    if (!at) return false;
  }
  return true;
}

/**
 * The card number after an edit, from what the field holds now and the
 * digits it held. A deletion only takes digits away: it's taken, less any
 * digit it moved out of the 0000 range, and never refused, since nothing was
 * typed. Typing or pasting over a selection adds digits, so it's checked as
 * `takeDigits` checks any edit. A digit typed into a number already whole is
 * dropped, so it doesn't push the last one out.
 *
 * `inputType` is the input event's own, which says what the edit was
 * (`deleteContentBackward`, `insertText`). A deletion and a digit typed over
 * a selection can leave the same text, so without it an edit counts as a
 * deletion only when what's left is what was there, in order.
 */
export function editNumber(
  typed: string,
  before: string,
  inputType?: string
): { digits: string; refused: boolean } {
  const taken = takeDigits(typed);
  const now = typed.replace(/\D/g, '');
  const deleted = inputType
    ? inputType.startsWith('delete')
    : now.length < before.length && within(now, before);
  if (deleted) return { digits: taken.digits, refused: false };
  if (!taken.refused && before.length === 16 && now.length > 16)
    return { digits: before, refused: false };
  return taken;
}

/**
 * Where the caret goes in a number spaced in fours, to sit after its first
 * `count` digits.
 */
export const caretAfter = (count: number) =>
  count > 0 ? count + Math.floor((count - 1) / 4) : 0;

/**
 * The whole test number in a piece of pasted text, if that's all its digits
 * are: sixteen of them, starting 0000. A paste like that replaces what the
 * field held, where the browser would put it in at the caret and lose it
 * past the sixteenth digit.
 */
export function pastedNumber(text: string): string | undefined {
  const all = text.replace(/\D/g, '');
  return all.length === 16 && all.startsWith(TEST_PREFIX) ? all : undefined;
}

/**
 * Whether a spaced `MM / YY`, or `MM / YYYY`, names a month that hasn't
 * ended.
 */
export function isFutureExpiry(expiry: string, now = new Date()): boolean {
  const [monthText = '', yearText = ''] = expiry
    .split('/')
    .map(part => part.replace(/\D/g, ''));
  if (monthText.length !== 2) return false;
  if (yearText.length !== 2 && yearText.length !== 4) return false;
  const month = Number(monthText);
  const year = Number(yearText) + (yearText.length === 2 ? 2000 : 0);
  if (month < 1 || month > 12) return false;
  return (
    year > now.getFullYear() ||
    (year === now.getFullYear() && month >= now.getMonth() + 1)
  );
}

/**
 * Checks a card as the demo's stand-in for a payment provider would: the
 * problems to show, and with none, the test card it is, whose `outcome` the
 * template acts on.
 */
export function checkTestCard(
  value: CardValue,
  cards: TestCard[] = TEST_CARDS,
  now = new Date()
): { problems: CardProblems; card?: TestCard } {
  const problems: CardProblems = {};
  const card = cards.find(known => known.number === value.number);
  if (!card) problems.number = 'Enter one of the test numbers below';
  if (!isFutureExpiry(value.expiry, now))
    problems.expiry =
      "Enter a month and year that haven't passed, like 08 / 30";
  if (!/^\d{3}$/.test(value.code)) problems.code = 'Enter any three digits';
  return Object.keys(problems).length ? { problems } : { problems, card };
}
