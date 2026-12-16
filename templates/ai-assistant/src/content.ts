/**
 * Everything the site says, in one place. Farbeam, its company, its
 * customers and their quotes are invented, and the addresses use the
 * .example domain kept for fiction. The live demo's conversation is in
 * `demo.ts`.
 */
import type { Feature } from './blocks/feature-grid';
import type { Figure } from './blocks/stats-band';
import type { Quote } from './blocks/testimonials';
import type { Question } from './blocks/faq';
import type { SiteLink } from './blocks/site-navbar';
import type { Wordmark } from './blocks/logo-row';
import type { CompareGroup, Plan } from './blocks/pricing';

export const PRODUCT = {
  name: 'Farbeam',
  company: 'Farbeam Labs',
  tagline:
    "An assistant that answers from your team's own docs, and shows where it found each answer.",
  email: 'hello@farbeam.example',
  sales: 'sales@farbeam.example',
  phone: '+1 (555) 014-0187',
  phoneHref: 'tel:+15550140187',
};

/** Where the site's buttons lead: the live demo, and the sign-up form at the foot of the home page. */
export const DEMO = '/#demo';
export const SIGN_UP = '/#get-started';

export const NAV: SiteLink[] = [
  { label: 'Demo', to: DEMO },
  { label: 'Features', to: '/#features' },
  { label: 'How it works', to: '/#how' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'FAQ', to: '/#faq' },
];

export const LOGOS: Wordmark[] = [
  { icon: 'ship', name: 'Saltmarsh Ferries' },
  { icon: 'mug-hot', name: 'Hollowbrook Tea' },
  { icon: 'school', name: 'Ravensby Schools' },
  { icon: 'cubes', name: 'Quarry & Kiln' },
  { icon: 'fish', name: 'Bluefin Freight' },
  { icon: 'bread-slice', name: 'Orchard Row Bakery' },
];

export const FEATURES: Feature[] = [
  {
    icon: 'file-circle-check',
    title: 'Answers with sources',
    text: 'Every answer links the doc and the page it came from, so anyone can check it in one click.',
  },
  {
    icon: 'pen-nib',
    title: 'Drafts in your voice',
    text: 'Replies, emails and plans written the way your team writes, learned from your own examples.',
  },
  {
    icon: 'hand',
    title: 'Asks before it acts',
    text: 'Farbeam shows exactly what it will send or change, then waits for your yes.',
  },
  {
    icon: 'user-shield',
    title: 'Private by default',
    text: 'Your docs and questions stay yours. Nothing you add is used to train any model.',
  },
  {
    icon: 'plug',
    title: 'Works where you do',
    text: 'Connect your drive, help desk and calendar, or drop in PDFs, sheets and slides.',
  },
  {
    icon: 'bolt',
    title: 'Streams as it writes',
    text: 'Answers appear as they are written, and you can stop one the moment it says enough.',
  },
];

export const FIGURES: Figure[] = [
  { icon: 'comments', value: '2.1M', label: 'questions answered last month' },
  {
    icon: 'thumbs-up',
    value: '9 in 10',
    label: 'answers rated helpful',
  },
  {
    icon: 'clock',
    value: '11 min',
    label: 'saved on each question, on average',
  },
  { icon: 'users', value: '4,000+', label: 'teams asking every day' },
];

export const QUOTES: Quote[] = [
  {
    quote:
      'Support used to answer the same returns question forty times a week. Now Farbeam does, and it links the policy, so customers trust the answer.',
    name: 'Ines Marlowe',
    role: 'Support lead, Saltmarsh Ferries',
  },
  {
    quote:
      'We added our whole handbook on a Friday. By Monday the new starters were asking Farbeam instead of me.',
    name: 'Dev Raman',
    role: 'Founder, Hollowbrook Tea',
  },
  {
    quote:
      'It shows its sources and it asks before it sends anything. That is what got it through our IT review in a week.',
    name: 'Oskar Lindqvist',
    role: 'IT manager, Ravensby Schools',
  },
];

