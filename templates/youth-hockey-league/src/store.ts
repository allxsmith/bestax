// The template's mock store: what a visitor picks and sends, kept in the
// browser so it survives a reload. A real site keeps the registrations on
// its server; swap `saveRegistration` and `useRegistrations` for calls to it.
import { useSyncExternalStore } from 'react';
import { isGroup, type GroupId } from './data/league.ts';

export interface Registration {
  /** The family's player it is for, or a made-up id for a new player. */
  child: string;
  first: string;
  last: string;
  /** The birth date as the date field holds it: "2016-05-14". */
  born: string;
  town: string;
  plays: string;
  jersey: string;
  program: string;
  guardian: string;
  guardianPhone: string;
  health: string;
  helps: string[];
  pay: string;
  financialHelp: boolean;
  total: number;
}

interface State {
  /** The age group the season bar is on. */
  group: GroupId;
  registrations: Registration[];
}

const KEY = 'frostmere-valley';
const START: State = { group: 'u12', registrations: [] };

function read(): State {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? 'null'
    ) as Partial<State> | null;
    return {
      group: isGroup(saved?.group) ? saved.group : START.group,
      registrations: Array.isArray(saved?.registrations)
        ? saved.registrations
        : [],
    };
  } catch {
    // Storage is blocked or holds something else, so start afresh.
    return START;
  }
}

let state = read();
const listeners = new Set<() => void>();

function write(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The age group the visitor last picked, which every league page follows. */
export const useGroup = () =>
  useSyncExternalStore(subscribe, () => state.group);

export const getGroup = () => state.group;

export function setGroup(group: GroupId) {
  if (group !== state.group) write({ ...state, group });
}

/** The registrations this browser has sent, newest last. */
export const useRegistrations = () =>
  useSyncExternalStore(subscribe, () => state.registrations);

/** Saves a registration, in place of an earlier one for the same player. */
export function saveRegistration(registration: Registration) {
  write({
    ...state,
    registrations: [
      ...state.registrations.filter(one => one.child !== registration.child),
      registration,
    ],
  });
}

export const lastRegistration = () =>
  state.registrations[state.registrations.length - 1];
