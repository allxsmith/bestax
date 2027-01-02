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
 * Once they're all sent, and one of them didn't save, it reads the store again
 * and hands over what it holds, or null when it doesn't answer.
 */
export function inTurn(
  store: ReleaseStore,
  onLost: (held: Read | null) => void
): (send: () => Promise<unknown>) => void {
  let last: Promise<unknown> = Promise.resolve();
  let made = 0;
  let left = 0;
  // Whether one didn't save, and the store hasn't been read since.
  let hasLost = false;

  const check = () => {
    left -= 1;
    if (left > 0 || !hasLost) return;
    // A change made while this reads does the same once it's sent, so an
    // answer from before it is dropped.
    const before = made;
    readAll(store).then(
      held => {
        if (made !== before) return;
        hasLost = false;
        onLost(held);
      },
      () => {
        if (made === before) onLost(null);
      }
    );
  };

  return send => {
    made += 1;
    left += 1;
    last = last
      .then(send)
      .catch(() => {
        hasLost = true;
      })
      .then(check);
  };
}