/** The faces beside the hero's rating: a few of the customers, as initials. */
export const REVIEWERS = [
  { name: 'Ines Marlowe', color: 'primary' },
  { name: 'Dev Raman', color: 'success' },
  { name: 'Oskar Lindqvist', color: 'info' },
  { name: 'Amara Osei', color: 'danger' },
] as const;

export const QUESTIONS: Question[] = [
  {
    question: 'Does Farbeam train on our data?',
    answer:
      'No. Your docs and questions are used only to answer you, and never to train a model, ours or anyone else.',
  },
  {
    question: 'Which model does it use?',
    answer:
      'Farbeam picks a model for each question and runs it on servers we control. On Business, you choose the region.',
  },
  {
    question: 'Can it send emails or change things?',
    answer:
      'Only after you say yes. It shows exactly what it will send or change, and waits for you.',
  },
  {
    question: 'What if it does not know?',
    answer:
      'It says so, and shows which docs it looked in, rather than guessing.',
  },
  {
    question: 'What happens to what I type in the demo?',
    answer:
      'Nothing leaves your browser. The demo answers from a script, with no account, no key and no server.',
  },
  {
    question: 'Which files can it read?',
    answer:
      'PDFs, Word files, sheets, slides, Markdown and plain text, up to 10 MB each on Free, 50 MB on Team and 200 MB on Business.',
  },
];

export const BILLING_QUESTIONS: Question[] = [
  {
    question: 'Who counts as a person?',
    answer:
      'Anyone who can ask Farbeam in your workspace. People who only receive its emails are free.',
  },
  {
    question: 'Can I change plans later?',
    answer:
      'Yes, at any time. Moving up takes effect at once, and moving down at the end of your billing period.',
  },
  {
    question: 'Do unused questions roll over?',
    answer:
      'No. The Free plan resets its 100 questions on the first of each month. Paid plans have no limit.',
  },
  {
    question: 'Do schools and charities get a discount?',
    answer:
      'Yes, half off any paid plan. Write to us from your organization email and we will set it up.',
  },
];

export const PLANS: Plan[] = [
  {
    name: 'Free',
    icon: 'seedling',
    price: 0,
    unit: 'for good',
    note: 'No card, no time limit',
    blurb: 'For trying it with a few teammates.',
    features: [
      'Up to 3 people',
      '100 questions a month',
      '50 docs, 10 MB each',
      'Answers with sources',
      'The web app',
    ],
  },
  {
    name: 'Team',
    icon: 'users',
    price: 12,
    note: 'Free for 14 days, no card needed',
    blurb: 'For teams who ask it every day.',
    popular: true,
    features: [
      'Unlimited questions',
      '5,000 docs, 50 MB each',
      'Drive, help desk and calendar',
      'Approvals for emails and changes',
      'A shared library of answers',
      'Usage reports',
    ],
  },
  {
    name: 'Business',
    icon: 'building',
    price: 24,
    blurb: 'For companies with rules to follow.',
    features: [
      'Everything in Team',
      'Single sign-on',
      'An audit log of every action',
      'Choose where data is kept',
      'Your own approval rules',
      'A named support contact',
    ],
  },
];

export const COMPARE: CompareGroup[] = [
  {
    icon: 'gauge',
    title: 'Usage',
    rows: [
      { label: 'People', values: ['Up to 3', 'Unlimited', 'Unlimited'] },
      {
        label: 'Questions a month',
        values: ['100', 'Unlimited', 'Unlimited'],
      },
      { label: 'Docs', values: ['50', '5,000', 'Unlimited'] },
      { label: 'Largest file', values: ['10 MB', '50 MB', '200 MB'] },
    ],
  },
  {
    icon: 'layer-group',
    title: 'Features',
    rows: [
      { label: 'Answers with sources', values: [true, true, true] },
      { label: 'Connectors', values: [false, true, true] },
      { label: 'Approvals', values: [false, true, true] },
    ],
  },
  {
    icon: 'shield-halved',
    title: 'Security and support',
    rows: [
      { label: 'Single sign-on', values: [false, false, true] },
      { label: 'Audit log', values: [false, false, true] },
      { label: 'Data region', values: [false, false, true] },
      {
        label: 'Support',
        values: ['Email', 'Email and chat', 'A named contact'],
      },
    ],
  },
];
