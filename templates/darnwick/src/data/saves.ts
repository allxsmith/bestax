/** Reads the whole tracker, and sends it changes. */
import type { Fix, History, Promises, TeamHours, Tracker } from './tracker';

export interface Read {
  teams: TeamHours[];
  fixes: Fix[];
  promises: Promises;
  usualPromises: Promises;
  history: History;
}

export const readAll = async (tracker: Tracker): Promise<Read> => {
  const [teams, fixes, promises, usualPromises, history] = await Promise.all([
    tracker.teams(),
    tracker.findings(),
    tracker.promises(),
    tracker.usualPromises(),
    tracker.history(),
  ]);
  return { teams, fixes, promises, usualPromises, history };
};

/**
 * Sends changes one after another, so the last one made is the last one saved.
 * Once they're all sent, and one of them didn't save, it reads the tracker
 * again and hands over what it holds, or null when it doesn't answer.
 */
export function inTurn(
  tracker: Tracker,
  onLost: (held: Read | null) => void
): (send: () => Promise<unknown>) => void {
  let last: Promise<unknown> = Promise.resolve();
  let made = 0;
  let left = 0;
  // Whether one didn't save, and the tracker hasn't been read since.
  let hasLost = false;

  const check = () => {
    left -= 1;
    if (left > 0 || !hasLost) return;
    // A change made while this reads does the same once it's sent, so an
    // answer from before it is dropped.
    const before = made;
    readAll(tracker).then(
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
