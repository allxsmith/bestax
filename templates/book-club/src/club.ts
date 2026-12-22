// What a member does on the site: whether they're coming, their vote, their
// place in the book, their rating and their notes. It's kept in this
// browser's localStorage, one record per account, so the demo needs no
// server for it. A real club saves each of these through its API instead:
// every change goes through `update`, the one place to send it from.
import { useCallback, useSyncExternalStore } from 'react';
import { useSession } from './blocks/auth-kit';

export type Rsvp = 'going' | 'maybe' | 'no';

export interface OwnNote {
  id: string;
  text: string;
  page?: number;
  spoiler: boolean;
  /** When it was posted, in milliseconds. */
  at: number;
}

export interface MemberState {
  /** Each meeting's answer, by the meeting's id. */
  rsvp: Record<string, Rsvp>;
  /** The slug of the book voted for on the open ballot. */
  vote?: string;
  /** The page reached in this month's read. */
  page: number;
  finished: boolean;
  /** Stars given to this month's read, once finished. */
  rating?: number;
  hideSpoilers: boolean;
  notes: OwnNote[];
  /** The ids of the notes agreed with. */
  agreed: string[];
  /** Whether to be told when nominations open. */
  remind: boolean;
}

const EMPTY: MemberState = {
  rsvp: {},
  page: 164,
  finished: false,
  hideSpoilers: true,
  notes: [],
  agreed: [],
  remind: false,
};

const KEY = 'halfleaf:member:';
const listeners = new Set<() => void>();
// What was read last for each account, so a render gets the same object
// until something changes, as useSyncExternalStore asks.
const cache = new Map<string, { raw: string | null; state: MemberState }>();
// Changes made where storage is blocked live here until the page reloads.
const memory = new Map<string, string>();

function readRaw(id: string) {
  // A change storage refused is newer than what it still holds.
  const held = memory.get(id);
  if (held !== undefined) return held;
  try {
    return localStorage.getItem(KEY + id);
  } catch {
    return null;
  }
}

function parse(raw: string | null): MemberState {
  if (!raw) return EMPTY;
  try {
    const saved = JSON.parse(raw) as Partial<MemberState> | null;
    if (!saved || typeof saved !== 'object') return EMPTY;
    return {
      ...EMPTY,
      ...saved,
      rsvp: { ...saved.rsvp },
      notes: Array.isArray(saved.notes) ? saved.notes : [],
      agreed: Array.isArray(saved.agreed) ? saved.agreed : [],
      page: Number.isFinite(saved.page) ? Number(saved.page) : EMPTY.page,
    };
  } catch {
    // Something else wrote the key, so start again from nothing.
    return EMPTY;
  }
}

function read(id: string): MemberState {
  const raw = readRaw(id);
  const held = cache.get(id);
  if (held && held.raw === raw) return held.state;
  const state = parse(raw);
  cache.set(id, { raw, state });
  return state;
}

function update(id: string, change: (state: MemberState) => MemberState) {
  const raw = JSON.stringify(change(read(id)));
  try {
    localStorage.setItem(KEY + id, raw);
    memory.delete(id);
  } catch {
    memory.set(id, raw);
  }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab's change arrives as a storage event.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/**
 * The signed-in member's state and the way to change it. Signed out, the
 * state is the empty one and `change` does nothing, so a page can read it
 * either way and ask for a sign-in before it offers a control.
 */
export function useMember() {
  const session = useSession();
  const id = session?.user.id;
  const state = useSyncExternalStore(subscribe, () => (id ? read(id) : EMPTY));
  const change = useCallback(
    (next: (state: MemberState) => MemberState) => {
      if (id) update(id, next);
    },
    [id]
  );
  return {
    state,
    change,
    signedIn: Boolean(session),
    name: session?.user.name ?? '',
  };
}
