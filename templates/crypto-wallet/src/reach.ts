import { compare, smaller, subtract } from './amount.ts';
import { money, worthOf } from './format.ts';
import type { Amount, Grant, Holding, Network } from './wallet/types.ts';

/** What one site could take of one coin right now. */
export interface Within {
  grant: Grant;
  holding?: Holding;
  worth?: number;
}

export interface Reach {
  /** What the whole purse is worth. */
  total: number;
  /** What could leave it without asking. */
  within: number;
  /** Coins sites could take whose price nobody knows, so `within` leaves them out. */
  unpriced: string[];
  sites: Within[];
  /** Each coin's share for each site, and what is left for you. */
  flows: { holding: Holding; site?: string; worth: number }[];
}

const isSame = (holding: Holding, grant: Grant) =>
  holding.symbol === grant.symbol && holding.network === grant.network;

/** Who could take what. Two sites on one coin can't take more of it than there is. */
export function reachOf(
  holdings: Holding[],
  grants: Grant[],
  networks: Network[]
): Reach {
  const sites = grants
    .map((grant): Within => {
      const holding = holdings.find(each => isSame(each, grant));
      const most: Amount = !holding
        ? '0'
        : grant.limit === 'none'
          ? holding.amount
          : smaller(grant.limit, holding.amount);
      return { grant, holding, worth: worthOf(most, holding) };
    })
    .sort((a, b) => (b.worth ?? 0) - (a.worth ?? 0));

  let total = 0;
  let within = 0;
  const flows = holdings.flatMap(holding => {
    if (holding.price === undefined) return [];
    total += worthOf(holding.amount, holding)!;
    let left = holding.amount;
    const taken = sites
      .filter(({ grant }) => isSame(holding, grant))
      .flatMap(({ grant }) => {
        const most = grant.limit === 'none' ? left : smaller(grant.limit, left);
        if (compare(most, '0') <= 0) return [];
        left = subtract(left, most);
        const worth = worthOf(most, holding)!;
        within += worth;
        return [{ holding, site: grant.site, worth }];
      });
    return compare(left, '0') > 0
      ? [{ holding, worth: worthOf(left, holding)! }, ...taken]
      : taken;
  });
  const isPractice = ({ network }: Holding) =>
    networks.some(({ id, isPractice }) => id === network && isPractice);
  const unpriced = sites.flatMap(({ grant, holding }) =>
    holding &&
    holding.price === undefined &&
    !isPractice(holding) &&
    grant.limit !== '0' &&
    compare(holding.amount, '0') > 0
      ? [holding.symbol]
      : []
  );
  return { total, within, unpriced: [...new Set(unpriced)], sites, flows };
}

/** What could leave, such as "$929.80", or "$929.80 and your MSWK" when some has no price. */
export const reachWords = ({ within, unpriced }: Reach) =>
  [
    (within > 0 || !unpriced.length) && money(within),
    ...unpriced.map(symbol => `your ${symbol}`),
  ]
    .filter(Boolean)
    .join(' and ');
