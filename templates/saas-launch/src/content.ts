/**
 * Everything the site says, in one place. Stargauge, its customers and
 * their quotes are invented, and the addresses use the .example domain kept
 * for fiction.
 */
import type { Feature } from './blocks/feature-grid';
import type { Figure } from './blocks/stats-band';
import type { Quote } from './blocks/testimonials';
import type { Question } from './blocks/faq';
import type { SiteLink } from './blocks/site-navbar';
import type { Wordmark } from './blocks/logo-row';
import type { CompareGroup, Plan } from './blocks/pricing';

export const PRODUCT = {
  name: 'Stargauge',
  company: 'Stargauge Labs',
  tagline:
    'Cookie-free website analytics for teams who would rather know their numbers than their visitors.',
  email: 'hello@stargauge.example',
  sales: 'sales@stargauge.example',
  phone: '+1 (555) 014-0142',
  phoneHref: 'tel:+15550140142',
};

export const NAV: SiteLink[] = [
  { label: 'Features', to: '/features' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Customers', to: '/#customers' },
  { label: 'FAQ', to: '/#faq' },
];

export const FEATURES: Feature[] = [
  {
    icon: 'cookie-bite',
    title: 'Cookie-free by design',
    text: 'No cookies, no fingerprinting and no personal data, so most sites can drop the consent banner.',
  },
  {
    icon: 'bolt',
    title: 'A live dashboard',
    text: 'See who is on your site right now and what brought them, updated every few seconds.',
  },
  {
    icon: 'filter',
    title: 'Goals and funnels',
    text: 'Count sign-ups, purchases and downloads, and see the step where people give up.',
  },
  {
    icon: 'envelope-open-text',
    title: 'A Monday email',
    text: 'A short report of what changed last week, so nobody has to remember to log in.',
  },
  {
    icon: 'share-nodes',
    title: 'Shared dashboards',
    text: 'Send a client a private link, or make your numbers public with one switch.',
  },
  {
    icon: 'feather',
    title: 'A tiny script',
    text: 'Under 2 KB and served close to every visitor, so counting never slows a page down.',
  },
];

export const MORE_FEATURES: Feature[] = [
  {
    icon: 'bullhorn',
    title: 'Campaigns',
    text: 'See which campaign, source and medium brought each visit.',
  },
  {
    icon: 'user-group',
    title: 'Team roles',
    text: 'Owners, editors and viewers, with access per site.',
  },
  {
    icon: 'earth-americas',
    title: 'Countries and devices',
    text: 'Where your visitors are, and what they read on.',
  },
  {
    icon: 'hand-pointer',
    title: 'Custom events',
    text: 'Count any click or form with one line of script.',
  },
  {
    icon: 'bell',
    title: 'Spike alerts',
    text: 'An email when traffic jumps or falls off a cliff.',
  },
  {
    icon: 'key',
    title: 'Single sign-on',
    text: 'Sign in through your company directory on Business.',
  },
];

export const LOGOS: Wordmark[] = [
  { icon: 'book-open', name: 'Fernhill Books' },
  { icon: 'kiwi-bird', name: 'Kestrel Works' },
  { icon: 'leaf', name: 'Moss & Main' },
  { icon: 'lightbulb', name: 'Paper Lantern' },
  { icon: 'water', name: 'Driftwood Co.' },
  { icon: 'compass', name: 'Northcurve' },
];

export const FIGURES: Figure[] = [
  { icon: 'feather', value: '2 KB', label: 'of script, and that is all' },
  { icon: 'users', value: '9,000+', label: 'teams counting with us' },
  {
    icon: 'chart-line',
    value: '41 billion',
    label: 'pageviews counted last year',
  },
  { icon: 'cookie-bite', value: '0', label: 'cookies set, ever' },
];

export const QUOTES: Quote[] = [
  {
    quote:
      'We dropped our cookie banner the week we switched. Sign-ups went up, and nobody misses the old reports.',
    name: 'Priya Raman',
    role: 'Head of growth, Fernhill Books',
  },
  {
    quote:
      'Stargauge is the first analytics tool our whole team opens. The Monday email alone is worth the price.',
    name: 'Marcus Ode',
    role: 'Founder, Kestrel Works',
  },
  {
    quote:
      'Setting up a funnel took ten minutes, and on day one it showed us the step that lost half our trials.',
    name: 'Lena Fischer',
    role: 'Product lead, Paper Lantern',
  },
];

export const PLANS: Plan[] = [
  {
    name: 'Starter',
    icon: 'seedling',
    monthly: 9,
    blurb: 'For a personal site or a side project.',
    features: [
      '10k pageviews a month',
      '3 sites',
      '1 year of history',
      'Goals',
      'The Monday email',
    ],
  },
  {
    name: 'Growth',
    icon: 'rocket',
    monthly: 29,
    blurb: 'For growing teams and busy sites.',
    popular: true,
    features: [
      '100k pageviews a month',
      '25 sites',
      '3 years of history',
      'Funnels and custom events',
      'Shared dashboards',
      '5 team members',
    ],
  },
  {
    name: 'Business',
    icon: 'building',
    monthly: 79,
    blurb: 'For companies with many sites and teams.',
    features: [
      '1M pageviews a month',
      'Unlimited sites',
      'Unlimited history',
      'Single sign-on and audit log',
      'Priority support',
      'Unlimited team members',
    ],
  },
];

export const COMPARE: CompareGroup[] = [
  {
    icon: 'gauge',
    title: 'Usage',
    rows: [
      { label: 'Pageviews a month', values: ['10k', '100k', '1M'] },
      { label: 'Sites', values: ['3', '25', 'Unlimited'] },
      { label: 'History kept', values: ['1 year', '3 years', 'Unlimited'] },
      { label: 'Team members', values: ['1', '5', 'Unlimited'] },
    ],
  },
  {
    icon: 'layer-group',
    title: 'Features',
    rows: [
      { label: 'Live dashboard', values: [true, true, true] },
      { label: 'Goals', values: [true, true, true] },
      { label: 'Funnels and custom events', values: [false, true, true] },
      { label: 'Shared and public dashboards', values: [false, true, true] },
      { label: 'Stats API', values: [false, true, true] },
    ],
  },
  {
    icon: 'shield-halved',
    title: 'Support and security',
    rows: [
      { label: 'Email support', values: [true, true, true] },
      { label: 'Priority support', values: [false, false, true] },
      { label: 'Single sign-on', values: [false, false, true] },
      { label: 'Audit log', values: [false, false, true] },
    ],
  },
];

/** The pageview steps on the pricing page's slider. */
export const PAGEVIEWS: { label: string; views: number }[] = [
  { label: '10k', views: 10_000 },
  { label: '50k', views: 50_000 },
  { label: '100k', views: 100_000 },
  { label: '500k', views: 500_000 },
  { label: '1M', views: 1_000_000 },
  { label: '5M', views: 5_000_000 },
  { label: '10M', views: 10_000_000 },
];

/** The pageviews each plan's price covers. */
export const INCLUDED: Record<string, number> = {
  Starter: 10_000,
  Growth: 100_000,
  Business: 1_000_000,
};

/**
 * What a plan costs at a month's pageviews: its price up to what it
 * includes, and past that, more by the square root of how far past, so the
 * price rises with traffic but each extra visit costs less.
 */
export const priceScale = (views: number) => (plan: Plan) =>
  Math.max(1, Math.sqrt(views / (INCLUDED[plan.name] ?? views)));

export const QUESTIONS: Question[] = [
  {
    question: 'Do I still need a cookie banner?',
    answer:
      'Stargauge sets no cookies and keeps no personal data, so it needs no consent on most sites. Your other tools may still need one.',
  },
  {
    question: 'How long does setup take?',
    answer:
      'Paste one script tag into your site. Most people see their first visitor within five minutes.',
  },
  {
    question: 'Can I bring my old numbers?',
    answer:
      'Yes. Import a CSV export from your current tool and your history sits beside the new numbers.',
  },
  {
    question: 'What happens when the trial ends?',
    answer:
      'Pick a plan, or do nothing and your account pauses. We never charge a card you did not give us.',
  },
  {
    question: 'What if I go over my pageviews?',
    answer:
      'We keep counting and never cut you off. If you stay over for two months, we suggest the next plan.',
  },
  {
    question: 'Where is my data kept?',
    answer:
      'On servers in the EU that we run ourselves, encrypted at rest, and never sold or shared.',
  },
];

export const BILLING_QUESTIONS: Question[] = [
  {
    question: 'Is there really no card needed for the trial?',
    answer:
      'None. You get 30 days of Growth for free, and we ask how you want to pay only when you pick a plan.',
  },
  {
    question: 'Can I change plans later?',
    answer:
      'Any time. Moving up takes effect at once and we charge the difference; moving down starts at your next bill.',
  },
  {
    question: 'Do you offer discounts?',
    answer:
      'Yearly billing gives you two months free. Charities and schools get half off any plan; write to us.',
  },
  {
    question: 'How do I cancel?',
    answer:
      'One button in your account settings. Your dashboard stays readable until the end of the period you paid for.',
  },
];

/** A month of a bookshop's visitors, for the product preview's chart. */
export const VISITORS = [
  32, 35, 31, 38, 42, 40, 45, 43, 48, 52, 49, 55, 58, 54, 60, 63, 59, 66, 70,
  68, 74, 71, 78, 82, 79, 85, 88, 84, 92, 96,
].map((hundreds, i) => ({
  day: i < 15 ? `Nov ${16 + i}` : `Dec ${i - 14}`,
  visitors: hundreds * 40,
}));
