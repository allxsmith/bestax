/** Reads the whole store, and sends it changes. */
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

/**
 * Sends changes one after another, so the last one made is the last one saved.
 * One that fails takes the ones waiting behind it with it, since they were
 * made on a page that showed it as saved: a release is never sent on a stamp
 * that didn't save. Then the store is read again, and `onLost` gets what it
 * holds, or null when it doesn't answer. Until it does, a change isn't sent
 * either.
 */
export function inTurn(
  store: ReleaseStore,
  onLost: (held: Read | null) => void
): (send: () => Promise<unknown>) => void {
  let last: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  // Whether the page may show something the store doesn't hold.
  let isLost = false;

  const run = async (send: () => Promise<unknown>) => {
    if (!isLost) await send().catch(() => (isLost = true));
    waiting -= 1;
    if (!isLost || waiting > 0) return;
    const held = await readAll(store).catch(() => null);
    // One made while this read goes the same way, and reads again after.
    if (waiting > 0) return;
    isLost = held === null;
    onLost(held);
  };

  return send => {
    waiting += 1;
    last = last.then(() => run(send));
  };
}
