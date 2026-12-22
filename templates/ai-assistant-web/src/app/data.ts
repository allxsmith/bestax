// What the app's pages show beside the chats: one person's memories, their
// month of messages, their receipts and their team. Every name, address and
// figure is made up.

/** Something Skimstone remembers between chats, and the day it saved it. */
export interface Memory {
  id: string;
  text: string;
  saved: string;
}

export const MEMORIES: Memory[] = [
  { id: 'm1', text: 'Prefers metric units and 24-hour times', saved: 'Dec 18' },
  {
    id: 'm2',
    text: 'Lives with a partner; cooks vegetarian for two',
    saved: 'Dec 12',
  },
  {
    id: 'm3',
    text: 'Learning Spanish, around B1; likes drills with answers at the end',
    saved: 'Dec 3',
  },
  {
    id: 'm4',
    text: 'Works as a designer at Halyard Studio, a team of five',
    saved: 'Nov 28',
  },
];

/** Messages sent each day of December so far, by model. */
export const DAYS: {
  day: number;
  ripple: number;
  current: number;
  headwater: number;
}[] = [
  [4, 7, 1],
  [6, 10, 2],
  [3, 5, 1],
  [7, 12, 3],
  [9, 17, 4],
  [5, 8, 1],
  [2, 4, 0],
  [6, 11, 2],
  [8, 14, 3],
  [9, 15, 4],
  [4, 6, 1],
  [3, 5, 0],
  [7, 12, 2],
  [10, 19, 5],
  [8, 15, 3],
  [6, 9, 2],
  [7, 13, 3],
  [9, 18, 4],
  [5, 8, 2],
  [3, 5, 1],
].map(([ripple, current, headwater], i) => ({
  day: i + 1,
  ripple,
  current,
  headwater,
}));

/** Storage in use at the end of each month, in gigabytes. */
export const STORAGE = [
  { month: 'Jul', gb: 0.2 },
  { month: 'Aug', gb: 0.4 },
  { month: 'Sep', gb: 0.6 },
  { month: 'Oct', gb: 0.8 },
  { month: 'Nov', gb: 1.0 },
  { month: 'Dec', gb: 1.2 },
];

export interface Receipt {
  id: string;
  date: string;
  what: string;
  amount: number;
}

export const RECEIPTS: Receipt[] = [
  {
    id: 'SKM-2026-1220-0042',
    date: 'Dec 20, 2026',
    what: 'Plus, monthly',
    amount: 18,
  },
  {
    id: 'SKM-2026-1120-0038',
    date: 'Nov 20, 2026',
    what: 'Plus, monthly',
    amount: 18,
  },
  {
    id: 'SKM-2026-1020-0031',
    date: 'Oct 20, 2026',
    what: 'Plus, monthly',
    amount: 18,
  },
  {
    id: 'SKM-2026-0920-0027',
    date: 'Sep 20, 2026',
    what: 'Plus, monthly',
    amount: 18,
  },
  {
    id: 'SKM-2026-0820-0019',
    date: 'Aug 20, 2026',
    what: 'Free to Plus, part month',
    amount: 7,
  },
];

/** What was paid each month, in dollars, oldest first. */
export const SPEND = [
  { month: 'Jul', paid: 0 },
  { month: 'Aug', paid: 7 },
  { month: 'Sep', paid: 18 },
  { month: 'Oct', paid: 18 },
  { month: 'Nov', paid: 18 },
  { month: 'Dec', paid: 18 },
];

export type Role = 'Owner' | 'Admin' | 'Member';

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: string;
  /** Messages sent this month. */
  messages: number;
}

export const TEAM = { name: 'Halyard Studio', seats: 8 };

export const PEOPLE: Person[] = [
  {
    id: 'mo',
    name: 'Avery Okonjo',
    email: 'avery@halyard.example',
    role: 'Owner',
    active: 'Now',
    messages: 318,
  },
  {
    id: 'tw',
    name: 'Tomasz Wilde',
    email: 'tomasz@halyard.example',
    role: 'Admin',
    active: '2 h ago',
    messages: 264,
  },
  {
    id: 'ab',
    name: 'Adaeze Brandt',
    email: 'adaeze@halyard.example',
    role: 'Member',
    active: 'Yesterday',
    messages: 141,
  },
  {
    id: 'cf',
    name: 'Callum Ferreira',
    email: 'callum@halyard.example',
    role: 'Member',
    active: 'Dec 17',
    messages: 97,
  },
  {
    id: 'ys',
    name: 'Yuna Sato',
    email: 'yuna@halyard.example',
    role: 'Member',
    active: 'Dec 15',
    messages: 52,
  },
];

/** The languages the app is written in, by region, for the language picker. */
export const LANGUAGES = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      { value: 'en-GB', label: 'English (UK)' },
      { value: 'fr-FR', label: 'Français' },
      { value: 'de-DE', label: 'Deutsch' },
      { value: 'es-ES', label: 'Español' },
    ],
  },
  {
    value: 'americas',
    label: 'Americas',
    children: [
      { value: 'en-US', label: 'English (US)' },
      { value: 'es-MX', label: 'Español (México)' },
      { value: 'pt-BR', label: 'Português (Brasil)' },
    ],
  },
  {
    value: 'asia',
    label: 'Asia and the Pacific',
    children: [
      { value: 'ja-JP', label: '日本語' },
      { value: 'en-AU', label: 'English (Australia)' },
    ],
  },
];
