// What the visitor keeps, in this browser: saved jobs, saved searches with
// their alerts, the applications sent and the jobs posted. A site with a
// backend reads and writes these through its API instead.
import { useSyncExternalStore } from 'react';
import { createBrowserStore } from './blocks/saved-items';

/** Saved jobs, by id. The demo starts with four, so the saved page has something on it. */
export const savedJobs = createBrowserStore('rolestead-saved', [
  'brand-designer',
  'senior-product-designer',
  'design-systems-lead',
  'ux-researcher',
]);

export interface ListStore<T> {
  get: () => readonly T[];
  set: (next: readonly T[]) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * A list kept in `localStorage` under `key`, starting from `initial`. What
 * it reads back is checked with `fits`, and an entry that isn't one is
 * dropped. It follows a change another tab makes.
 */
function createListStore<T>(
  key: string,
  initial: readonly T[],
  fits: (entry: Partial<T>) => boolean
): ListStore<T> {
  let items: readonly T[] | undefined;
  // Whether storage holds what `items` does.
  let kept = true;
  const listeners = new Set<() => void>();
  const read = (): readonly T[] => {
    try {
      const held = window.localStorage.getItem(key);
      const parsed: unknown = held === null ? undefined : JSON.parse(held);
      return Array.isArray(parsed)
        ? (parsed as (T | null)[]).filter(
            (entry): entry is T => entry !== null && fits(entry)
          )
        : initial;
    } catch {
      return initial;
    }
  };
  const follow = (event: StorageEvent) => {
    if (event.key !== null && event.key !== key) return;
    items = undefined;
    listeners.forEach(listener => listener());
  };
  return {
    get: () => (items ??= read()),
    set: next => {
      items = next;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
        kept = true;
      } catch {
        // Kept for the page's life alone.
        kept = false;
      }
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      if (listeners.size === 0) {
        window.addEventListener('storage', follow);
        // Another tab may have written while no page here was listening.
        if (kept) items = undefined;
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', follow);
      };
    },
  };
}

export function useList<T>(store: ListStore<T>) {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export type Frequency = 'Daily' | 'Weekly' | 'Never';

export interface Alert {
  id: string;
  name: string;
  /** What was searched for, in words. */
  query: string;
  /** The search's address, to run it again. */
  href: string;
  frequency: Frequency;
  on: boolean;
  news: number;
}

export const alerts = createListStore<Alert>(
  'rolestead-alerts',
  [
    {
      id: 'design-near-home',
      name: 'Design jobs near home',
      query: 'designer · Sablewater · 25 miles',
      href: '/jobs?what=designer&where=Sablewater',
      frequency: 'Daily',
      on: true,
      news: 3,
    },
    {
      id: 'remote-research',
      name: 'Remote research',
      query: 'UX researcher · Remote',
      href: '/jobs?what=researcher',
      frequency: 'Weekly',
      on: false,
      news: 0,
    },
  ],
  alert =>
    typeof alert.id === 'string' &&
    typeof alert.name === 'string' &&
    typeof alert.href === 'string'
);

export const STAGES = ['Applied', 'Read', 'Interview', 'Decision'] as const;

export interface Application {
  job: string;
  /** When it was sent, as the visitor's own are kept. */
  sentAt?: number;
  /** The day a sample was sent, such as "9 December". */
  when?: string;
  /** How far along `STAGES` it is. */
  stage: number;
  /** How many weeks ago a sample was sent, for the chart by week. */
  weeksAgo?: number;
  closed?: 'Not this time' | 'Withdrawn';
  next?: { title: string; text: string };
}

const DAY = 24 * 60 * 60 * 1000;

/** The day an application was sent, in words. */
export function sentOn({ sentAt, when = '' }: Application) {
  if (sentAt === undefined) return when;
  const date = new Date(sentAt);
  return date.toDateString() === new Date().toDateString()
    ? 'today'
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

/** How many whole weeks ago an application was sent. */
export function weeksSince({ sentAt, weeksAgo = 0 }: Application) {
  return sentAt === undefined
    ? weeksAgo
    : Math.floor((Date.now() - sentAt) / (7 * DAY));
}

export const applications = createListStore<Application>(
  'rolestead-applications',
  [
    {
      job: 'design-systems-lead',
      when: '9 December',
      stage: 2,
      weeksAgo: 1,
      next: {
        title: 'Intro call',
        text: 'with Ana Ferreira, Thursday 17 December at 10:00 AM',
      },
    },
    { job: 'ux-researcher', when: '11 December', stage: 1, weeksAgo: 1 },
    { job: 'product-designer', when: '14 December', stage: 0, weeksAgo: 0 },
    { job: 'content-designer', when: '2 December', stage: 1, weeksAgo: 2 },
    {
      job: 'motion-designer',
      when: '18 November',
      stage: 3,
      weeksAgo: 4,
      closed: 'Not this time',
    },
    {
      job: 'interior-designer',
      when: '24 November',
      stage: 1,
      weeksAgo: 3,
      closed: 'Withdrawn',
    },
  ],
  application =>
    typeof application.job === 'string' &&
    STAGES[application.stage ?? -1] !== undefined
);

export interface Posted {
  title: string;
  plan: string;
  email: string;
  closing: string;
}

/** The job the visitor posted last, for the page that confirms it. */
export const posted = createListStore<Posted>(
  'rolestead-posted',
  [],
  job =>
    typeof job.title === 'string' &&
    typeof job.email === 'string' &&
    typeof job.closing === 'string'
);
