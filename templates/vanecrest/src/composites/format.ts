// How Vanecrest writes money, prices and shares. Money is kept in cents.
import { money } from '../blocks/fintech-kit';

/** $24.80, of play money. */
export const play = (cents: number, signed = false) =>
  money(cents / 100, { sign: signed });

/** 62¢, or 62.4¢ for an average. */
export const price = (cents: number) => `${Number(cents.toFixed(1))}¢`;

/** 40 or 40.32 shares. */
export const count = (shares: number) =>
  shares.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** $48.2K */
export const volume = (dollars: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(dollars);

/** +12.7%, with a minus sign rather than a hyphen, and a dash for a share of nothing. */
export const percent = (share: number) => {
  if (!Number.isFinite(share)) return '—';
  const size = Math.abs(share * 100).toFixed(1);
  // What rounds to nothing has no direction.
  const sign = size === '0.0' ? '' : share < 0 ? '\u2212' : '+';
  return `${sign}${size}%`;
};

export const sideName = (side: 'yes' | 'no') => (side === 'yes' ? 'Yes' : 'No');

/** A question, with the figure it ends on kept to one line: "by Jan 7?" */
export const titleOf = ({ title }: { title: string }) =>
  title.replace(/ (?=(\d+|miles)\?$)/, '\u00a0');
