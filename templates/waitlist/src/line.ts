/**
 * The line, in this tab. A real site keeps it on a server, which answers
 * these same questions, so swap each function for a request. Whoever joins
 * here is in it until the page is loaded again.
 */
import { fromToday } from './blocks/countdown';
import type { JoinAnswer } from './blocks/waitlist';

export interface Spot {
  email: string;
  /** The end of their invite link and of the address of their spot. */
  key: string;
  place: number;
  /** How many friends have joined by their link. */
  friends: number;
  isConfirmed: boolean;
}

export const WAVE = {
  /** The wave the countdown waits for. */
  next: 3,
  /** Invites in each wave, and seats in the whole beta. */
  size: 250,
  seats: 2000,
};

/** How many places each friend moves you up, and how many friends count. */
export const PLACES_A_FRIEND = 60;
export const MOST_FRIENDS = 3;

/** The code the demo's email would hold. */
export const DEMO_CODE = '246810';

/**
 * When the next wave opens: 5 PM UTC, twelve days from the day the page is
 * opened, so the demo always has time to count. Put your own date here:
 * `new Date('2027-03-03T17:00:00Z')`.
 */
export const OPENS = fromToday({ days: 12 });
OPENS.setUTCHours(17, 0, 0, 0);

const DAY = 86_400_000;

/** The day a later wave opens, two weeks after the one before it. */
export const opensOn = (wave: number) =>
  new Date(OPENS.getTime() + (wave - WAVE.next) * 14 * DAY);

/** The wave a place in line is in. */
export const waveOf = (place: number) =>
  WAVE.next + Math.floor((place - 1) / WAVE.size);

/** Whole days until a moment. */
export const daysUntil = (date: Date) =>
  Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY));

/** Someone already in line, whose spot the demo shows. */
export const ANA: Spot = {
  email: 'ana@example.com',
  key: 'ana-7f3a',
  place: 112,
  friends: 2,
  isConfirmed: true,
};

const line = new Map<string, Spot>([[ANA.email, ANA]]);
let length = 412;
let latest: string | undefined;

/** How many are in line. */
export const inLine = () => length;

/** Answers after a moment, as a server does. */
const later = () => new Promise(done => setTimeout(done, 500));

export async function join(address: string): Promise<JoinAnswer> {
  await later();
  const email = address.toLowerCase();
  if (line.has(email)) return 'already';
  length += 1;
  const name = email.split('@')[0].replace(/[^a-z0-9]+/g, '-');
  line.set(email, {
    email,
    key: `${name}-${(length * 7919).toString(16).slice(-4)}`,
    place: length,
    friends: 0,
    isConfirmed: false,
  });
  latest = email;
  return 'joined';
}

/** The spot of whoever joined last in this tab. */
export const latestSpot = () =>
  latest === undefined ? undefined : line.get(latest);

export const spotFor = (key: string) =>
  [...line.values()].find(spot => spot.key === key);

/** Checks the code from the email. */
export async function confirm(spot: Spot, code: string) {
  await later();
  if (code !== DEMO_CODE) return false;
  line.set(spot.email, { ...spot, isConfirmed: true });
  return true;
}

/** Emails a link to a spot. It says nothing about who is in line. */
export async function sendSpot() {
  await later();
}

export async function leave(address: string) {
  await later();
  const email = address.toLowerCase();
  if (line.delete(email)) length -= 1;
  if (latest === email) latest = undefined;
}
