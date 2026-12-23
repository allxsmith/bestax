/**
 * The line, in this tab. A real site keeps it on a server, which answers
 * these same questions, so swap each function for a request. Whoever joins
 * here is in it until the tab is closed.
 */
import { fromToday } from './blocks/countdown';
import type { JoinAnswer } from './blocks/waitlist';

export interface Spot {
  email: string;
  /** The end of the link they share. Anyone may see it, so it says nothing of them. */
  invite: string;
  /**
   * The end of their spot's address, which shows their email. Only they get
   * it, by email, so it can't be worked out from the invite.
   */
  key: string;
  place: number;
  /** How many friends have joined by their link, and how far that moved them. */
  friends: number;
  moved: number;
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

/** Whether a wave's invites have gone out. */
export const hasOpened = (wave: number) =>
  Date.now() >= opensOn(wave).getTime();

/** The wave a place in line is in. */
export const waveOf = (place: number) =>
  WAVE.next + Math.floor((place - 1) / WAVE.size);

/** The first wave whose invites haven't gone out. */
export function nextWave() {
  let wave = WAVE.next;
  while (hasOpened(wave)) wave += 1;
  return wave;
}

/** The first place in that wave. Those before it have their invites. */
const front = () => (nextWave() - WAVE.next) * WAVE.size + 1;

/** The place more friends would move a spot to. A place invited stays put. */
export function placeAfter({ place, friends }: Spot, more: number) {
  const counted = Math.min(more, MOST_FRIENDS - friends);
  return Math.min(place, Math.max(front(), place - counted * PLACES_A_FRIEND));
}

/** How many places the next friend moves a spot up. */
export const nextGain = (spot: Spot) => spot.place - placeAfter(spot, 1);

/** Whole days until a moment. */
export const daysUntil = (date: Date) =>
  Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY));

/** Someone already in line, whose spot the demo shows. */
export const ANA: Spot = {
  email: 'ana@example.com',
  invite: '7f3a9c2e',
  key: 'k7x2-9qmd-41vt',
  place: 112,
  friends: 2,
  moved: 120,
  isConfirmed: true,
};

/** Where the tab keeps the line, so loading a page again finds it as it was. */
const KEPT = 'tapewright-line';

interface Kept {
  spots: Spot[];
  people: number;
  last: number;
  latest?: string;
}

function read(): Kept | undefined {
  try {
    const kept = JSON.parse(
      sessionStorage.getItem(KEPT) ?? 'null'
    ) as Kept | null;
    return Array.isArray(kept?.spots) ? kept : undefined;
  } catch {
    // Storage is blocked, so the line starts again with the page.
    return undefined;
  }
}

const kept = read();
const line = new Map<string, Spot>(
  (kept?.spots ?? [ANA]).map(spot => [spot.email, spot])
);
let people = kept?.people ?? 412;
/** The last place in line. */
let last = kept?.last ?? people;
let latest = kept?.latest;

/** Keeps the line for the tab, after each change to it. */
function keep() {
  const now: Kept = { spots: [...line.values()], people, last, latest };
  try {
    sessionStorage.setItem(KEPT, JSON.stringify(now));
  } catch {
    // Storage is blocked, so the line lasts as long as the page.
  }
}

/** How many are in line. */
export const inLine = () => people;

/** The place whoever joins now gets, in a wave still to come. */
export const nextPlace = () => Math.max(last + 1, front());

/** Answers after a moment, as a server does. */
const later = () => new Promise(done => setTimeout(done, 500));

/** A code nobody can guess, in hex. */
const code = (bytes: number) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');

/** Moves everyone the page knows, from one place to before another. */
function shift(from: number, before: number, by: number) {
  for (const spot of line.values())
    if (spot.place >= from && spot.place < before)
      line.set(spot.email, { ...spot, place: spot.place + by });
}

/** Moves up whoever shared an invite, past those they overtake. */
function credit(invite: string) {
  const friend = holderOf(invite);
  if (!friend || friend.friends >= MOST_FRIENDS) return;
  const place = placeAfter(friend, 1);
  shift(place, friend.place, 1);
  line.set(friend.email, {
    ...friend,
    place,
    friends: friend.friends + 1,
    moved: friend.moved + friend.place - place,
  });
}

/** Adds an address at the end, by a friend's invite when it came with one. */
export async function join(
  address: string,
  invite?: string
): Promise<JoinAnswer> {
  await later();
  const email = address.toLowerCase();
  if (line.has(email)) return 'already';
  people += 1;
  last = nextPlace();
  line.set(email, {
    email,
    invite: code(4),
    key: code(12),
    place: last,
    friends: 0,
    moved: 0,
    isConfirmed: false,
  });
  if (invite) credit(invite);
  latest = email;
  keep();
  return 'joined';
}

/** The spot of whoever joined last in this tab. */
export const latestSpot = () =>
  latest === undefined ? undefined : line.get(latest);

/** That spot, or the sample's while the sample is still in line. */
export const demoSpot = () => latestSpot() ?? line.get(ANA.email);

/** The spot an invite moves up. */
export const holderOf = (invite: string) =>
  [...line.values()].find(spot => spot.invite === invite);

export const spotFor = (key: string) =>
  [...line.values()].find(spot => spot.key === key);

/** Checks the code from the email. */
export async function confirm(spot: Spot, typed: string) {
  await later();
  const held = line.get(spot.email);
  if (typed !== DEMO_CODE || held?.key !== spot.key) return false;
  line.set(spot.email, { ...held, isConfirmed: true });
  keep();
  return true;
}

/** Emails a link to a spot. It says nothing about who is in line. */
export async function sendSpot() {
  await later();
}

export async function leave(address: string) {
  await later();
  const email = address.toLowerCase();
  const spot = line.get(email);
  if (spot) {
    line.delete(email);
    people -= 1;
    // Those behind move up, unless the place already had its invite.
    if (spot.place >= front()) {
      shift(spot.place, last + 1, -1);
      last -= 1;
    }
  }
  if (latest === email) latest = undefined;
  keep();
}
