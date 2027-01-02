// Money, always in whole cents.

const format = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
export const money = (cents: number) => format.format(cents / 100);

/** "12.50", "$12.50" and "12" as cents, and NaN for what isn't money. */
export const centsOf = (text: string) => {
  const plain = text.trim().replace(/^\$\s*/, '');
  return /^(\d{1,6}|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(plain)
    ? Math.round(Number(plain.replaceAll(',', '')) * 100)
    : NaN;
};

export interface Coin {
  id: string;
  /** In the drawer, and one of them in a sentence. */
  name: string;
  one: string;
  cents: number;
}

/** What's in a drawer, the largest first. */
export const COINS: readonly Coin[] = [
  { id: 'twenty', name: '$20', one: '$20', cents: 2000 },
  { id: 'ten', name: '$10', one: '$10', cents: 1000 },
  { id: 'five', name: '$5', one: '$5', cents: 500 },
  { id: 'one', name: '$1', one: '$1', cents: 100 },
  { id: 'quarter', name: 'Quarters', one: 'quarter', cents: 25 },
  { id: 'dime', name: 'Dimes', one: 'dime', cents: 10 },
  { id: 'nickel', name: 'Nickels', one: 'nickel', cents: 5 },
  { id: 'penny', name: 'Pennies', one: 'penny', cents: 1 },
];

/** The fewest notes and coins that make an amount. */
export const changeOf = (cents: number) => {
  let left = cents;
  return COINS.flatMap(coin => {
    const count = Math.floor(left / coin.cents);
    left -= count * coin.cents;
    return count ? [{ coin, count }] : [];
  });
};

/** What somebody is likely to hand over: the next round sums, four of them. */
export const likelyCash = (cents: number) => {
  const up = (to: number) => Math.ceil(cents / to) * to;
  const sums = [up(1000), up(2000), up(2000) + 2000, up(5000), up(10_000)];
  return [...new Set(sums)]
    .filter(sum => sum > cents)
    .sort((one, other) => one - other)
    .slice(0, 4);
};

/** An amount in parts as even as cents allow. The first pay the odd cents. */
export const shareOut = (cents: number, parts: number) => {
  const least = Math.floor(cents / parts);
  const odd = cents - least * parts;
  return Array.from({ length: parts }, (_, at) => least + (at < odd ? 1 : 0));
};
