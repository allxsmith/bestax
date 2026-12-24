// The help center: a few topics of short pages, each on what the demo does.
// A page about something new in the app goes in its topic's list, and the
// help center, the search and "More about" all read it from here.
import { FEE_TEXT } from './costs';
import { SEND_FEE_TEXT } from './moves';

export interface HelpArticle {
  slug: string;
  title: string;
  /** The answer in a sentence or two, before the steps. */
  lead: string;
  steps: string[];
  /** Something to know, under the steps. */
  note?: string;
  /** Where it's done. */
  link: { label: string; to: string };
}

export interface HelpTopic {
  id: string;
  icon: string;
  title: string;
  text: string;
  articles: HelpArticle[];
}

export const TOPICS: HelpTopic[] = [
  {
    id: 'start',
    icon: 'user-plus',
    title: 'Getting started',
    text: 'What this is, and a way in',
    articles: [
      {
        slug: 'is-any-of-this-real',
        title: 'Is any of this real?',
        lead: 'No. Comettrail is a demo of an exchange, and its coins, prices and people are invented.',
        steps: [
          'The prices come from numbers picked for each coin, and tick on a timer.',
          'The demo dollars are only a figure on the page. No money can go in or come out.',
          'What you do here stays in your browser.',
        ],
        note: 'Nothing on this site is an offer, or advice about anything real.',
        link: { label: 'Read the terms', to: '/legal/terms' },
      },
      {
        slug: 'open-a-demo-account',
        title: 'Open a demo account',
        lead: 'Make up a name and an email address. The demo has an inbox of its own, so no message is really sent.',
        steps: [
          'Press Get started, and give an invented name and email.',
          'Open the demo inbox on the page and copy the code from its message.',
          'Choose a passkey, or a password you use nowhere else.',
        ],
        note: 'Every account in this browser sees the same coins, orders and card.',
        link: { label: 'Get started', to: '/sign-up' },
      },
      {
        slug: 'put-the-demo-back',
        title: 'Put the demo back as it was',
        lead: 'One button returns the coins, the orders and the card to where they started.',
        steps: [
          'Sign in, and look at the foot of the menu. On a phone, open the menu first.',
          'Press Reset the data.',
        ],
        note: "It leaves the accounts alone. Clearing the site's data in your browser removes those too.",
        link: { label: 'Open the dashboard', to: '/app' },
      },
    ],
  },
  {
    id: 'trading',
    icon: 'right-left',
    title: 'Trading',
    text: 'Orders, and the one fee',
    articles: [
      {
        slug: 'market-and-limit-orders',
        title: 'Market and limit orders',
        lead: 'A market order fills now, at the price on the page. A limit order waits for the price you give.',
        steps: [
          'Open Trade and pick a coin.',
          'Choose Buy or Sell, then Limit or Market. A limit order asks for your price.',
          'Enter an amount, or press 25%, 50%, 75% or Max.',
          'Read the total, fee included, then press the button under it.',
        ],
        note: 'A limit order holds the dollars or coins it needs until it fills or you cancel it.',
        link: { label: 'Open Trade', to: '/app/trade/BMTH' },
      },
      {
        slug: 'why-an-order-is-waiting',
        title: 'Why an order is still waiting',
        lead: "The market hasn't reached its price yet. A buy waits for the price to fall to it, and a sell for the price to rise.",
        steps: [
          'Open Orders to see each one that waits, and its price.',
          'Look at the coin on Trade: a line on the chart marks your price when it is close.',
          'Leave it, or cancel it. Canceling costs nothing and frees what it held.',
        ],
        note: 'The demo watches prices only while a page of the app is open, and not while Live is paused.',
        link: { label: 'Open Orders', to: '/app/orders' },
      },
      {
        slug: 'what-a-trade-costs',
        title: 'What a trade costs',
        lead: `${FEE_TEXT} of what you trade, to buy or to sell, taken when the order fills.`,
        steps: [
          'Look at the ticket: the fee has a line of its own, above the total.',
          'To try a sum without an account, use the box on the Fees page.',
        ],
        link: { label: 'See every fee', to: '/fees' },
      },
    ],
  },
  {
    id: 'prices',
    icon: 'chart-line',
    title: 'Prices',
    text: 'Reading them, and stopping them',
    articles: [
      {
        slug: 'pause-the-prices',
        title: 'Pause the prices',
        lead: 'The Live button stops every price where it is, and starts them again.',
        steps: [
          'Press Live, at the top of the app or beside a price on this site.',
          'Press it again to start them.',
        ],
        note: 'Your browser remembers a pause, so the prices stay still the next time you come.',
        link: { label: 'Open Trade', to: '/app/trade/BMTH' },
      },
      {
        slug: 'read-the-order-book',
        title: 'Read the order book',
        lead: 'It lists what others would sell for, above, and what they would pay, below. Here the others are invented too.',
        steps: [
          'The two prices nearest the middle are the best on each side. The gap between them is the spread.',
          'Size is what waits at one price. Total adds up everything from the middle to there, and the bar draws it.',
          'Press a price to put it in a limit order.',
        ],
        link: { label: 'Open Trade', to: '/app/trade/BMTH' },
      },
      {
        slug: 'watch-a-coin',
        title: 'Watch a coin',
        lead: 'A star keeps a coin under Watched, on Markets.',
        steps: [
          'Open the coin on Trade.',
          'Press the star beside its name. Press it again to stop.',
          'Open Markets and choose Watched to see only those.',
        ],
        link: { label: 'Open Markets', to: '/app/markets' },
      },
    ],
  },
  {
    id: 'moving',
    icon: 'wallet',
    title: 'Coins and dollars',
    text: 'Moving them in and out',
    articles: [
      {
        slug: 'add-demo-dollars-or-coins',
        title: 'Add demo dollars or coins',
        lead: 'Nothing real comes in. A button pretends that it did.',
        steps: [
          'Open Deposit, and choose Demo dollars or Coins.',
          'For dollars, give an amount. For a coin, pick which.',
          'Press the button that says it arrived.',
        ],
        note: 'Never send anything to an address here. Each one is made up.',
        link: { label: 'Open Deposit', to: '/app/deposit' },
      },
      {
        slug: 'send-coins-out',
        title: 'Send coins out',
        lead: `Sending a coin costs ${SEND_FEE_TEXT} of it. Demo dollars go free.`,
        steps: [
          'Open Withdraw and pick a coin and an amount.',
          'Choose the other wallet, or make up an address that starts the way the page says.',
          'Press Check it over, read it once more, then press Send it.',
          'Confirm it’s you, with your passkey, a code or your password.',
        ],
        note: 'What an open order holds can’t be sent until the order fills or you cancel it.',
        link: { label: 'Open Withdraw', to: '/app/withdraw' },
      },
      {
        slug: 'when-a-withdrawal-arrives',
        title: 'When a withdrawal arrives',
        lead: 'The day after you send it. Until then, History says it is on its way.',
        steps: [
          'Open History.',
          'Choose Withdrawals to see only those, with where each went and its fee.',
        ],
        link: { label: 'Open History', to: '/app/history' },
      },
    ],
  },
  {
    id: 'card',
    icon: 'credit-card',
    title: 'The card',
    text: 'Cashback, limits and a card you can’t find',
    articles: [
      {
        slug: 'pick-your-cashback-coin',
        title: 'Pick your cashback coin',
        lead: 'The card pays 2% of each purchase back, in any coin listed here.',
        steps: [
          'Open Card.',
          'Choose a coin under Cashback lands in. It saves right away.',
        ],
        note: 'A new pick counts from the next purchase on.',
        link: { label: 'Open Card', to: '/app/card' },
      },
      {
        slug: 'freeze-the-card',
        title: "Freeze a card you can't find",
        lead: 'One switch stops the card, and the same switch starts it again.',
        steps: [
          'Open Card.',
          'Turn on Freeze the card.',
          'Found it? Turn the switch off.',
        ],
        note: 'Gone for good? Replace the card gives you one with a new number.',
        link: { label: 'Open Card', to: '/app/card' },
      },
      {
        slug: 'replace-the-card',
        title: 'Replace a lost or damaged card',
        lead: 'A lost card gets a new number. A damaged one keeps the number it has.',
        steps: [
          'Open Card, then Replace the card.',
          'Say what happened, and how the new one should come.',
          'A lost card stops as soon as you ask for a new one.',
        ],
        note: 'Your limits and your cashback coin stay as they are.',
        link: { label: 'Open Card', to: '/app/card' },
      },
      {
        slug: 'set-the-cards-limits',
        title: "Set the card's limits",
        lead: 'Say what the card may spend in a month, in one purchase and in cash a day.',
        steps: [
          'Open Card, then Change under Limits.',
          'Set each amount and save. One purchase can’t be over the month.',
          'Use the switches under Where it works to stop online shops, other countries or cash machines.',
        ],
        note: 'Cash machines are off while cash a day is 0.',
        link: { label: 'Open Card', to: '/app/card' },
      },
    ],
  },
  {
    id: 'account',
    icon: 'shield-halved',
    title: 'Your account',
    text: 'Signing in, and who else is',
    articles: [
      {
        slug: 'add-a-passkey',
        title: 'Add a passkey',
        lead: 'A passkey signs you in with your face, your fingerprint or a security key, so there is no password to type.',
        steps: [
          'Open Security in the app.',
          'Press Add a passkey, and confirm it is you.',
          'Follow your browser, then give the passkey a name.',
        ],
        note: 'Your device keeps the passkey after the demo is reset. Delete it there when you are done.',
        link: { label: 'Open Security', to: '/app/account/security' },
      },
      {
        slug: 'turn-on-a-second-step',
        title: 'Turn on a second step',
        lead: 'After your password, the demo then asks for a code from an authenticator app.',
        steps: [
          'Open Security and find Two-factor.',
          'Scan the code with your app, and enter the six digits it shows.',
          'Keep the recovery codes somewhere safe. Each works once.',
        ],
        link: { label: 'Open Security', to: '/app/account/security' },
      },
      {
        slug: 'sign-out-a-device',
        title: 'Sign out a device',
        lead: 'Security lists everywhere you are signed in.',
        steps: [
          "Open Security and find Where you're signed in.",
          'Press Sign out beside a device, or Sign out everywhere else.',
        ],
        link: { label: 'Open Security', to: '/app/account/security' },
      },
    ],
  },
];

export const ARTICLES = TOPICS.flatMap(topic =>
  topic.articles.map(article => ({ article, topic }))
);

export const helpPath = ({ slug }: HelpArticle) => `/help/${slug}`;
