/** A month's pay, in whole cents so the sums come out. */
export interface Slip {
  id: string;
  month: string;
  paid: string;
  earned: number;
  tax: number;
  pension: number;
  health: number;
  word: string;
}

const OLD = { earned: 473000, tax: 68585, pension: 23650, health: 9500 };
const NEW = { earned: 485000, tax: 71240, pension: 24250, health: 9600 };
const SAME = 'The same as the month before.';

export const SLIPS: Slip[] = [
  {
    id: 'may-2027',
    month: 'May 2027',
    paid: 'May 31',
    ...NEW,
    word: 'The same as April. Your pay goes up in July, when Ramona’s review lands.',
  },
  {
    id: 'april-2027',
    month: 'April 2027',
    paid: 'April 30',
    ...NEW,
    word: SAME,
  },
  {
    id: 'march-2027',
    month: 'March 2027',
    paid: 'March 31',
    ...NEW,
    word: 'Up from February. Everyone got 2.5% this spring.',
  },
  {
    id: 'february-2027',
    month: 'February 2027',
    paid: 'February 26',
    ...OLD,
    word: SAME,
  },
  {
    id: 'january-2027',
    month: 'January 2027',
    paid: 'January 29',
    ...OLD,
    word: SAME,
  },
  {
    id: 'december-2026',
    month: 'December 2026',
    paid: 'December 23',
    ...OLD,
    word: 'Paid early, for the holidays.',
  },
  ...['November 30', 'October 30', 'September 30', 'August 31', 'July 31'].map(
    paid => {
      const month = `${paid.split(' ')[0]} 2026`;
      return {
        id: month.toLowerCase().replace(' ', '-'),
        month,
        paid,
        ...OLD,
        word: SAME,
      };
    }
  ),
  {
    id: 'june-2026',
    month: 'June 2026',
    paid: 'June 30',
    ...OLD,
    word: 'The first month of last year’s raise.',
  },
];

/** What lands in the bank. */
export const takeHome = (slip: Slip) =>
  slip.earned - slip.tax - slip.pension - slip.health;

export const money = (cents: number) =>
  `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const BENEFITS = [
  {
    title: 'Health plan',
    text: 'You and one other',
    mine: 'You’re in',
    isIn: true,
    icon: 'heart',
    color: 0,
  },
  {
    title: 'Pension',
    text: 'We match up to 5%',
    mine: 'You’re in at 5%',
    isIn: true,
    icon: 'wallet',
    color: 3,
  },
  {
    title: 'Sabbatical',
    text: 'Six weeks after seven years',
    mine: 'Yours in 2029',
    icon: 'umbrella-beach',
    color: 5,
  },
  {
    title: 'Learning money',
    text: '$600 a year',
    mine: '$420 left',
    icon: 'graduation-cap',
    color: 4,
  },
];
