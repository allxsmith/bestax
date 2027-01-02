/** The releases every page reads, and the ways to change them. */
import { createContext, useContext } from 'react';
import type { Read } from '../data/saves';
import type { Asked, Release } from '../data/store';
import type { Said } from './hooks';

export interface ReleasingValue extends Read {
  /** The one on its way, or the last one there was. */
  next: Release | undefined;
  stamp: (release: Release, asked: Asked) => void;
  unstamp: (release: Release, check: string) => void;
  send: (release: Release) => void;
  /** Only where the store can. */
  startOver?: () => void;
  /** The check stamped just now, which comes down on the paper. */
  fresh: string | null;
  said: Said[];
  /** What didn't save, if something didn't. */
  problem: string | null;
}

export const ReleasingContext = createContext<ReleasingValue | null>(null);

export function useReleasing() {
  const value = useContext(ReleasingContext);
  if (!value) throw new Error('useReleasing needs a ReleaseProvider around it');
  return value;
}
