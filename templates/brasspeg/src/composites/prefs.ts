/**
 * How the visitor wants the vault to behave. It lasts as long as the page:
 * only light or dark is kept between visits. To keep these, save them in
 * `setPrefs` and read them back into `prefs`.
 */
import { useSyncExternalStore } from 'react';

export interface Prefs {
  /** Minutes without a key or a press before it locks. 0 never does. */
  lockAfter: number;
  locksWhenHidden: boolean;
  locksOnSleep: boolean;
  /** Ask for the passphrase before a password shows or is copied. */
  asksAgain: boolean;
  /** Seconds before the clipboard is emptied. 0 leaves it. */
  clearsAfter: number;
  /** Years before a password counts as old. 0 never does. */
  oldAfter: number;
}

let prefs: Prefs = {
  lockAfter: 5,
  locksWhenHidden: false,
  locksOnSleep: true,
  asksAgain: false,
  clearsAfter: 30,
  oldAfter: 5,
};
const listeners = new Set<() => void>();

export const getPrefs = () => prefs;

export function setPrefs(change: Partial<Prefs>) {
  prefs = { ...prefs, ...change };
  listeners.forEach(listener => listener());
}

export const usePrefs = () =>
  useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getPrefs);
