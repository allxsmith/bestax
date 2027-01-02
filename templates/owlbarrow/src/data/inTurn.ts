/**
 * Sends changes one after another, so the last one made is the last one saved.
 *
 * One that fails takes the ones waiting behind it with it, since they were
 * made on a page that showed it as saved. Then everything is read again, and
 * `onLost` gets what's held, or null when nothing answers. Until something
 * does, the page may show what isn't held, so a change made on it isn't sent
 * either: it reads again.
 */
export function inTurn<Held>(
  read: () => Promise<Held>,
  onLost: (held: Held | null) => void
): (send: () => Promise<unknown>) => void {
  let last: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  // Whether the page may show something that isn't held.
  let isLost = false;

  const run = async (send: () => Promise<unknown>) => {
    if (!isLost) {
      try {
        await send();
      } catch {
        isLost = true;
      }
    }
    waiting -= 1;
    if (!isLost || waiting > 0) return;
    const held = await read().catch(() => null);
    // A change made while this read isn't sent, and reads again itself.
    if (waiting > 0) return;
    isLost = held === null;
    onLost(held);
  };

  return send => {
    waiting += 1;
    last = last.then(() => run(send));
  };
}
