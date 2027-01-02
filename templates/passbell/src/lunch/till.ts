// What the till keeps for itself: the bills, what's rung up and not sent, what
// was paid and given back, and the count of the drawer.
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { billOf } from './bills';
import { kitchen, linesSchema, type Lunch } from './kitchen';
import { isSame, type Line } from './menu';
import {
  FIRST_COUNT,
  FIRST_GIVEN_BACK,
  FIRST_TABS,
  TABLES,
  type GivenBack,
  type How,
  type Split,
  type Tab,
} from './opening';
import { keptStore } from './store';

/** Money taken for a bill, by whom if it was shared. */
export interface Taken {
  id: string;
  tab: string;
  cents: number;
  how: How;
  at: number;
  person?: number;
  /** It paid all that was owed just then. */
  isLast?: boolean;
}

export interface Count {
  coins: Readonly<Record<string, number>>;
  note: string;
  savedAt?: number;
}

export interface Till {
  /** Whose order is on the till. */
  at: string;
  tabs: readonly Tab[];
  taken: readonly Taken[];
  givenBack: readonly GivenBack[];
  count: Count;
}

export const FIRST_TILL: Till = {
  at: 'table-7',
  tabs: FIRST_TABS,
  taken: [],
  givenBack: FIRST_GIVEN_BACK,
  count: { coins: FIRST_COUNT, note: '' },
};
export const MOST_PEOPLE = 8;

const how = z.enum(['cash', 'card']);
const whole = z.number().int().min(0);
const schema = z.object({
  at: z.string(),
  tabs: z.array(
    z.object({
      id: z.string(),
      place: z.string(),
      name: z.string(),
      people: whole.min(1).max(MOST_PEOPLE),
      draft: linesSchema,
      discount: z.string(),
      wantsToPay: z.boolean(),
      split: z
        .object({
          isEven: z.boolean(),
          whose: z.record(z.string(), whole),
        })
        .optional(),
    })
  ),
  taken: z.array(
    z.object({
      id: z.string(),
      tab: z.string(),
      cents: whole,
      how,
      at: whole,
      person: whole.optional(),
      isLast: z.boolean().optional(),
    })
  ),
  givenBack: z.array(
    z.object({
      id: z.string(),
      what: z.string(),
      why: z.string(),
      cents: whole,
      at: whole,
      how,
    })
  ),
  count: z.object({
    coins: z.record(z.string(), whole),
    note: z.string(),
    savedAt: whole.optional(),
  }),
});

const store = keptStore<Till>('passbell-till', schema, FIRST_TILL);
const change = (next: Partial<Till>) =>
  store.write({ ...store.read(), ...next });
const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Both halves of the lunch room, as they are now. */
export function useLunch(): Room {
  const till = useSyncExternalStore(store.subscribe, store.read);
  const lunch = useSyncExternalStore(kitchen.subscribe, kitchen.read);
  const all = { ...till, ...lunch };
  // An order to go that's paid and gone leaves the till at a table.
  return { ...all, at: isPlace(all, till.at) ? till.at : 'table-1' };
}
export type Room = Till & Lunch;
const room = (): Room => ({ ...store.read(), ...kitchen.read() });

export const isTable = (place: string) => {
  const number = Number(/^table-([1-9]\d?)$/.exec(place)?.[1]);
  return number <= TABLES;
};

const openTabs = ({ tabs, orders, taken }: Room) =>
  tabs.filter(tab => !billOf(tab, orders, taken).isClosed);

/** Whether there's such a table, or such an order to go. */
export const isPlace = (now: Room, place: string) =>
  isTable(place) || openTabs(now).some(tab => tab.place === place);

/** The bill open at a place, or the one a free table would have. */
export function tabAt(now: Room, place: string): Tab {
  return (
    openTabs(now).find(tab => tab.place === place) ?? {
      id: '',
      place,
      name: place.replace(/^table-/, 'Table '),
      people: 1,
      draft: [],
      discount: 'none',
      wantsToPay: false,
    }
  );
}

