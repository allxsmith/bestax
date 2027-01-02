/**
 * The website of Skelderby Ferries and nine scans of it, made up. What they
 * found is among the findings every Skelderby dashboard shares.
 */
import {
  date,
  due,
  finding,
  service,
  team,
  teamOf,
} from '../blocks/skelderby-world';
import type { Finding, Key, Room, Scan, Scanner } from '../scanner.ts';
import { kept } from './kept.ts';

const KEYS: Key[] = [
  {
    id: 'customer',
    missing: 'No customer sign-in',
    give: 'A customer sign-in',
    why: 'Its test customer’s password was changed on Apr 9.',
    how: 'Booking can set a new one.',
  },
  {
    id: 'staff',
    missing: 'No staff sign-in',
    give: 'A staff sign-in',
    why: 'It had one for Apr 8 only.',
    how: 'Platform can lend it one that can look and not change.',
  },
  {
    id: 'card',
    missing: 'No way to pay',
    give: 'A test card',
    why: 'The pay step wants a card, and it has none.',
    how: 'Payments has cards for tests that take no money.',
  },
  {
    id: 'hour',
    missing: 'Out of time',
    give: 'One more hour',
    why: 'It has to stop at 5:00 AM.',
    how: 'Start it at 2:00 AM in place of 3:00 AM.',
    starts: '2:00 AM',
  },
];

/** A room whose pages all need the same keys. */
const room = (
  id: string,
  name: string,
  addresses: string,
  ...needs: string[]
): Room => ({
  id,
  name,
  pages: addresses.split(' ').map(address => ({ address, needs })),
});

const HELP = room(
  'help',
  'Help',
  '/help /help/pets /help/access /help/luggage /help/weather'
);
/** The scan gets to these last, and has run out of time by then. */
const HELP_LATE = room(
  'help',
  'Help',
  '/help/lost /help/write /help/search',
  'hour'
);

const ROOMS: Room[] = [
  room('home', 'Home', '/ /news'),
  room(
    'times',
    'Timetable',
    '/times /times/skelder-point /times/saltby /times/today /times/winter /times/changes'
  ),
  room('fares', 'Fares', '/fares /fares/cars /fares/groups'),
  { ...HELP, pages: [...HELP.pages, ...HELP_LATE.pages] },
  room('signin', 'Sign in', '/sign-in /join /reset /reset/sent'),
  room('pick', 'Pick a sailing', '/book /book/day /book/sailing'),
  room('who', 'Who’s coming', '/book/people /book/car /book/check'),
  room('pay', 'Pay', '/book/pay /book/pay/check /book/pay/no', 'card'),
  room('done', 'Booked', '/book/done /book/pass', 'card'),
  room(
    'trips',
    'Your trips',
    '/trips /trips/next /trips/one /trips/change /trips/past',
    'customer'
  ),
  room(
    'files',
    'Messages',
    '/messages /messages/one /messages/files',
    'customer'
  ),
  room(
    'you',
    'Your details',
    '/you /you/edit /you/people /you/leave',
    'customer'
  ),
  room('cards', 'Cards', '/you/cards /you/cards/add', 'customer'),
  room('back', 'Money back', '/refund /refund/why /refund/sent', 'customer'),
  room(
    'screens',
    'Screen editor',
    '/edit /edit/one /edit/all /edit/past',
    'staff'
  ),
  room(
    'cargo',
    'Freight desk',
    '/cargo /cargo/one /cargo/new /cargo/firms /cargo/print',
    'staff'
  ),
  room(
    'rota',
    'Rota',
    '/rota /rota/week /rota/one /rota/swap /rota/time-off /rota/boats',
    'staff'
  ),
];

/** Where each finding of the shared ones that a scan made is. */
const PLACES: Record<string, { room: string; page: string }> = {
  'F-115': { room: 'who', page: '/book/check' },
  'F-124': { room: 'trips', page: '/trips/one' },
  'F-131': { room: 'signin', page: '/reset' },
  'F-139': { room: 'files', page: '/messages/files' },
  'F-140': { room: 'times', page: '/times' },
  'F-145': { room: 'screens', page: '/edit' },
};

const FINDINGS: Finding[] = Object.entries(PLACES).map(([id, place]) => {
  const found = finding(id);
  return {
    ...place,
    id,
    title: found.title,
    severity: found.severity,
    host: service(found.service).host,
    wrong: found.wrong,
    touches: found.touches,
    fix: found.fix,
    done: found.done,
    team: team(teamOf(found)).name,
    hours: found.hours,
    found: date(found.found),
    due: due(found),
  };
});

/** What a scan with these keys saw: each fault that was there, on a page it could read. */
function sawOn(on: Date, keys: string[]) {
  return FINDINGS.filter(({ found, room: id, page }) => {
    const { needs } = ROOMS.find(one => one.id === id)!.pages.find(
      ({ address }) => address === page
    )!;
    return found <= on && needs.every(key => keys.includes(key));
  }).map(({ id }) => id);
}

const scan = (on: string, keys: string, note?: string): Scan => {
  const had = keys.split(' ').filter(Boolean);
  return { id: on, on: date(on), keys: had, saw: sawOn(date(on), had), note };
};

const SCANS: Scan[] = [
  scan('2027-04-11', '', 'The sign-in still doesn’t work'),
  scan('2027-04-10', '', 'The sign-in still doesn’t work'),
  scan('2027-04-09', '', 'The sign-in stopped working'),
  scan(
    '2027-04-08',
    'customer staff card',
    'Platform lent it a staff sign-in for the night'
  ),
  scan('2027-04-06', 'customer card'),
  scan('2027-03-29', 'customer card'),
  scan('2027-03-22', 'customer card', 'First night with a test card'),
  scan('2027-03-15', 'customer'),
  scan('2027-03-12', 'customer'),
];

/**
 * A word under this key in the browser's storage shows how the app copes with
 * a scanner that is `down` or `slow`, one so `new` it has no scan yet, or a
 * website that `moved` a page a finding is on, and those that need the hour.
 */
const MOOD = 'latchround-scanner';
const SLOW = 700;

function mood() {
  try {
    return localStorage.getItem(MOOD);
  } catch {
    return null;
  }
}

/**
 * Answers as a scanner over a network would: in its own time or not at all,
 * and with objects of its own each time.
 */
async function answer<T>(give: () => T): Promise<T> {
  const now = mood();
  if (now === 'slow') await new Promise(resolve => setTimeout(resolve, SLOW));
  if (now === 'down') throw new Error('The scanner is down');
  return structuredClone(give());
}

const MOVED = '/trips/one';
const withoutMoved = (one: Room): Room => ({
  ...one,
  pages: one.pages.filter(
    ({ address, needs }) => address !== MOVED && !needs.includes('hour')
  ),
});

const asked = kept('latchround-asked');

/** What you ask for stays in this browser, and nothing is scanned. */
export const mockScanner: Scanner = {
  rooms: () =>
    answer(() => (mood() === 'moved' ? ROOMS.map(withoutMoved) : ROOMS)),
  keys: () => answer(() => KEYS),
  scans: () => answer(() => (mood() === 'new' ? [] : SCANS)),
  findings: () => answer(() => FINDINGS),
  next: () =>
    answer(() => ({
      starts: '3:00 AM',
      isAsked: asked.read().includes('scan'),
    })),
  ask: isAsked => answer(() => asked.write(isAsked ? ['scan'] : [])),
};
