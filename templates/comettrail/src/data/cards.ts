// The three cards Comettrail's demo compares. Nobody can have one, and no
// rate here is an offer.
import type { CardDesign } from '../scenes/card-art';

export interface CardKind {
  id: string;
  name: string;
  design: CardDesign;
  line: string;
  /** The percent back on each kind of spending. */
  back: Record<Spending, number>;
  /** What it costs each month, in demo dollars. */
  monthly: number;
}

export type Spending = 'groceries' | 'out' | 'rest';

export const SPENDINGS: { id: Spending; label: string; start: number }[] = [
  { id: 'groceries', label: 'Groceries', start: 300 },
  { id: 'out', label: 'Going out', start: 200 },
  { id: 'rest', label: 'Everything else', start: 400 },
];

export const CARDS: CardKind[] = [
  {
    id: 'comettrail',
    name: 'Comettrail card',
    design: 'aurora',
    line: 'The same back on everything',
    back: { groceries: 2, out: 2, rest: 2 },
    monthly: 0,
  },
  {
    id: 'short-tail',
    name: 'Short Tail',
    design: 'dawn',
    line: 'More on food and going out',
    back: { groceries: 4, out: 4, rest: 1 },
    monthly: 0,
  },
  {
    id: 'long-tail',
    name: 'Long Tail',
    design: 'night',
    line: 'More back everywhere, for a monthly fee',
    back: { groceries: 3, out: 3, rest: 3 },
    monthly: 6,
  },
];

export const cardOf = (id: string | null | undefined) =>
  CARDS.find(card => card.id === id) ?? CARDS[0];

export type Spend = Record<Spending, number>;

/** What a year pays back on a month's spending, less the card's fee. */
export const yearBack = ({ back, monthly }: CardKind, spend: Spend): number =>
  // In whole cents, so two cards that come out the same do so exactly.
  (SPENDINGS.reduce(
    (cents, { id }) => cents + Math.round(spend[id] * back[id]) * 12,
    0
  ) -
    monthly * 100 * 12) /
  100;

/** The cards that pay the most back: more than one, where they tie. */
export function mostBack(spend: Spend): CardKind[] {
  const most = Math.max(...CARDS.map(card => yearBack(card, spend)));
  return CARDS.filter(card => yearBack(card, spend) === most);
}

/** "4%, 1% on the rest", from the card's own rates. */
export function ratesOf({ back }: CardKind): string {
  const top = Math.max(...Object.values(back));
  return back.rest === top
    ? `${top}% on everything`
    : `${top}% on groceries and going out, ${back.rest}% on the rest`;
}
