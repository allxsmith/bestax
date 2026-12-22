// The gift just given, for the page that says thank you, kept until the page
// is loaded again. The form takes no payment, so neither does this.
import { receiptNumber, type Donation } from './blocks/donation-form';
import { TOWARD } from './content';

let given: Donation | null = null;

export const giftGiven = () => given;

export function keepGift(donation: Donation) {
  given = donation;
}

/** What the thank-you page shows someone who opens it without giving. */
export function exampleGift(date = new Date()): Donation {
  return {
    receipt: receiptNumber('RW', date),
    often: 'month',
    gift: 2000,
    fee: 60,
    total: 2060,
    toward: TOWARD[0],
    tribute: null,
    firstName: 'Jordan',
    lastName: 'Ellis',
    email: 'jordan.ellis@example.com',
    newsletter: true,
    cardEnding: '0000',
    date,
  };
}

/**
 * The donation page, started on a gift: `/donate?often=month&dollars=20`, and
 * `&toward=Spring+planting` for one meant for something.
 */
export function giveLink(
  often: 'once' | 'month',
  dollars?: number,
  toward?: string
) {
  const params = new URLSearchParams({ often });
  if (dollars) params.set('dollars', String(dollars));
  if (toward) params.set('toward', toward);
  return `/donate?${params}`;
}
