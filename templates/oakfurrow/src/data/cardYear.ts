// A year on the Oakfurrow card, invented for the card's public page: what was
// spent each month, and what the 1.5% back was set to buy.
import { lastMonths } from './days';
import { CARD } from './seed';

const SPENT = [702, 655, 848, 790, 866, 931, 1104, 1020, 812, 774, 905, 918];
/** The month each pick began. */
const PICKS: [symbol: string, from: number][] = [
  ['BMDX', 0],
  ['HRWG', 3],
  ['SNML', 6],
];

const cents = (value: number) => Math.round(value * 100) / 100;
const back = (spent: number) => (spent * CARD.rate) / 100;

/** The last twelve whole months, counted when a page asks for them. */
export function cardYear() {
  const months = lastMonths();
  return {
    spent: SPENT.reduce((sum, month) => sum + month, 0),
    planted: cents(back(SPENT.reduce((sum, month) => sum + month, 0))),
    picks: PICKS.map(([symbol, from]) => ({ symbol, since: months[from] })),
    /** Dollars put into each pick so far, month by month. */
    growth: months.map((month, at) => ({
      month,
      ...Object.fromEntries(
        PICKS.map(([symbol, from], pick) => {
          const until = Math.min(at + 1, PICKS[pick + 1]?.[1] ?? SPENT.length);
          return [
            symbol,
            cents(
              back(SPENT.slice(from, until).reduce((sum, one) => sum + one, 0))
            ),
          ];
        })
      ),
    })),
  };
}
