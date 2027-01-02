import type { Question } from './blocks/faq';

/** The site's own words and figures. Change them here for a faucet of your own. */
export const NAME = 'Tricklewell';
export const NETWORK = 'Ethereum test network';
export const COIN = 'test ETH';
/** What one claim gives. Your payout decides what it really sends. */
export const DROP = 0.5;
/** Where unused coins go back to. This one is invented. */
export const RETURN_ADDRESS = '0x7e57b1ea5eda7e57b1ea5eda7e57b1ea5e3cb94e';

export const RULES: [about: string, rule: string][] = [
  ['One claim', `${DROP} ${COIN}`],
  ['How often', 'Once every 24 hours for each account'],
  ['Every day', `100 ${COIN} for everyone together, filled at 00:00 UTC`],
  ['One address', 'One payout a day, whoever asks'],
  [
    'We turn away',
    'Accounts made in the last 7 days, and runs of claims from one network',
  ],
];

export const QUESTIONS: Question[] = [
  {
    question: 'What is test ETH for?',
    answer:
      'Paying the fees on a network where nothing has a price, so you can send, deploy and get it wrong for free.',
  },
  {
    question: 'Is it worth anything?',
    answer:
      'No. It works only on the test network and can’t be swapped for the real thing. Anyone selling it is cheating you.',
  },
  {
    question: 'Nothing has arrived. What now?',
    answer:
      'Open your claim from the list of claims. If it says “On its way”, it’s sent and waiting for a block, which can take a few minutes on a busy day. Claiming again won’t speed it up.',
  },
  {
    question: 'Why do I have to sign in?',
    answer:
      'So one person gets one claim a day. Without it, a script would empty the tank a minute after midnight.',
  },
  {
    question: 'Can I have more than half a coin?',
    answer:
      'Not from here. Half a coin pays for a great many test transactions, and you can come back tomorrow.',
  },
  {
    question: 'Do you need my key or recovery phrase?',
    answer:
      'Never. An address is all a faucet needs, and it’s public. Close any page that asks for more.',
  },
];

export const PRIVACY: [title: string, lines: string[]][] = [
  [
    'What we keep',
    [
      'That your account claimed, and when, for 24 hours',
      'The address you gave, since the payout is public anyway',
      'How many claims each hour had, with nobody’s name on them',
    ],
  ],
  [
    'What we don’t',
    [
      'Which account asked for which address',
      'Your email, once the link has been used',
      'Your network address, after the check',
    ],
  ],
  [
    'What we can’t hide',
    [
      'Every payout is public on the test network',
      'Your sign-in provider knows you signed in here',
    ],
  ],
];
