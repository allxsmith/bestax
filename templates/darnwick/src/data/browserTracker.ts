/** The demo's tracker: the made-up company, and what a visitor changes, kept in this browser. */
import {
  FINDINGS,
  PROMISE,
  TEAMS,
  type Severity,
  type TeamId,
} from '../blocks/skelderby-world';
import { HISTORY } from './history';
import { LONGEST, MOST } from './plan';
import type { Tracker } from './tracker';

const KEY = 'darnwick';

interface Kept {
  hours: Partial<Record<TeamId, number>>;
  promises: Partial<Record<Severity, number>>;
  done: string[];
}

// What's changed, for a browser that keeps nothing.
let held: Kept = { hours: {}, promises: {}, done: [] };
// Whether the last change couldn't be stored, so what's stored is older.
let isStuck = false;

const numbers = (value: unknown, most: number) =>
  Object.fromEntries(
    Object.entries(value && typeof value === 'object' ? value : {}).filter(
      ([, one]) => Number.isInteger(one) && one > 0 && one <= most
    )
  );

function read(): Kept {
  if (isStuck) return held;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!kept || typeof kept !== 'object') return held;
    const { hours, promises, done } = kept as Record<string, unknown>;
    return {
      hours: numbers(hours, MOST),
      promises: numbers(promises, LONGEST),
      done: Array.isArray(done)
        ? done.filter(one => typeof one === 'string')
        : [],
    };
  } catch {
    return held;
  }
}

function keep(change: Partial<Kept>) {
  held = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(held));
    isStuck = false;
  } catch {
    isStuck = true;
    // Storage is blocked or full, so it lasts as long as the page.
  }
}

export const browserTracker: Tracker = {
  async teams() {
    const { hours } = read();
    return TEAMS.map(({ hours: usual, ...team }) => ({
      ...team,
      usual,
      hours: hours[team.id] ?? usual,
    }));
  },
  async findings() {
    const { done } = read();
    return FINDINGS.map(one => ({ ...one, isDone: done.includes(one.id) }));
  },
  async promises() {
    return { ...PROMISE, ...read().promises };
  },
  async usualPromises() {
    return PROMISE;
  },
  async history() {
    return HISTORY;
  },
  async setHours(team, hours) {
    keep({ hours: { ...read().hours, [team]: hours } });
  },
  async markDone(id, isDone) {
    const others = read().done.filter(one => one !== id);
    keep({ done: isDone ? [...others, id] : others });
  },
  async setPromise(severity, days) {
    keep({ promises: { ...read().promises, [severity]: days } });
  },
};
