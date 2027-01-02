import { createContext, use } from 'react';
import type { Change, Happening, Home, Reason } from '../hub';
import type { Planned } from './plan';

export interface HomeState {
  home: Home;
  /** The moment the house is at. */
  now: Date;
  /** Everything since midnight, newest first. */
  today: readonly Happening[];
  /** What the rest of the day's routines will do, soonest first. */
  plan: readonly Planned[];
  /** The house at any hour of the day: as it was, or as the routines will leave it. */
  houseAt: (hour: number) => Home;
  /**
   * Changes the house, and keeps why in the history. It says so with an Undo,
   * unless `isQuiet`, for a control that shows its own state. False when the
   * house couldn't, which it has said by then.
   */
  run: (
    changes: readonly Change[],
    reason: Reason,
    options?: { isQuiet?: boolean }
  ) => Promise<boolean>;
}

export const HomeContext = createContext<HomeState | null>(null);

/** The house, and the way to change it. */
export function useHome(): HomeState {
  const state = use(HomeContext);
  if (!state) throw new Error('useHome needs HomeProvider around it.');
  return state;
}
