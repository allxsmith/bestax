import { compare, roughThird, smaller, subtract } from './amount.ts';
import { daysFromNow } from './clock.ts';
import type { Account, Amount, Holding, Network } from './wallet/types.ts';

/** The site's own words and rules. Change them here. */
export const NAME = 'Purslet';
export const DEMO_LINE =
  'A demo with invented coins. It never asks for a real key or recovery phrase, so don’t type one.';

/** The pages, in the order the tabs have them. */
export const TABS = [
  { to: '/', label: 'In reach' },
  { to: '/activity', label: 'Activity' },
  { to: '/addresses', label: 'Addresses' },
  { to: '/networks', label: 'Networks' },
  { to: '/recovery', label: 'Recovery' },
  { to: '/extension', label: 'Extension' },
];

/** On a phone the home page is the purse alone, and this is the page beside it. */
export const IN_REACH = '/?show=reach';

/** How long a limit lasts when you take the one Purslet offers a site. */
export const LIMIT_DAYS = 7;

/**
 * The limit offered in place of the one a site asked for: about a third of
 * what you have, as a round number, for a week. A site that asked for less
 * than that is offered what it asked for.
 */
export function offeredLimit(
  { amount }: Holding,
  asked: Amount | 'none'
): {
  limit: Amount;
  until: Date;
} {
  const limit = roughThird(amount);
  return {
    limit: asked === 'none' ? limit : smaller(asked, limit),
    until: daysFromNow(LIMIT_DAYS),
  };
}

/** The network an account is mostly on: the first it has an address on that is switched on. */
export const homeOf = ({ addresses }: Account, networks: Network[]) =>
  Object.keys(addresses)
    .map(id => networks.find(each => each.id === id))
    .find(network => network?.on);

/** The most you can send of a coin, with the fee kept back when it's paid in it. */
export function mostOf(
  { amount, symbol }: Holding,
  fee: { amount: Amount; symbol: string } | undefined
): Amount {
  if (fee?.symbol !== symbol) return amount;
  const most = subtract(amount, fee.amount);
  return compare(most, '0') > 0 ? most : '0';
}
