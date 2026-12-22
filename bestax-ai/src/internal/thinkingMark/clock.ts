// One animation frame loop for every ThinkingMark on the page whose motion is
// drawn in script (a shape morph, a series, the fuzz), so ten marks cost one
// callback a frame. It runs only while something is subscribed.

type Tick = (now: number) => void;

let subscribers: Set<Tick> | undefined;
let frame = 0;

function loop() {
  frame = 0;
  // Read here rather than taken from the callback, so every tick and the
  // start a mark notes for itself are on the one clock.
  const now = performance.now();
  // A copy, since a tick can unsubscribe.
  for (const tick of [...(subscribers ?? [])]) tick(now);
  if (subscribers?.size) frame = requestAnimationFrame(loop);
}

/**
 * Calls `tick` with the time, as `performance.now()` gives it, on every animation frame until the
 * function it returns is called.
 */
export function onFrame(tick: Tick): () => void {
  subscribers ??= new Set();
  subscribers.add(tick);
  if (!frame) frame = requestAnimationFrame(loop);
  return () => {
    subscribers?.delete(tick);
    if (!subscribers?.size && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}
