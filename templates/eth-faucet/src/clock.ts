import { useSyncExternalStore } from 'react';

/**
 * Whether the site goes by the real time. The demo stands at one moment, and
 * its mock moves it on while a claim is paid. Make this true once the numbers
 * are yours.
 */
const IS_LIVE: boolean = false;

const START = Date.UTC(2027, 0, 12, 14, 20);
/** How often a live site tells the time again. */
const TICK = 30_000;

let moment = IS_LIVE ? Date.now() : START;
const listeners = new Set<() => void>();

export const now = () => new Date(IS_LIVE ? Date.now() : moment);

function set(time: number) {
  moment = time;
  for (const listener of listeners) listener();
}

/** Sets the demo's clock, or puts it back where it started. */
export function setClock(time = START) {
  if (!IS_LIVE) set(time);
}

if (IS_LIVE) setInterval(() => set(Date.now()), TICK);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The time now, drawn again as it moves. */
export const useNow = () =>
  new Date(useSyncExternalStore(subscribe, () => moment));
