// Gift cards: the ones sold here and what is left on each, kept in this
// browser. They are for the demo only and buy nothing. A real store keeps
// them on its server, where a shopper can't change what is left.
import type { CartLine } from './blocks/store-kit';
import { PROMOS } from './data/store';
import { createKept } from './list';

/** What a gift card is in the bag, where every other line names a piece. */
export const GIFT_CARD = 'gift-card';

export const isGiftCard = (line: CartLine) => line.productId === GIFT_CARD;

/** What the gift cards among these lines come to, in cents. */
export const giftsIn = (lines: readonly CartLine[]) =>
  lines
    .filter(isGiftCard)
    .reduce((sum, line) => sum + line.price * line.quantity, 0);

const NONE: typeof PROMOS = {};

/** The codes a bag can use. None with a gift card in it, which would sell money for less. */
export const promosFor = (lines: readonly CartLine[]) =>
  lines.some(isGiftCard) ? NONE : PROMOS;

/** One with something left on it, for trying the balance and the checkout. */
export const DEMO_CARD = 'HEM-7Q4M-DEMO';

/** What is left on each card, in cents, by its code. */
export const giftCards = createKept<Record<string, number>>(
  'hemlark-gift-cards',
  held => ({
    [DEMO_CARD]: 6450,
    ...(typeof held === 'object' && held !== null
      ? Object.fromEntries(
          Object.entries(held).filter(
            (entry): entry is [string, number] =>
              typeof entry[1] === 'number' && entry[1] >= 0
          )
        )
      : {}),
  })
);

/** The code of the card the checkout takes from first, or nothing. */
export const cardInUse = createKept<string>('hemlark-gift-in-use', held =>
  typeof held === 'string' ? held : ''
);

/** A typed code as the shop writes it. */
export const asCode = (typed: string) =>
  typed.trim().toUpperCase().replace(/\s+/g, '');

export const spendCard = (code: string, amount: number) => {
  const cards = giftCards.get();
  if (code in cards)
    giftCards.set({ ...cards, [code]: Math.max(cards[code] - amount, 0) });
};

// No letter or digit that reads as another.
const LETTERS = 'ACDEFGHJKLMNPQRTUVWXY34679';

/** Makes a card worth `amount` and gives its code. */
export function issueCard(amount: number) {
  const part = () =>
    Array.from(
      crypto.getRandomValues(new Uint32Array(4)),
      each => LETTERS[each % LETTERS.length]
    ).join('');
  const code = `HEM-${part()}-${part()}`;
  giftCards.set({ ...giftCards.get(), [code]: amount });
  return code;
}
