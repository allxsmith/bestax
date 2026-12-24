// The mock store: the salon's book, its hours, its clients and its gift
// cards, kept in the browser's localStorage so they last a reload and show
// in every tab, and nowhere else. Swap it for calls to your own API.
import { useSyncExternalStore } from 'react';
import { DAYS, NOW, TODAY, addDays, fromIso, iso } from './dates';
import {
  HOURS,
  WORKS,
  doers,
  type Opening,
  type Person,
  type Service,
} from './salon';
import {
  CLIENTS,
  clientId,
  openingBook,
  pastVisits,
  type Client,
  type PastVisit,
  type Status,
  type Visit,
} from './visits';

export interface GiftCard {
  code: string;
  left: number;
  to: string;
  from: string;
  /** Whose account it's on, a client's id. */
  client?: string;
  picture?: string;
  message?: string;
  sendOn?: string;
}

export interface Salon {
  /** The demo's day. Its visits are dated from it, so another day starts over. */
  today: string;
  visits: Visit[];
  hours: Opening[];
  works: Record<string, number[]>;
  clients: Client[];
  cards: GiftCard[];
  /** Clients who asked for no reminder. */
  quiet: string[];
  /** The visit this browser booked last. */
  last?: string;
}

const KEY = 'ribbonfern-salon';

const opening = (): Salon => ({
  today: TODAY,
  visits: openingBook(),
  hours: HOURS,
  works: WORKS,
  clients: CLIENTS,
  cards: [
    {
      code: 'RF-2204-7719',
      left: 40,
      to: 'Rosa',
      from: 'Beatrix',
      client: 'rosa-lindqvist',
    },
  ],
  quiet: [],
});

let value: Salon | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(listener => listener());

/** Whether the last save was refused, so this tab's copy is the newest. */
let refused = false;

/** Whether storage holds a later day's book than the one this tab opened on. */
const isLater = (saved: string | null) => {
  try {
    return saved !== null && (JSON.parse(saved) as Salon).today > TODAY;
  } catch {
    return false;
  }
};

const parse = (saved: string | null) => {
  const read = saved ? (JSON.parse(saved) as Salon) : undefined;
  return read?.today === TODAY ? read : opening();
};

export const salon = (): Salon => {
  if (value) return value;
  try {
    value = parse(localStorage.getItem(KEY));
  } catch {
    // Storage is blocked or what it holds is broken, so start fresh.
    value = opening();
  }
  return value;
};

/**
 * The book as it is in storage now, which another tab may have just changed.
 * The pages are told when it has, so one whose change is then refused shows
 * why, without waiting to hear of it from the browser.
 */
const fresh = (): Salon => {
  if (refused) return salon();
  try {
    const saved = localStorage.getItem(KEY);
    const read = saved ? parse(saved) : salon();
    if (JSON.stringify(read) !== JSON.stringify(salon())) {
      value = read;
      tell();
    }
  } catch {
    // Storage is blocked or broken, so this tab's own copy stands.
  }
  return salon();
};

function save(next: Salon) {
  value = next;
  try {
    // A tab left open overnight starts the new day rather than undoing it.
    if (isLater(localStorage.getItem(KEY))) {
      window.location.reload();
      return;
    }
    localStorage.setItem(KEY, JSON.stringify(next));
    refused = false;
  } catch {
    refused = true;
    // Storage is blocked: the pages keep the book until they're closed.
  }
  tell();
}

const change = (part: Partial<Salon>) => save({ ...fresh(), ...part });

