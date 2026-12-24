// The bank's rates and fees, invented, in one place: the public pages quote
// them, and the legal pages' fee schedule lists them.
import { LINEUP, TERMS } from './seed';

/** The demo's today, as a public page writes it. */
export const AS_OF = 'December 16, 2026';

export const percent = (rate: number) => `${rate.toFixed(2)}%`;

/** What the bank pays: APY, a year's rate with interest on the interest. */
export const PAID = [
  { id: 'checking', name: 'Checking', from: 0, apy: 0.1 },
  { id: 'savings', name: 'Savings', from: 0, apy: 3.8 },
  { id: 'cd-6', name: 'Certificate, 6 months', from: 500, apy: 4.1 },
  { id: 'cd-12', name: 'Certificate, 12 months', from: 500, apy: 4.25 },
  { id: 'cd-24', name: 'Certificate, 24 months', from: 500, apy: 3.9 },
  { id: 'cd-48', name: 'Certificate, 48 months', from: 500, apy: 3.7 },
] as const;

export const apyOf = (id: (typeof PAID)[number]['id']) =>
  PAID.find(rate => rate.id === id)!.apy;

export const SAVINGS_APY = apyOf('savings');
export const CERTIFICATE_APY = apyOf('cd-12');

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** A year of rates, ending on today's, from how far each month was from it. */
const year = (today: number, off: number[]) =>
  off.map(step => Number((today + step).toFixed(2)));

const SAVINGS_YEAR = year(
  SAVINGS_APY,
  [0.3, 0.3, 0.25, 0.25, 0.2, 0.2, 0.15, 0.15, 0.1, 0.05, 0, 0]
);
const CERTIFICATE_YEAR = year(
  CERTIFICATE_APY,
  [0.35, 0.35, 0.3, 0.25, 0.25, 0.2, 0.15, 0.15, 0.1, 0.05, 0, 0]
);
const CARD_MOVES = [0.5, 0.5, 0.5, 0.25, 0.25, 0.25, 0.25, 0, 0, 0, 0, 0];
const cardYear = (id: string) =>
  year(parseFloat(LINEUP.find(card => card.id === id)!.apr), CARD_MOVES);
const EVERYDAY_YEAR = cardYear('everyday');
const TRAVEL_YEAR = cardYear('travel');
const STARTER_YEAR = cardYear('starter');

/** How each rate moved this year, month by month. */
export const RATE_YEAR = MONTHS.map((month, k) => ({
  month,
  savings: SAVINGS_YEAR[k],
  certificate: CERTIFICATE_YEAR[k],
  everyday: EVERYDAY_YEAR[k],
  travel: TRAVEL_YEAR[k],
  starter: STARTER_YEAR[k],
}));

/** What checking and savings cost: all of it. */
export const FEES: [what: string, fee: string][] = [
  ['Monthly fee', '$0'],
  ['Minimum to open', '$0'],
  ['Cash at a Thistlebrook ATM', '$0'],
  ["Cash at another bank's ATM", '$2.50'],
  ['Going under zero', '$0'],
  ['A book of 25 paper checks', '$8'],
  ['Stopping a check', '$0'],
  ['A wire inside the US', '$15'],
];

/** What the cards cost besides interest, from the card's own terms. */
export const CARD_FEES: [what: string, fee: string][] = TERMS.filter(([what]) =>
  what.includes('fee')
);

/**
 * What savings grow to: a first deposit and one a month, at a yearly rate
 * with its interest already compounded in, a point for each year.
 */
export function growth({
  start,
  monthly,
  years,
  apy = SAVINGS_APY,
}: {
  start: number;
  monthly: number;
  years: number;
  apy?: number;
}) {
  const month = (1 + apy / 100) ** (1 / 12);
  const points = [{ year: 'Now', saved: start, total: start }];
  let total = start;
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) total = total * month + monthly;
    points.push({
      year: `Year ${y}`,
      saved: start + monthly * 12 * y,
      total: Math.round(total),
    });
  }
  return points;
}
