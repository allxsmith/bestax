/** Reads the whole store. */
import type { Check, Release, ReleaseStore } from './store';

export interface Read {
  checks: Check[];
  releases: Release[];
}

export async function readAll(store: ReleaseStore): Promise<Read> {
  const [checks, releases] = await Promise.all([
    store.checks(),
    store.releases(),
  ]);
  return { checks, releases };
}
