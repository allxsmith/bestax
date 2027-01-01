/**
 * Otterholt Cabins' fall season, all of it made up: one fixed moment, Monday,
 * October 19, 2026, 09:00, with thirteen whole weeks behind it.
 */

export const WEEKS = 13;
export const DAYS = WEEKS * 7;
/** The first day of October, counted from July 20. */
export const OCTOBER = 73;
/** What a booking brings in, once the cabin's own costs are paid. */
export const PER_BOOKING = 140;
export const BUDGET = 32_000;
/** What October has left. */
export const LEFT = 12_000;
/** October 19 to 31. */
export const DAYS_LEFT = 13;

export type Kind = 'ads' | 'direct' | 'outside';

export const KINDS: Record<Kind, string> = {
  ads: 'Ads',
  direct: 'Guests and partners',
  outside: 'Boards and podcasts',
};

/** Something a campaign ran, from its first week to its last. */
export interface Piece {
  name: string;
  /** How much of the campaign's money it takes, against the others. */
  weight: number;
  from: number;
  to: number;
}

export interface Campaign {
  id: string;
  name: string;
  how: string;
  kind: Kind;
  /**
   * How it answers to money: the bookings a week it could never pass, and the
   * spend that brings half of them.
   */
  most: number;
  half: number;
  /** Its spend in a week. */
  spend: (week: number) => number;
  /** How well it works in a week, 1 as it was planned. */
  pull: (week: number) => number;
  /** How well to expect it to work from here. */
  pullNext: number;
  /** What the plan gives it for what's left of October, while it runs. */
  planned?: number;
  pieces: Piece[];
}

const between = (from: number, to: number, part: number) =>
  from + (to - from) * Math.min(1, Math.max(0, part));

const LAST = WEEKS - 1;

const piece = (
  name: string,
  weight: number,
  from: number,
  to = LAST
): Piece => ({ name, weight, from, to });

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'harvest-letters',
    name: 'Harvest Letters',
    how: 'Email to past guests',
    kind: 'direct',
    most: 62,
    half: 900,
    spend: () => 420,
    pull: week => between(0.85, 1.05, week / 12),
    pullNext: 1.05,
    planned: 800,
    pieces: [
      piece('The first fires are lit', 3, 0),
      piece('A cabin with your name in the book', 4, 2),
      piece('Two nights, midweek', 2, 0, 7),
    ],
  },
  {
    id: 'first-frost',
    name: 'First Frost',
    how: 'Search ads',
    kind: 'ads',
    most: 60,
    half: 2600,
    spend: () => 1850,
    pull: () => 1,
    pullNext: 1,
    planned: 3600,
    pieces: [
      piece('Cabins near the lake', 4, 0),
      piece('Fall weekend away', 3, 0),
      piece('Cabin with a stove', 3, 3),
      piece('Late rooms this week', 1, 0, 5),
    ],
  },
  {
    id: 'bring-the-dog',
    name: 'Bring the Dog',
    how: 'Social ads',
    kind: 'ads',
    most: 46,
    half: 1800,
    spend: week => between(850, 1350, week / 11),
    pull: week => between(0.6, 1.35, week / 11),
    pullNext: 1.35,
    planned: 2600,
    pieces: [
      piece('Muddy paws welcome', 3, 0),
      piece('He picked the bunk', 4, 4),
      piece('A towel by the door', 2, 6),
      piece('Good boy, good weekend', 2, 0, 5),
    ],
  },
  {
    id: 'slow-mornings',
    name: 'Slow Mornings',
    how: 'Video ads',
    kind: 'ads',
    most: 46,
    half: 2000,
    spend: week => 1650 + 450 * Math.sin(week * 1.7),
    pull: week => (week < 5 ? 1.3 : between(1.25, 0.5, (week - 4) / 7)),
    pullNext: 0.5,
    planned: 2300,
    pieces: [
      piece('Kettle on the stove', 4, 0),
      piece('Fog off the water', 3, 0),
      piece('Nobody set an alarm', 3, 2),
      piece('Wool socks', 2, 0, 6),
      piece('The second coffee', 2, 7),
    ],
  },
  {
    id: 'lakeside-boards',
    name: 'Lakeside Boards',
    how: 'Billboards on the valley road',
    kind: 'outside',
    most: 15,
    half: 2400,
    spend: week => (week < 1 ? 0 : 1100),
    pull: () => 1,
    pullNext: 1,
    planned: 1700,
    pieces: [
      piece('Northbound, by the bridge', 1, 1),
      piece('Southbound, by the mill', 1, 1),
    ],
  },
  {
    id: 'cabin-radio',
    name: 'Cabin Radio',
    how: 'Podcast reads',
    kind: 'outside',
    most: 18,
    half: 1500,
    spend: week => (week > 9 ? 0 : 640),
    pull: week => between(1.2, 0.8, week / 9),
    pullNext: 0.8,
    pieces: [
      piece('Read by the host', 3, 0, 9),
      piece('Our own thirty seconds', 2, 0, 6),
    ],
  },
  {
    id: 'come-back-soon',
    name: 'Come Back Soon',
    how: 'Postcards to past guests',
    kind: 'direct',
    most: 58,
    half: 1500,
    spend: week =>
      [0, 0, 1300, 160, 0, 0, 0, 1250, 180, 0, 0, 1150, 150][week] ?? 0,
    // The bookings come the week after the cards land.
    pull: week => ([3, 8, 12].includes(week) ? 1.9 : 1),
    pullNext: 0.75,
    planned: 200,
    pieces: [
      piece('The empty chair', 1, 2),
      piece('Your trail, last October', 1, 7),
    ],
  },
  {
    id: 'long-weekend',
    name: 'Long Weekend',
    how: 'Partner newsletters',
    kind: 'direct',
    most: 32,
    half: 900,
    spend: week => (week < 10 ? 0 : 520),
    pull: () => 1,
    pullNext: 1,
    planned: 800,
    pieces: [
      piece('Leave work at noon', 1, 10),
      piece('Stay for the Monday', 1, 10),
    ],
  },
];

export const campaignOf = (id: string | undefined) =>
  CAMPAIGNS.find(campaign => campaign.id === id);

const MONTHS = ['Jul', 'Aug', 'Sep', 'Oct'];

/** `Oct 18`, for a day counted from July 20. */
export function dateOf(day: number) {
  const date = new Date(Date.UTC(2026, 6, 20 + day));
  return `${MONTHS[date.getUTCMonth() - 6]} ${date.getUTCDate()}`;
}

/** `Oct 12 to Oct 18` */
export const weekOf = (week: number) =>
  `${dateOf(week * 7)} to ${dateOf(week * 7 + 6)}`;

/** A week in the address, by its Monday: `10-12`. */
export const weekToAddress = (week: number) =>
  new Date(Date.UTC(2026, 6, 20 + week * 7)).toISOString().slice(5, 10);

export function weekFromAddress(text: string | null) {
  const week = Array.from({ length: WEEKS }, (_, index) => index).find(
    index => weekToAddress(index) === text
  );
  return week ?? null;
}
