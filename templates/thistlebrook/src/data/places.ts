// Thistlebrook's branches and ATMs, in Ashcombe Ford, a town that doesn't
// exist. A place's x and y are its spot on the drawn map, in percent.
import { TODAY } from './seed';

export const SERVICES = [
  { id: 'deposit', name: 'Deposits' },
  { id: 'step-free', name: 'Step-free' },
  { id: 'drive', name: 'Drive-up' },
  { id: 'coins', name: 'Coin counter' },
  { id: 'notary', name: 'Notary' },
  { id: 'boxes', name: 'Safe deposit boxes' },
] as const;

export type ServiceId = (typeof SERVICES)[number]['id'];

/** An opening and a closing hour, 0 to 24, or null for a day it's shut. */
type Day = [from: number, to: number] | null;

export interface Place {
  id: string;
  kind: 'branch' | 'atm';
  name: string;
  street: string;
  hood: string;
  /** Sunday first. */
  hours: Day[];
  hoursText: string;
  services: ServiceId[];
  /** Miles from the middle of town. */
  miles: number;
  x: number;
  y: number;
}

const BRANCH_WEEK: Day[] = [
  null,
  [9, 17],
  [9, 17],
  [9, 17],
  [9, 17],
  [9, 17],
  [9, 13],
];
const always: Day[] = Array.from({ length: 7 }, () => [0, 24]);
const daily = (from: number, to: number): Day[] =>
  Array.from({ length: 7 }, () => [from, to]);

const BRANCH_TEXT = 'Mon to Fri 9 AM to 5 PM, Sat 9 AM to 1 PM';

export const PLACES: Place[] = [
  {
    id: 'main-street',
    kind: 'branch',
    name: 'Main Street branch',
    street: '12 Main Street',
    hood: 'Copper Weir',
    hours: BRANCH_WEEK,
    hoursText: BRANCH_TEXT,
    services: ['deposit', 'step-free', 'coins', 'notary', 'boxes'],
    miles: 0.3,
    x: 47,
    y: 36,
  },
  {
    id: 'mill-lane',
    kind: 'atm',
    name: 'Marrow & Vine Market',
    street: '31 Mill Lane',
    hood: 'Copper Weir',
    hours: always,
    hoursText: 'Open day and night',
    services: ['deposit', 'step-free'],
    miles: 0.4,
    x: 36,
    y: 24,
  },
  {
    id: 'cobble-lane',
    kind: 'atm',
    name: 'Cobble Lane Books',
    street: '9 Cobble Lane',
    hood: 'Copper Weir',
    hours: daily(10, 20),
    hoursText: 'Every day 10 AM to 8 PM',
    services: ['step-free'],
    miles: 0.5,
    x: 40,
    y: 52,
  },
  {
    id: 'tinplate',
    kind: 'atm',
    name: 'Tinplate Coffee',
    street: '3 Bridge Street',
    hood: 'Copper Weir',
    hours: daily(7, 18),
    hoursText: 'Every day 7 AM to 6 PM',
    services: [],
    miles: 0.6,
    x: 27,
    y: 40,
  },
  {
    id: 'bellows',
    kind: 'atm',
    name: 'Bellows Cinema',
    street: '77 Station Road',
    hood: 'Larkmere',
    hours: daily(12, 23),
    hoursText: 'Every day noon to 11 PM',
    services: ['step-free'],
    miles: 0.9,
    x: 66,
    y: 42,
  },
  {
    id: 'larkmere',
    kind: 'branch',
    name: 'Larkmere branch',
    street: '204 Orchard Avenue',
    hood: 'Larkmere',
    hours: BRANCH_WEEK,
    hoursText: BRANCH_TEXT,
    services: ['deposit', 'step-free', 'drive', 'notary'],
    miles: 1.1,
    x: 74,
    y: 24,
  },
  {
    id: 'quarter-mile',
    kind: 'atm',
    name: 'Quarter Mile Gym',
    street: '18 Orchard Avenue',
    hood: 'Larkmere',
    hours: daily(5, 22),
    hoursText: 'Every day 5 AM to 10 PM',
    services: ['deposit', 'step-free'],
    miles: 1.2,
    x: 86,
    y: 34,
  },
  {
    id: 'station',
    kind: 'atm',
    name: 'Ashcombe Ford station',
    street: '90 Station Road',
    hood: 'Larkmere',
    hours: always,
    hoursText: 'Open day and night',
    services: ['deposit', 'step-free', 'drive'],
    miles: 1.3,
    x: 84,
    y: 52,
  },
  {
    id: 'tannery',
    kind: 'branch',
    name: 'Tannery Reach branch',
    street: '8 Wharf Road',
    hood: 'Tannery Reach',
    // The small branch, shut on Wednesdays, which the demo's today is.
    hours: BRANCH_WEEK.map((day, k) => (k === 3 ? null : day)),
    hoursText: 'Mon, Tue, Thu, Fri 9 AM to 5 PM, Sat 9 AM to 1 PM',
    services: ['deposit', 'step-free', 'coins'],
    miles: 1.6,
    x: 62,
    y: 72,
  },
  {
    id: 'ferry-steps',
    kind: 'atm',
    name: 'Ferry Steps',
    street: '1 Wharf Road',
    hood: 'Tannery Reach',
    hours: always,
    hoursText: 'Open day and night',
    services: ['step-free'],
    miles: 1.7,
    x: 74,
    y: 80,
  },
];

export const HOODS = [
  { name: 'Copper Weir', x: 32, y: 10 },
  { name: 'Larkmere', x: 72, y: 10 },
  { name: 'Tannery Reach', x: 80, y: 66 },
];

/** The demo's now: ten in the morning on its today. */
const NOW = { day: new Date(`${TODAY}T12:00:00Z`).getUTCDay(), hour: 10 };

const clock = (hour: number) =>
  hour === 12
    ? 'noon'
    : `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? 'AM' : 'PM'}`;

/** Whether a place is open at the demo's now, and the words for it. */
export function openNow({ hours }: Place): { open: boolean; text: string } {
  const today = hours[NOW.day];
  if (!today) return { open: false, text: 'Closed today' };
  const [from, to] = today;
  if (to - from === 24) return { open: true, text: 'Open 24 hours' };
  if (NOW.hour < from) return { open: false, text: `Opens at ${clock(from)}` };
  if (NOW.hour >= to) return { open: false, text: 'Closed for the day' };
  return { open: true, text: `Open until ${clock(to)}` };
}

export interface PlaceQuery {
  text: string;
  kind: string;
  service: string;
  open: boolean;
}

/** The places that match, nearest first. */
export function findPlaces({ text, kind, service, open }: PlaceQuery): Place[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return PLACES.filter(place => {
    const said = `${place.name} ${place.street} ${place.hood}`.toLowerCase();
    return (
      words.every(word => said.includes(word)) &&
      (kind === 'all' || place.kind === kind) &&
      (service === 'any' || place.services.some(id => id === service)) &&
      (!open || openNow(place).open)
    );
  }).sort((a, b) => a.miles - b.miles);
}
