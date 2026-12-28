// The book the demo opens on: today as the front desk has it, a fuller or
// emptier day after it for three weeks, and what each client has had before.
// Every client is invented.
import { seeded } from '../blocks/live-data';
import { DAYS, TODAY, addDays, fromIso, iso } from './dates';
import { HOURS, PEOPLE, SERVICES, WORKS, serviceOf } from './salon';

export type Status = 'done' | 'chair' | 'here' | 'expected' | 'break';

export interface Visit {
  id: string;
  /** Who it's with, a person's id. */
  who: string;
  day: string;
  /** The half hour it starts on, counted from midnight, and how many it takes. */
  at: number;
  slots: number;
  status: Status;
  /** The client's id and the service's, neither of which a break has. */
  client?: string;
  service?: string;
  /** What a break is for. */
  what?: string;
  note?: string;
  /**
   * What was given with a booking under a known address by someone not signed
   * in, whose record it doesn't change: the name, and whether to remind them.
   */
  as?: string;
  remind?: boolean;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  note?: string;
}

const NAMES = [
  'Lorna Petheridge',
  'Ravi Sandhurst',
  'Delphine Oyelaran',
  'Theo Brackley',
  'Saskia Holloway',
  'Ottilie Marsh',
  'Kit Amberley',
  'Fenn Achebe',
  'Greta Solberg',
  'Amara Quist',
  'Jonas Pell',
  'Beatrix Lund',
  'Nell Farrow',
  'Priya Dunmore',
  'Hugo Westerby',
  'Cleo Varnham',
  'Magnus Ives',
  'Verity Stannard',
  'Edwin Carrow',
  'Isla Merriman',
  'Linnea Croft',
  'Wren Calloway',
  'Otis Fairweather',
  'Mabel Thorncroft',
  'Soren Applegarth',
  'Ivy Pemberley',
  'Desta Marlowe',
  'Anselm Birch',
  'Paloma Winterbourne',
  'Rufus Adeyemi',
  'Tilda Hargreave',
  'Emeka Strand',
  'Flora Quillfeather',
  'Bram Oduya',
  'Sunniva Peake',
];

const NOTES: Record<string, string> = {
  'saskia-holloway': 'Copper, 6.4 with a gold gloss. Sensitive scalp.',
  'greta-solberg': 'Coconut allergy.',
  'magnus-ives': 'Left shoulder first. Firm.',
  'linnea-croft': 'Curls, shoulder length.',
  'verity-stannard': 'Likes the table warm and the room quiet.',
};

export const clientId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * The regulars. The first two are the sign-in pages' demo accounts, whose
 * emails match, so each finds visits of their own under My visits.
 */
export const CLIENTS: Client[] = [
  {
    id: 'rosa-lindqvist',
    name: 'Rosa Lindqvist',
    email: 'rosa.lindqvist@example.com',
    phone: '(555) 014-2290',
    note: 'Trim the bangs short. Unscented products, please.',
  },
  {
    id: 'casey-miller',
    name: 'Casey Miller',
    email: 'demo@example.com',
    phone: '(555) 014-2204',
    note: 'Blow-dry with the round brush.',
  },
  ...NAMES.map((name, k) => ({
    id: clientId(name),
    name,
    email: `${name.split(' ')[0].toLowerCase()}@mailbox.example`,
    phone: `(555) 014-${String(4100 + k * 37)}`,
    note: NOTES[clientId(name)],
  })),
];

const NINE = 18;
type Row = [
  who: string,
  at: number,
  client: string | null,
  service: string,
  status: Status,
];

/** Today at 11:20 AM. Each line's time is counted in half hours from 9:00. */
const ROWS: Row[] = [
  ['maren', 0, 'lorna-petheridge', 'cut-and-finish', 'done'],
  ['maren', 2, 'ravi-sandhurst', 'short-cut', 'done'],
  ['maren', 4, 'delphine-oyelaran', 'cut-and-finish', 'chair'],
  ['maren', 7, null, 'Lunch', 'break'],
  ['maren', 9, 'theo-brackley', 'blowout', 'expected'],
  ['maren', 12, 'rosa-lindqvist', 'cut-and-finish', 'expected'],
  ['bastian', 1, 'saskia-holloway', 'full-color', 'chair'],
  ['bastian', 6, null, 'Lunch', 'break'],
  ['bastian', 8, 'ottilie-marsh', 'full-color', 'expected'],
  ['bastian', 15, 'kit-amberley', 'gloss', 'expected'],
  ['odalys', 0, 'fenn-achebe', 'blowout', 'done'],
  ['odalys', 2, 'greta-solberg', 'cut-and-finish', 'done'],
  ['odalys', 5, 'amara-quist', 'cut-and-finish', 'here'],
  ['odalys', 8, null, 'Lunch', 'break'],
  ['odalys', 10, 'jonas-pell', 'short-cut', 'expected'],
  ['odalys', 14, 'beatrix-lund', 'cut-and-finish', 'expected'],
  ['junia', 1, 'nell-farrow', 'fern-facial', 'done'],
  ['junia', 4, 'priya-dunmore', 'brow-shape', 'chair'],
  ['junia', 5, 'hugo-westerby', 'fern-facial', 'here'],
  ['junia', 8, null, 'Lunch', 'break'],
  ['junia', 11, 'cleo-varnham', 'fern-facial', 'expected'],
  ['cosmo', 0, 'magnus-ives', 'long-massage', 'done'],
  ['cosmo', 4, 'verity-stannard', 'warm-stone-massage', 'chair'],
  ['cosmo', 7, null, 'Lunch', 'break'],
  ['cosmo', 9, 'edwin-carrow', 'long-massage', 'expected'],
  ['cosmo', 14, 'isla-merriman', 'warm-stone-massage', 'expected'],
];

