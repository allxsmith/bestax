// The help center's topics and answers, about the demo as it works.

export const TOPICS = [
  { id: 'accounts', name: 'Accounts', icon: 'building-columns' },
  { id: 'money', name: 'Money in and out', icon: 'right-left' },
  { id: 'cards', name: 'Cards', icon: 'credit-card' },
  { id: 'security', name: 'Security', icon: 'shield-halved' },
] as const;

export type TopicId = (typeof TOPICS)[number]['id'];

export interface Answer {
  topic: TopicId;
  question: string;
  answer: string;
  /** Where to do what the answer says. */
  link?: { label: string; to: string };
}

export const ANSWERS: Answer[] = [
  {
    topic: 'accounts',
    question: 'What does an account cost?',
    answer:
      'Nothing to open and nothing to keep. The few things that do cost money are on one list.',
    link: { label: 'See every fee', to: '/rates#fees' },
  },
  {
    topic: 'accounts',
    question: 'How do I open one?',
    answer:
      'Sign up with an email address. The demo keeps the account in your browser, and it asks for no identity number of any kind.',
    link: { label: 'Open an account', to: '/sign-up' },
  },
  {
    topic: 'accounts',
    question: 'What happens if I go under zero?',
    answer:
      "By $25 or less, nothing at all. A payment that would take you further is declined, and we don't charge for that either.",
  },
  {
    topic: 'accounts',
    question: 'When is interest paid?',
    answer:
      'We work it out every day, on what the account holds at midnight, and pay it in on the last day of the month.',
    link: { label: 'See the rates', to: '/rates' },
  },
  {
    topic: 'money',
    question: 'Where can I get cash for free?',
    answer:
      "At any Thistlebrook branch or ATM. Another bank's machine costs $2.50.",
    link: { label: 'Find one near you', to: '/branches' },
  },
  {
    topic: 'money',
    question: 'How do I pay cash in?',
    answer:
      'At a branch, or at an ATM that takes deposits. The finder can show only those.',
    link: { label: 'ATMs that take deposits', to: '/branches?service=deposit' },
  },
  {
    topic: 'money',
    question: 'Can my card be paid by itself?',
    answer:
      'Yes. Autopay pays the whole statement, the minimum or a set amount, on the due date or three days before.',
    link: { label: 'Set up autopay', to: '/app/cards/autopay' },
  },
  {
    topic: 'money',
    question: 'Where are my statements?',
    answer:
      'In the app, under Statements, back to July. Each one shows where the month went.',
    link: { label: 'Open statements', to: '/app/statements' },
  },
  {
    topic: 'cards',
    question: 'I lost my card. What now?',
    answer:
      "Freeze it in the app, which takes one tap. If it doesn't turn up, replace it: the old number stops working at once and a new card is on its way.",
    link: { label: 'Open card controls', to: '/app/cards' },
  },
  {
    topic: 'cards',
    question: 'Why was my card declined?',
    answer:
      'Most often it is frozen, over a limit you set, or used somewhere you turned off, such as an ATM. All three are in the card controls.',
    link: { label: 'Check the controls', to: '/app/cards' },
  },
  {
    topic: 'cards',
    question: "Do I have to say I'm traveling?",
    answer:
      "It helps. Tell us the countries and the days, and charges from there won't look strange to us.",
    link: { label: 'Add a travel notice', to: '/app/cards' },
  },
  {
    topic: 'cards',
    question: 'Which card should I pick?',
    answer:
      'Everyday for most things, Travel if you spend on trips, and Starter to build credit. The comparison shows them side by side.',
    link: { label: 'Compare the cards', to: '/card#compare' },
  },
  {
    topic: 'security',
    question: "Someone called and said they're from the bank",
    answer:
      'Hang up. We never call to ask for a password, a code or a card number, and we never ask you to move money to keep it safe. Then open the app and look at your payments.',
    link: { label: "What we'll never do", to: '/security#scams' },
  },
  {
    topic: 'security',
    question: 'How do I set up a passkey?',
    answer:
      'In the app, under Security. You sign in with your face, a fingerprint or your screen lock from then on.',
    link: { label: 'Open security', to: '/app/account/security' },
  },
  {
    topic: 'security',
    question: "Why do you ask that it's me again?",
    answer:
      "Showing a card number is the kind of thing a thief with your phone would try first, so it always asks, even when you're signed in.",
  },
];

/** The answers under a topic, or all of them, that hold every word typed. */
export function findAnswers(text: string, topic: string): Answer[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return ANSWERS.filter(({ topic: under, question, answer }) => {
    const said = `${question} ${answer}`.toLowerCase();
    return (
      (topic === 'all' || under === topic) &&
      words.every(word => said.includes(word))
    );
  });
}
