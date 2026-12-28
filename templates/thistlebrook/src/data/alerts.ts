// What the bank tells a customer about, and how. Each alert goes out in the
// app, by email or by text, and some have a figure of their own to set.
import type { Tone } from '../blocks/fintech-kit';
import { dollars } from '../blocks/fintech-kit';

export const WAYS = [
  { id: 'app', name: 'App', by: 'in the app' },
  { id: 'email', name: 'Email', by: 'by email' },
  { id: 'text', name: 'Text', by: 'by text' },
] as const;

export type Way = (typeof WAYS)[number]['id'];
export type AlertId =
  | 'low'
  | 'in'
  | 'big'
  | 'charge'
  | 'abroad'
  | 'declined'
  | 'bill'
  | 'budget'
  | 'device';

export interface AlertRule {
  on: Record<Way, boolean>;
  /** The figure it goes by, for one that has one. */
  at: number | null;
}

export type AlertRules = Record<AlertId, AlertRule>;

/** What an alert's figure can be: an amount of money, or one of a few. */
export type Figures =
  | { kind: 'money'; label: string; most: number }
  | {
      kind: 'pick';
      label: string;
      picks: { value: number; words: string }[];
    };

export interface AlertInfo {
  id: AlertId;
  title: string;
  /** When it goes out, with its figure. */
  when: (at: number) => string;
  figure?: Figures;
  /** A way that can't be turned off. */
  always?: Way;
}

export const ALERT_GROUPS: {
  title: string;
  icon: string;
  alerts: AlertInfo[];
}[] = [
  {
    title: 'Money',
    icon: 'building-columns',
    alerts: [
      {
        id: 'low',
        title: 'Low balance',
        when: at => `Checking goes under ${dollars(at)}`,
        figure: { kind: 'money', label: 'Under', most: 10000 },
      },
      {
        id: 'in',
        title: 'Money in',
        when: at => `A deposit of ${dollars(at)} or more`,
        figure: { kind: 'money', label: 'This much or more', most: 10000 },
      },
      {
        id: 'big',
        title: 'Big payment',
        when: at => `Anything over ${dollars(at)} leaves`,
        figure: { kind: 'money', label: 'Over', most: 10000 },
      },
    ],
  },
  {
    title: 'Cards',
    icon: 'credit-card',
    alerts: [
      {
        id: 'charge',
        title: 'Card charge',
        when: at => `A charge of ${dollars(at)} or more`,
        figure: { kind: 'money', label: 'This much or more', most: 7000 },
      },
      {
        id: 'abroad',
        title: 'Used abroad',
        when: () => 'A charge in another country',
      },
      {
        id: 'declined',
        title: 'Card declined',
        when: () => 'With the reason why',
      },
    ],
  },
  {
    title: 'Bills and budgets',
    icon: 'calendar-check',
    alerts: [
      {
        id: 'bill',
        title: 'Bill due',
        when: at => (at === 1 ? 'The day before' : `${at} days before`),
        figure: {
          kind: 'pick',
          label: 'How long before',
          picks: [
            { value: 1, words: 'The day before' },
            { value: 3, words: '3 days before' },
            { value: 7, words: '7 days before' },
          ],
        },
      },
      {
        id: 'budget',
        title: 'Budget nearly gone',
        when: at => `At ${at}% of its limit`,
        figure: {
          kind: 'pick',
          label: 'How much of it',
          picks: [75, 80, 90, 95].map(value => ({
            value,
            words: `${value}% of its limit`,
          })),
        },
      },
    ],
  },
  {
    title: 'Security',
    icon: 'shield-halved',
    alerts: [
      {
        id: 'device',
        title: 'New device',
        when: () => 'Someone signs in as you',
        always: 'app',
      },
    ],
  },
];

export const ALERTS = ALERT_GROUPS.flatMap(({ alerts }) => alerts);

const rule = (ways: Way[], at: number | null = null): AlertRule => ({
  on: {
    app: ways.includes('app'),
    email: ways.includes('email'),
    text: ways.includes('text'),
  },
  at,
});

export const seedAlerts = (): AlertRules => ({
  low: rule(['app', 'email'], 500),
  in: rule(['app'], 100),
  big: rule(['app', 'email', 'text'], 1000),
  charge: rule(['app'], 50),
  abroad: rule(['app', 'text']),
  declined: rule(['app']),
  bill: rule(['app', 'email'], 3),
  budget: rule(['app'], 90),
  device: rule(['app', 'email', 'text']),
});

/** Whether a figure is one its alert takes: whole, and in its range. */
export const takes = (figure: Figures, at: number) =>
  figure.kind === 'pick'
    ? figure.picks.some(({ value }) => value === at)
    : Number.isInteger(at) && at >= 1 && at <= figure.most;

/** Something the bank has told the customer. */
export interface Notice {
  id: string;
  icon: string;
  color: Exclude<Tone, 'link'>;
  text: string;
  when: string;
  unread: boolean;
}
