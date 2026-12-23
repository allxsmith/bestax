// The classes this visitor has a spot in, or waits for, kept until the page
// is loaded again. A small store with no React, so the home page and the
// timetable stay in step. A real gym's would be its booking server.
import { useSyncExternalStore } from 'react';
import type { Session } from './week';

export type Spot = 'booked' | 'waiting';

const listeners = new Set<() => void>();
let spots: Record<string, Spot> = {};
// The class booked as the visitor's free first one.
let firstClass: string | null = null;
// Where each class's email goes, by the class's id.
let emails: Record<string, string> = {};

function change(next: Record<string, Spot>) {
  spots = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function takeSpot(
  id: string,
  spot: Spot,
  email: string,
  isFirst: boolean
) {
  emails = { ...emails, [id]: email };
  if (isFirst) firstClass = id;
  change({ ...spots, [id]: spot });
}

export function giveUpSpot(id: string) {
  const { [id]: _given, ...rest } = spots;
  if (firstClass === id) firstClass = null;
  change(rest);
}

/** Every spot this visitor has, by the class's id. */
export const useSpots = () => useSyncExternalStore(subscribe, () => spots);

/** The email address each spot was taken with, by the class's id. */
export const useEmails = () => useSyncExternalStore(subscribe, () => emails);

/** The id of the class booked as a free first one, if one is. */
export const useFirstClass = () =>
  useSyncExternalStore(subscribe, () => firstClass);

/** A class's numbers with this visitor counted, and how many spots are left. */
export function countOf(session: Session, spot?: Spot) {
  // Next week's classes fill up as it becomes this one, so one this visitor
  // is in may be full without them.
  const booked = Math.min(
    session.cap,
    session.booked + (spot === 'booked' ? 1 : 0)
  );
  return {
    booked,
    left: Math.max(0, session.cap - booked),
    waiting: session.waiting + (spot === 'waiting' ? 1 : 0),
  };
}