const today = (): Visit[] =>
  ROWS.map(([who, at, client, what, status]) => ({
    id: `${TODAY}-${who}-${at + NINE}`,
    who,
    day: TODAY,
    at: at + NINE,
    slots: client ? (serviceOf(what)?.slots ?? 1) : 1,
    status,
    ...(client ? { client, service: what } : { what }),
  }));

/** How full a day is, from tomorrow on: nearer days fill first. */
const FULL = [0.34, 0.24, 0.18, 0.12, 0.08, 0.05];

/** The visits already booked for the days to come, the same on every load. */
function toCome(): Visit[] {
  const next = seeded(2026);
  const visits: Visit[] = [];
  // Clients take turns, so nobody holds two visits on one day.
  let turn = 7;
  DAYS.slice(1).forEach((day, k) => {
    const on = fromIso(day).getDay();
    const hours = HOURS[on];
    if (!hours.open) return;
    const full = FULL[Math.min(k, FULL.length - 1)];
    PEOPLE.filter(person => WORKS[person.id].includes(on)).forEach(
      (person, j) => {
        const lunch = 24 + ((k + j) % 4);
        const add = (visit: Omit<Visit, 'id' | 'who' | 'day'>) =>
          visits.push({
            id: `${day}-${person.id}-${visit.at}`,
            who: person.id,
            day,
            ...visit,
          });
        const theirs = SERVICES.filter(service =>
          service.by.includes(person.id)
        );
        let at = hours.from;
        while (at < hours.to) {
          if (at === lunch) {
            add({ at, slots: 1, status: 'break', what: 'Lunch' });
            at += 1;
            continue;
          }
          const service = theirs[Math.floor(next() * theirs.length)];
          const end = at + service.slots;
          const fits = end <= (at < lunch ? lunch : hours.to);
          // A slot starts a visit less often than it's covered by one.
          if (fits && next() < full / (service.slots * 0.7 + 0.3)) {
            // The two demo accounts keep the visits given them by hand.
            const client = CLIENTS[2 + (turn++ % (CLIENTS.length - 2))];
            add({
              at,
              slots: service.slots,
              status: 'expected',
              client: client.id,
              service: service.id,
            });
            at = end;
          } else at += 1;
        }
      }
    );
  });
  // Casey's own next visit: a blowout with Odalys, on the first later day
  // she has the room for it.
  for (const day of DAYS.slice(2)) {
    const on = fromIso(day).getDay();
    const at = 20;
    if (!HOURS[on].open || !WORKS.odalys.includes(on)) continue;
    if (
      visits.some(
        visit =>
          visit.who === 'odalys' &&
          visit.day === day &&
          visit.at <= at &&
          at < visit.at + visit.slots
      )
    )
      continue;
    visits.push({
      id: `${day}-odalys-${at}`,
      who: 'odalys',
      day,
      at,
      slots: 1,
      status: 'expected',
      client: 'casey-miller',
      service: 'blowout',
    });
    break;
  }
  return visits;
}

export const openingBook = (): Visit[] => [...today(), ...toCome()];

export interface PastVisit {
  day: string;
  who: string;
  service: string;
}

const HISTORY: Record<string, [ago: number, who: string, service: string][]> = {
  'rosa-lindqvist': [
    [42, 'maren', 'cut-and-finish'],
    [84, 'cosmo', 'warm-stone-massage'],
    [126, 'maren', 'cut-and-finish'],
  ],
  'casey-miller': [
    [35, 'odalys', 'blowout'],
    [91, 'junia', 'fern-facial'],
  ],
};

/** What a client had before today, newest first. */
export function pastVisits(client: string): PastVisit[] {
  const k = CLIENTS.findIndex(each => each.id === client);
  if (k < 0) return [];
  const next = seeded(700 + k);
  const theirs =
    HISTORY[client] ??
    Array.from({ length: 1 + Math.floor(next() * 5) }, (_, n) => {
      const service = SERVICES[Math.floor(next() * SERVICES.length)];
      const who = service.by[Math.floor(next() * service.by.length)];
      return [24 + n * 38 + Math.floor(next() * 12), who, service.id] as const;
    });
  return theirs.map(([ago, who, service]) => {
    // Back to the last day the salon was open and they were in.
    let day = addDays(fromIso(TODAY), -ago);
    while (!HOURS[day.getDay()].open || !WORKS[who].includes(day.getDay()))
      day = addDays(day, -1);
    return { day: iso(day), who, service };
  });
}