// A booking made in one tab shows in the others. It listens on every page,
// so one that shows no visits doesn't keep an old copy of the book.
window.addEventListener('storage', event => {
  if (event.key !== KEY && event.key !== null) return;
  if (isLater(event.newValue)) {
    window.location.reload();
    return;
  }
  refused = false;
  value = undefined;
  tell();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSalon = () => useSyncExternalStore(subscribe, salon, salon);
export const resetSalon = () => save(opening());

// Reading the book.

/** The hours a day keeps, or null when the salon is closed. */
export const hoursOn = (book: Salon, day: string) => {
  const hours = book.hours[fromIso(day).getDay()];
  return hours.open ? hours : null;
};

export const isIn = (book: Salon, who: string, day: string) =>
  hoursOn(book, day) !== null &&
  (book.works[who] ?? []).includes(fromIso(day).getDay());

export const visitsOf = (book: Salon, who: string, day: string) =>
  book.visits
    .filter(visit => visit.who === who && visit.day === day)
    .sort((a, b) => a.at - b.at);

/** Whether a person can take this many half hours from `at` on, leaving out a visit being moved. */
export function isFree(
  book: Salon,
  who: string,
  day: string,
  at: number,
  slots: number,
  not?: string
) {
  const hours = hoursOn(book, day);
  return (
    hours !== null &&
    isIn(book, who, day) &&
    (day > TODAY || (day === TODAY && at >= NOW)) &&
    at >= hours.from &&
    at + slots <= hours.to &&
    !book.visits.some(
      visit =>
        visit.who === who &&
        visit.day === day &&
        visit.id !== not &&
        visit.at < at + slots &&
        at < visit.at + visit.slots
    )
  );
}

export interface Slot {
  at: number;
  open: boolean;
}

/**
 * The times a visit of this length could start on a day, each open or taken.
 * One that has passed, or that would run past closing, isn't among them.
 */
export function slotsOn(
  book: Salon,
  who: string,
  day: string,
  slots: number,
  not?: string
): Slot[] {
  const hours = hoursOn(book, day);
  if (!hours || !isIn(book, who, day)) return [];
  const list: Slot[] = [];
  for (let at = hours.from; at + slots <= hours.to; at++)
    if (day !== TODAY || at >= NOW)
      list.push({ at, open: isFree(book, who, day, at, slots, not) });
  return list;
}

export const openOn = (
  book: Salon,
  people: Person[],
  day: string,
  slots: number
) =>
  people.reduce(
    (sum, person) =>
      sum +
      slotsOn(book, person.id, day, slots).filter(slot => slot.open).length,
    0
  );

export interface Opened {
  who: string;
  day: string;
  at: number;
}

/** The first time any of these people can take a visit of this length. */
export function firstOpen(
  book: Salon,
  people: Person[],
  slots: number
): Opened | undefined {
  for (const day of DAYS) {
    let best: Opened | undefined;
    for (const person of people) {
      const slot = slotsOn(book, person.id, day, slots).find(each => each.open);
      if (slot && (!best || slot.at < best.at))
        best = { who: person.id, day, at: slot.at };
    }
    if (best) return best;
  }
  return undefined;
}

export const firstFor = (book: Salon, service: Service) =>
  firstOpen(book, doers(service), service.slots);

export const clientOf = (book: Salon, id: string | undefined) =>
  book.clients.find(client => client.id === id);

export const byEmail = (book: Salon, email: string) =>
  book.clients.find(
    client => client.email.toLowerCase() === email.trim().toLowerCase()
  );

/** Whether a time is two hours away or more: time to move, cancel or be reminded. */
export const inTime = ({ day, at }: { day: string; at: number }) =>
  day > TODAY || (day === TODAY && at - 4 >= NOW);

/** Whether a visit can still be moved or canceled online: until two hours before. */
export const canChange = (visit: Visit) =>
  visit.status === 'expected' && inTime(visit);

/** Whether the salon will email a reminder of a visit. */
export const isReminded = (book: Salon, visit: Visit) =>
  visit.remind ?? !book.quiet.includes(visit.client ?? '');

/** What a client has had, newest first: the ones done today, then the salon's records. */
export const historyOf = (book: Salon, client: string): PastVisit[] => [
  ...book.visits
    .filter(visit => visit.client === client && visit.status === 'done')
    .sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at)
    .map(({ day, who, service }) => ({ day, who, service: service ?? '' })),
  ...pastVisits(client),
];

// Changing it.

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

interface Details {
  name: string;
  email: string;
  phone: string;
}

/** A new client's record, under an id no one else has. */
function newClient(details: Details, clients: Client[]): Client {
  const base = clientId(details.name) || 'client';
  let id = base;
  for (let n = 2; clients.some(client => client.id === id); n++)
    id = `${base}-${n}`;
  return { id, ...details };
}

/** Books a visit, or answers null when someone else took the time first. */
export function book(
  visit: {
    who: string;
    day: string;
    at: number;
    service: Service;
    note?: string;
  },
  client: string | (Details & { reminder: boolean }),
  {
    mine = false,
    signedIn = false,
  }: {
    /** Booked on the site, so the next page shows it. */
    mine?: boolean;
    /** By the client themselves, who may change what the salon has on them. */
    signedIn?: boolean;
  } = {}
): Visit | null {
  const now = fresh();
  const { who, day, at, service, note } = visit;
  if (!isFree(now, who, day, at, service.slots)) return null;
  let { clients, quiet } = now;
  let id: string;
  let said = note;
  let given: Pick<Visit, 'as' | 'remind'> = {};
  if (typeof client === 'string') id = client;
  else {
    const { reminder, ...details } = client;
    const known = details.email ? byEmail(now, details.email) : undefined;
    id = known?.id ?? '';
    if (!known) {
      const added = newClient(details, clients);
      id = added.id;
      clients = [...clients, added];
    } else if (signedIn)
      clients = clients.map(each =>
        each.id === id
          ? { ...each, name: details.name, phone: details.phone }
          : each
      );
    else {
      // Anyone can type an address, so the record stays as it is, and the
      // desk is told of a name or a number that differs from it.
      given = { as: details.name, remind: reminder };
      if (details.phone !== known.phone || details.name !== known.name)
        said = [note, `Booked as ${details.name}, ${details.phone}.`]
          .filter(Boolean)
          .join(' ');
    }
    if (!known || signedIn)
      quiet = reminder
        ? quiet.filter(each => each !== id)
        : [...new Set([...quiet, id])];
  }
  const added: Visit = {
    id: newId(),
    who,
    day,
    at,
    slots: service.slots,
    status: 'expected',
    client: id,
    service: service.id,
    ...(said ? { note: said } : {}),
    ...given,
  };
  change({
    visits: [...now.visits, added],
    clients,
    quiet,
    ...(mine ? { last: added.id } : {}),
  });
  return added;
}

/** Moves a visit, or answers false when the time has gone or the visit has started. */
export function moveVisit(id: string, to: Opened) {
  const now = fresh();
  const visit = now.visits.find(each => each.id === id);
  if (visit?.status !== 'expected') return false;
  if (!isFree(now, to.who, to.day, to.at, visit.slots, id)) return false;
  change({
    visits: now.visits.map(each =>
      each.id === id ? { ...each, ...to } : each
    ),
  });
  return true;
}

/** Takes a visit or a break off the book, or answers false when the visit has started. */
export function removeVisit(id: string) {
  const { visits } = fresh();
  const visit = visits.find(each => each.id === id);
  if (visit && visit.status !== 'expected' && visit.status !== 'break')
    return false;
  change({ visits: visits.filter(each => each.id !== id) });
  return true;
}

/** Whether it's too late for a client to change a visit, as the book is now. */
const isLate = (id: string) => {
  const visit = fresh().visits.find(each => each.id === id);
  return visit !== undefined && !canChange(visit);
};

/** Moves a visit for its client: as `moveVisit`, and false once it's too late to do online. */
export const moveOwnVisit = (id: string, to: Opened) =>
  !isLate(id) && moveVisit(id, to);

/** Cancels a visit for its client, or answers false once it's too late to do online. */
export const cancelOwnVisit = (id: string) => !isLate(id) && removeVisit(id);

/** Takes a visit on a step, or answers false when it isn't at `from` any more. */
export function setStatus(id: string, from: Status, to: Status) {
  const { visits } = fresh();
  if (visits.find(each => each.id === id)?.status !== from) return false;
  change({
    visits: visits.map(visit =>
      visit.id === id ? { ...visit, status: to } : visit
    ),
  });
  return true;
}

/** Blocks a break, on this day or on every day left of its week, where it fits. */
export function blockBreak(
  { who, day, at }: Opened,
  slots: number,
  what: string,
  week: boolean
) {
  const now = fresh();
  const days = [day];
  if (week)
    for (
      let next = addDays(fromIso(day), 1);
      next.getDay() !== 0 && iso(next) <= DAYS[DAYS.length - 1];
      next = addDays(next, 1)
    )
      days.push(iso(next));
  const added = days
    .filter(each => isFree(now, who, each, at, slots))
    .map((each): Visit => ({
      id: newId(),
      who,
      day: each,
      at,
      slots,
      status: 'break',
      what,
    }));
  change({ visits: [...now.visits, ...added] });
  return added.length;
}

export const setNote = (id: string, note: string) =>
  change({
    clients: fresh().clients.map(client =>
      client.id === id ? { ...client, note: note.trim() || undefined } : client
    ),
  });

export function setReminder(id: string, on: boolean) {
  const { quiet, visits } = fresh();
  change({
    // The switch is for every visit, one booked signed out too.
    visits: visits.map(visit =>
      visit.client === id ? { ...visit, remind: undefined } : visit
    ),
    quiet: on
      ? quiet.filter(each => each !== id)
      : [...new Set([...quiet, id])],
  });
}

export const setHours = (hours: Opening[], works: Record<string, number[]>) =>
  change({ hours, works });

export function addCard(card: Omit<GiftCard, 'code'>) {
  const { cards } = fresh();
  const part = () => String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  let code = '';
  do code = `RF-${part()}-${part()}`;
  while (cards.some(each => each.code === code));
  const added = { ...card, code };
  change({ cards: [...cards, added] });
  return added;
}
