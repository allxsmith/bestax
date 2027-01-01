/**
 * The clock a visit runs on. The browser's is the default, and a test hands in
 * one it moves itself, so a visit can be played through in no time and comes
 * out the same each time.
 */
export interface TeamClock {
  /** Milliseconds, from any starting point. */
  now: () => number;
  /** Calls `run` every `ms` milliseconds. Returns what stops it. */
  every: (ms: number, run: () => void) => () => void;
}

export const browserClock: TeamClock = {
  now: () => Date.now(),
  every: (ms, run) => {
    const id = window.setInterval(run, ms);
    return () => window.clearInterval(id);
  },
};

/** A clock that only moves when it's told to. */
export interface HandClock extends TeamClock {
  /** Moves on by `ms`, running everything due on the way, in order. */
  advance: (ms: number) => void;
  /** Jumps by `ms` with nothing run on the way, as a laptop's sleep does. */
  jump: (ms: number) => void;
}

export function handClock(start = 0): HandClock {
  let now = start;
  const timers = new Set<{ due: number; ms: number; run: () => void }>();
  return {
    now: () => now,
    every: (ms, run) => {
      const timer = { due: now + ms, ms, run };
      timers.add(timer);
      return () => timers.delete(timer);
    },
    advance: ms => {
      const end = now + ms;
      for (;;) {
        const [next] = [...timers].sort((a, b) => a.due - b.due);
        if (!next || next.due > end) break;
        now = Math.max(now, next.due);
        next.due = now + next.ms;
        next.run();
      }
      now = end;
    },
    jump: ms => {
      now += ms;
    },
  };
}

/** Calls `run` once, `ms` milliseconds from now. Returns what stops it. */
export function after(clock: TeamClock, ms: number, run: () => void) {
  const stop = clock.every(ms, () => {
    stop();
    run();
  });
  return stop;
}