/** Changes a place's bill, and opens one if there's none. */
function changeTab(place: string, next: (tab: Tab) => Partial<Tab>) {
  const { tabs } = store.read();
  const tab = tabAt(room(), place);
  const id = tab.id || newId();
  const changed = { ...tab, ...next(tab), id };
  change({
    at: place,
    tabs: tab.id
      ? tabs.map(each => (each.id === id ? changed : each))
      : [...tabs, changed],
  });
  return changed;
}

/** Opens an order to go, and gives back its place. */
export function openToGo(name: string) {
  const places = new Set(store.read().tabs.map(tab => tab.place));
  const plain =
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'nobody';
  // A name can come twice in a lunch.
  const first = `to-go-${plain}`;
  let place = first;
  for (let more = 2; places.has(place); more += 1) place = `${first}-${more}`;
  changeTab(place, () => ({ name: `To go, ${name}` }));
  return place;
}

export const goTo = (place: string) => {
  if (store.read().at !== place) change({ at: place });
};
export const setPeople = (place: string, people: number) =>
  changeTab(place, () => ({ people }));
/** There's none to give once something is paid: that's money to give back. */
export const setDiscount = (place: string, discount: string) => {
  const now = room();
  if (billOf(tabAt(now, place), now.orders, now.taken).paid) return;
  changeTab(place, () => ({ discount }));
};
export const setSplit = (place: string, split: Split) =>
  changeTab(place, () => ({ split }));

/** Adds a line, or one more of the same. With an id, it takes that line's place. */
export const ring = (place: string, line: Omit<Line, 'id'> & { id?: string }) =>
  changeTab(place, ({ draft }) => {
    const added: Line = { ...line, id: line.id ?? newId() };
    const others = draft.filter(({ id }) => id !== added.id);
    const same = others.find(each => isSame(each, added));
    if (same)
      return {
        draft: others.map(each =>
          each === same ? { ...each, count: each.count + added.count } : each
        ),
      };
    return {
      draft: draft.some(({ id }) => id === added.id)
        ? draft.map(each => (each.id === added.id ? added : each))
        : [...draft, added],
    };
  });
export const takeOff = (place: string, id: string) =>
  changeTab(place, tab => {
    const draft = tab.draft.filter(line => line.id !== id);
    const isEmpty =
      !draft.length && room().orders.every(({ tab: of }) => of !== tab.id);
    // Whoever sits down next isn't given these people's discount.
    return isEmpty ? { draft, discount: 'none', split: undefined } : { draft };
  });
/** Takes off an order to go that nothing was ever put on. */
export function cancelOrder(place: string) {
  const now = room();
  const { id } = tabAt(now, place);
  if (billOf(tabAt(now, place), now.orders, now.taken).lines.length) return;
  change({ tabs: now.tabs.filter(tab => tab.id !== id) });
}

/** Sends what's rung up. Nothing comes back when the kitchen hasn't enough. */
export function sendOrder(place: string) {
  const { id, name, draft } = tabAt(room(), place);
  const order = kitchen.send({ tab: id, name, lines: draft });
  if (order) changeTab(place, () => ({ draft: [] }));
  return order;
}

export const addTaken = (added: Omit<Taken, 'id' | 'at' | 'isLast'>) => {
  const { now, tabs, orders, taken } = room();
  const tab = tabs.find(({ id }) => id === added.tab);
  const isLast =
    tab !== undefined && billOf(tab, orders, taken).owed <= added.cents;
  change({ taken: [...taken, { ...added, id: newId(), at: now, isLast }] });
};
export const addGivenBack = (given: Omit<GivenBack, 'id' | 'at'>) => {
  const { now } = kitchen.read();
  change({
    givenBack: [...store.read().givenBack, { ...given, id: newId(), at: now }],
  });
};
export const saveCount = (coins: Count['coins'], note: string) =>
  change({ count: { coins, note, savedAt: kitchen.read().now } });

/** Everything as the demo opened. */
export const startOver = () => {
  kitchen.startOver();
  store.write(FIRST_TILL);
};
