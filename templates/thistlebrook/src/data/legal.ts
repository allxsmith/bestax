// The bank's own legal pages: samples written for the demo, which bind no
// one. A real bank's lawyers write these.
import { CARD_FEES, FEES, SAVINGS_APY, percent } from './rates';
import { TERMS } from './seed';

export interface LegalSection {
  id: string;
  title: string;
  text?: string[];
  points?: string[];
  /** Labels and values, for a list of fees or rates. */
  list?: [string, string][];
}

export interface LegalDocument {
  slug: string;
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}

export const DOCUMENTS: LegalDocument[] = [
  {
    slug: 'account-agreement',
    title: 'Account agreement',
    updated: 'October 1, 2026',
    intro: 'What you and the bank each promise about checking and savings.',
    sections: [
      {
        id: 'in-short',
        title: 'In short',
        text: [
          'We hold your money, you can have it back on any business day, and we tell you 30 days before anything here changes.',
        ],
      },
      {
        id: 'who',
        title: 'Who can open an account',
        text: [
          'Anyone 18 or over with a home address in the United States. One person can hold up to three checking accounts and five savings accounts.',
        ],
      },
      {
        id: 'moving',
        title: 'Money in and money out',
        text: [
          'Moving money between your own accounts is instant. You can cancel any payment that has not been sent yet.',
          'A payment that would take checking more than $25 under zero is declined, at no charge.',
        ],
      },
      {
        id: 'interest',
        title: 'Interest',
        text: [
          `We work it out each day on what the account holds at midnight, and pay it on the last day of the month. Savings earns ${percent(SAVINGS_APY)} APY today, and that rate can change.`,
        ],
      },
      {
        id: 'problems',
        title: 'When something goes wrong',
        text: [
          'Tell us within 60 days of the statement it is on. We look into it within 10 days, and put the money back while we do if it takes longer.',
        ],
      },
      {
        id: 'closing',
        title: 'Closing the account',
        text: ['Any time, in the app or at a branch, with no fee.'],
      },
    ],
  },
  {
    slug: 'fee-schedule',
    title: 'Fee schedule',
    updated: 'October 1, 2026',
    intro: 'Everything that costs money, and what stays free.',
    sections: [
      { id: 'accounts', title: 'Checking and savings', list: FEES },
      { id: 'cards', title: 'The Everyday card', list: CARD_FEES },
      {
        id: 'changes',
        title: 'If a fee changes',
        text: [
          'We write to you at least 30 days before. If you would rather close the account than pay the new fee, closing is free.',
        ],
      },
    ],
  },
  {
    slug: 'card-agreement',
    title: 'Card agreement',
    updated: 'November 9, 2026',
    intro: 'The terms of the Everyday card.',
    sections: [
      { id: 'rates', title: 'Rates and fees', list: TERMS },
      {
        id: 'paying',
        title: 'Paying it back',
        text: [
          'Pay the whole statement by its due date and purchases carry no interest. Pay less, and interest runs on what is left from the day after.',
          'The least you can pay is on every statement.',
        ],
      },
      {
        id: 'lost',
        title: 'A lost or stolen card',
        text: [
          'Freeze it or tell us as soon as you know. You owe nothing for purchases made after that, or for any you did not make.',
        ],
      },
      {
        id: 'limits',
        title: 'Your limits and ours',
        text: [
          'You can set a monthly limit under your credit limit and turn categories off. We can lower the credit limit, and we tell you why when we do.',
        ],
      },
    ],
  },
  {
    slug: 'privacy-notice',
    title: 'Privacy notice',
    updated: 'October 1, 2026',
    intro: 'What the bank knows, why, and who else sees it.',
    sections: [
      {
        id: 'demo',
        title: 'In this demo',
        text: [
          'Nothing you type leaves your browser. There is no server behind these pages, and Reset the data in the app puts everything back.',
        ],
      },
      {
        id: 'know',
        title: 'What a bank like this would keep',
        points: [
          'Your name, address and how to reach you',
          'Your accounts, payments and cards',
          'The devices you sign in from',
        ],
      },
      {
        id: 'share',
        title: 'Who else would see it',
        points: [
          'The people you pay, who see your name and your note',
          'The companies that print cards and mail statements',
          'A court or a regulator, when the law says so',
        ],
      },
      {
        id: 'never',
        title: 'What we would never do',
        text: [
          'Sell it, or use what you buy to choose the ads you see elsewhere.',
        ],
      },
    ],
  },
  {
    slug: 'accessibility',
    title: 'Accessibility',
    updated: 'December 1, 2026',
    intro: 'Banking should work for you, however you use it.',
    sections: [
      {
        id: 'online',
        title: 'On these pages',
        points: [
          'Every page can be used with a keyboard alone',
          'Charts carry their figures in a table a screen reader can read',
          'A light and a dark scheme, and no motion if your device asks for none',
        ],
      },
      {
        id: 'branches',
        title: 'At a branch or an ATM',
        text: [
          'The branch finder can show only the places with a step-free way in.',
        ],
      },
      {
        id: 'paper',
        title: 'On paper',
        text: ['Statements come in large print or braille at no charge.'],
      },
      {
        id: 'trouble',
        title: 'If something gets in your way',
        text: [
          'Any branch can help, and what you tell us goes to the people who build the page.',
        ],
      },
    ],
  },
];
