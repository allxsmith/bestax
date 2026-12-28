// The help center: six topics, each a few questions. An answer says what the
// demo does, not what a real broker would.
import type { SearchEntry } from '../blocks/site-search';

export interface HelpTopic {
  slug: string;
  icon: string;
  title: string;
  text: string;
  questions: { question: string; answer: string }[];
}

export const TOPICS: HelpTopic[] = [
  {
    slug: 'opening-an-account',
    icon: 'user-plus',
    title: 'Opening an account',
    text: 'What you fill in, and what the demo keeps.',
    questions: [
      {
        question: 'What do I need?',
        answer:
          "A name, an email address and a minute. Make them up if you like, since nobody checks who you are. You're never asked for a Social Security number or a bank login.",
      },
      {
        question: 'Where do my answers go?',
        answer:
          'Nowhere. They stay in the browser tab until you finish, and the account you open is kept in this browser only.',
      },
      {
        question: 'What happens to the account that was here?',
        answer:
          "Sign out first, and then opening one takes its place. Reset the data, in the app's sidebar, brings the first one back.",
      },
      {
        question: 'Can I just look around?',
        answer:
          'Yes. The sign-in page lists demo accounts, and the first one has shares, trades and a card already.',
      },
    ],
  },
  {
    slug: 'buying-and-selling',
    icon: 'arrow-right-arrow-left',
    title: 'Buying and selling',
    text: 'Dollars or shares, now or at a price you set.',
    questions: [
      {
        question: 'Can I buy part of a share?',
        answer:
          'Yes, down to four decimal places. Type an amount in dollars and the ticket works out the shares.',
      },
      {
        question: 'How do I set a price?',
        answer:
          "On a stock's ticket, change At the price now to At a price I set. A buy fills when the price falls to yours, and a sale when it rises to it.",
      },
      {
        question: 'Why is some of my money set aside?',
        answer:
          'An order that waits holds what it needs: the dollars for a buy, the shares for a sale. Cancel it on the Activity page and they are free again.',
      },
      {
        question: "Why hasn't my order filled?",
        answer:
          "The price hasn't got there, or the app was closed. The clock behind the prices runs in the page, so an order only fills while the app is open.",
      },
      {
        question: 'What does a trade cost?',
        answer:
          'Nothing, on any plan. A fund has a yearly cost of its own, which is on its page and on the funds page.',
      },
    ],
  },
  {
    slug: 'moving-money',
    icon: 'building-columns',
    title: 'Moving money',
    text: 'Demo dollars in and out, once or every month.',
    questions: [
      {
        question: 'How do I add demo dollars?',
        answer:
          'On the Transfers page, pick Money in and an amount. It lands at once, though a real transfer would take days.',
      },
      {
        question: 'Can it happen every month?',
        answer:
          'Yes. Pick Every month and a day. If the market is shut on that day, it moves on the next one it opens.',
      },
      {
        question: 'How do I stop a monthly transfer?',
        answer: 'Press Stop beside it on the Transfers page.',
      },
      {
        question: "Why can't I move all of it out?",
        answer:
          'What a waiting order has set aside stays until it fills or you cancel it.',
      },
      {
        question: 'Why does moving money out ask for my password?',
        answer:
          "To be sure it's you, and not somebody at a screen you left open. The check covers the next five minutes, and a passkey does it too.",
      },
    ],
  },
  {
    slug: 'the-card',
    icon: 'credit-card',
    title: 'The card',
    text: 'What it plants, and how to stop it.',
    questions: [
      {
        question: 'How do the rewards work?',
        answer:
          '1.5% of each purchase buys shares in a company or fund you pick, the day the purchase posts.',
      },
      {
        question: 'Can I change what it buys?',
        answer:
          'Any time, on the Card page. A new pick counts from the next purchase on.',
      },
      {
        question: "I can't find my card. What now?",
        answer:
          "Freeze it with the switch on the Card page, and unfreeze it the same way when it turns up. If it doesn't, press Replace there. The old number stops at once, and the new card has one of its own. The virtual card freezes and unfreezes with it, but keeps working when you replace it.",
      },
      {
        question: 'My card is damaged.',
        answer:
          "Press Replace on the Card page and pick It's damaged. The new card has the same number.",
      },
      {
        question: 'Can I limit what it spends?',
        answer:
          'Yes, with Edit limits on the Card page: so much a month, so much a purchase, and kinds of purchase to turn down. They count the virtual card too. The card is only a drawing, so the page shows what a limit would do.',
      },
      {
        question: 'What is the virtual card?',
        answer:
          "A second number for the same card, to type in online. Press Show the virtual card on the Card page and confirm it's you. The number shows for a minute.",
      },
      {
        question: "I'm going to another country. What now?",
        answer:
          'Press Travel on the Card page, and say where and when. The card works there on those days, even if you turn down other countries.',
      },
      {
        question: 'Can I buy something with it?',
        answer: "No. It's a drawing of a card, and its number opens nothing.",
      },
    ],
  },
  {
    slug: 'tax-documents',
    icon: 'file-invoice-dollar',
    title: 'Tax documents',
    text: "What each one lists, and when it's final.",
    questions: [
      {
        question: 'What is there?',
        answer:
          'For each year, the sales and what they had cost, the dividends, and the shares the card bought. Each saves as a CSV.',
      },
      {
        question: 'What does So far mean?',
        answer:
          "The year is still open, so the figures can change. They're final once the market opens in the next one.",
      },
      {
        question: 'Can I file these?',
        answer:
          'No. The figures are invented, none of them is a tax form, and no tax office would take them.',
      },
    ],
  },
  {
    slug: 'security',
    icon: 'shield-halved',
    title: 'Security',
    text: 'Signing in, passkeys and closing the account.',
    questions: [
      {
        question: 'How do I add a passkey?',
        answer:
          'On the Security page in the app. After that, your phone or computer can sign you in without the password.',
      },
      {
        question: 'I forgot my password.',
        answer:
          'Use the link on the sign-in page. No email is sent, so the demo shows you what it would have said.',
      },
      {
        question: 'How do I close my account?',
        answer:
          'With Delete account, at the foot of the Security page. It removes your sign-in from this browser, which is the only place it was.',
      },
      {
        question: 'Will Oakfurrow ever call me?',
        answer:
          "No. There's no Oakfurrow to call. If somebody rings and says they're from a broker, hang up and call the number on the broker's own site.",
      },
    ],
  },
];

export const topicOf = (slug: string | undefined) =>
  TOPICS.find(topic => topic.slug === slug);

/** A question's place on its topic's page. */
export const idOf = (question: string) =>
  question
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Every answer, for the search. */
export const ANSWERS: SearchEntry[] = TOPICS.flatMap(
  ({ slug, title, icon, questions }) =>
    questions.map(({ question, answer }) => ({
      to: `/help/${slug}#${idOf(question)}`,
      title: question,
      group: title,
      keywords: [title],
      icon,
      body: answer,
    }))
);
