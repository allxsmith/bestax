/** The day every page reads, and the ways to change it. */
import { createContext, useContext } from 'react';
import type { SourceDay } from '../data/day';
import type { Read } from '../data/saves';
import type { Alert } from '../data/store';
import type { Said } from './hooks';

export interface WatchValue extends Read {
  /** The sources that are silent now. */
  silent: SourceDay[];
  takeAlert: (alert: Alert, isTaken: boolean) => void;
  closeAlert: (alert: Alert, ended: string | null) => void;
  takeSilence: (source: SourceDay, isTaken: boolean) => void;
  /** Tells a screen reader what a press did. */
  say: (text: string) => void;
  said: Said[];
  /** What didn't save, if something didn't. */
  problem: string | null;
}

export const WatchContext = createContext<WatchValue | null>(null);

export function useWatching() {
  const value = useContext(WatchContext);
  if (!value) throw new Error('useWatching needs a WatchProvider around it');
  return value;
}
