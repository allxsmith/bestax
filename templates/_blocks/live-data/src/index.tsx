// Live data: seeded numbers that tick on a timer, so a dashboard looks live
// in a demo, and the switch that pauses them. Every number comes from a
// seed, so the first render is the same on every load, and the ticks only
// move it on from there.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Badge, Icon, Span, ToggleButton } from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

/**
 * A stream of numbers from 0 up to 1, the same for the same seed: Marsaglia's
 * xorshift, with the seed spread over its bits first, so seeds next to each
 * other start far apart.
 */
export function seeded(seed: number): () => number {
  let state = Math.imul(seed ^ 0x2545f491, 0x9e3779b1) >>> 0 || 1;
  const next = () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  // The first few draws of a fresh state lean low; skip them.
  for (let k = 0; k < 6; k++) next();
  return next;
}

/** A number between `low` and `high`, from the stream. */
export const between = (next: () => number, low: number, high: number) =>
  low + next() * (high - low);

/** One item of a list, from the stream. */
export const pick = <T,>(next: () => number, list: readonly T[]): T =>
  list[Math.floor(next() * list.length)];

export interface WalkOptions {
  /** Where the walk starts. */
  start: number;
  /** The largest move in one step, up or down. */
  step: number;
  /** The pull up (above 0) or down (below 0) on each step, as a share of `step`. */
  drift?: number;
  /** The walk never goes below this. */
  min?: number;
  /** Nor above this. */
  max?: number;
}

/**
 * A random walk: each call returns the next value. The series a chart draws,
 * and the figure a tile shows, come from one of these.
 */
export function walk(
  next: () => number,
  { start, step, drift = 0, min = -Infinity, max = Infinity }: WalkOptions
): () => number {
  let value = start;
  return () => {
    value += (next() * 2 - 1 + drift) * step;
    value = Math.min(max, Math.max(min, value));
    return value;
  };
}

/** `length` values of a walk, the first one `start`. */
export function series(seed: number, length: number, options: WalkOptions) {
  const step = walk(seeded(seed), options);
  return Array.from({ length }, (_, k) => (k === 0 ? options.start : step()));
}

/**
 * The localStorage key the visitor's last press of the Live switch is under.
 * It has the app's own path in it, since two apps at one address share the
 * storage, and pausing one shouldn't pause the other.
 */
const SWITCH_KEY = `live-switch:${import.meta.env.BASE_URL}`;

/** Whether the visitor left the numbers paused, or undefined if they never said. */
function readPaused(): boolean | undefined {
  try {
    const saved = localStorage.getItem(SWITCH_KEY);
    return saved === null ? undefined : saved === 'paused';
  } catch {
    // Storage is blocked, so each load starts as the page says.
    return undefined;
  }
}

function savePaused(paused: boolean) {
  try {
    localStorage.setItem(SWITCH_KEY, paused ? 'paused' : 'live');
  } catch {
    // Storage is blocked or full, so the choice lasts until the page reloads.
  }
}

interface LiveState {
  /** How many times the clock has ticked since the page loaded. */
  tick: number;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  /** Goes back to what the Live switch was left at, unless the page has paused or started the clock first. */
  restore: () => void;
  /** Ticks the clock once, now, paused or not: a Refresh button's click. */
  advance: () => void;
}

const LiveContext = createContext<LiveState>({
  tick: 0,
  paused: true,
  setPaused: () => {},
  restore: () => {},
  advance: () => {},
});

/**
 * The clock every live number on the page ticks to. It stops while it's
 * paused and while the tab is hidden, so a page in the background does no
 * work. On a page with a `LiveToggle`, it starts the way the visitor last left
 * that switch.
 */
export function LiveProvider({
  every = 3000,
  defaultPaused = false,
  children,
}: {
  /** Milliseconds between ticks. */
  every?: number;
  /** Whether it starts paused for a visitor who hasn't used the Live switch. */
  defaultPaused?: boolean;
  children: ReactNode;
}) {
  const [tick, setTick] = useState(0);
  const [paused, setPausedState] = useState(defaultPaused);
  const settledRef = useRef(false);
  const setPaused = useCallback((next: boolean) => {
    settledRef.current = true;
    setPausedState(next);
  }, []);
  const restore = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    const saved = readPaused();
    if (saved !== undefined) setPausedState(saved);
  }, []);
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setTick(t => t + 1);
    }, every);
    return () => window.clearInterval(id);
  }, [every, paused]);
  const value = useMemo(
    () => ({
      tick,
      paused,
      setPaused,
      restore,
      advance: () => setTick(t => t + 1),
    }),
    [tick, paused, setPaused, restore]
  );
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

/** The clock's state: its tick count, whether it's paused, and a tick by hand. */
export const useLive = () => useContext(LiveContext);

/** The stream of numbers one tick draws from: the same for the same seed and tick. */
const drawFor = (seed: number, tick: number) => seeded(seed * 9973 + tick);

/**
 * A rolling window of values that moves on with each tick: `initial` gives
 * the first window, and `next` the value after the last one, from `draw`, a
 * stream of numbers from 0 up to 1 that `seed` and the tick decide. The
 * window keeps its length, so a chart drawn from it slides.
 */
export function useLiveSeries<T>(
  initial: () => T[],
  next: (last: T, draw: () => number) => T,
  seed = 1
): T[] {
  const { tick } = useLive();
  const [state, setState] = useState(() => ({ tick, values: initial() }));
  if (state.tick !== tick) {
    const { values } = state;
    const moved = [
      ...values.slice(1),
      next(values[values.length - 1], drawFor(seed, tick)),
    ];
    setState({ tick, values: moved });
    return moved;
  }
  return state.values;
}

/**
 * A figure that moves on with each tick, from `start` by `next`, which
 * draws from a stream `seed` and the tick decide.
 */
export function useLiveValue<T>(
  start: T,
  next: (value: T, draw: () => number) => T,
  seed = 1
): T {
  const { tick } = useLive();
  const [state, setState] = useState({ tick, value: start });
  if (state.tick !== tick) {
    const value = next(state.value, drawFor(seed, tick));
    setState({ tick, value });
    return value;
  }
  return state.value;
}

/**
 * The switch for the live numbers. Content that changes on its own needs a
 * way to stop it (WCAG 2.2.2), and this is it: pressed while the numbers
 * tick, with a dot that pulses, and up once they're paused. The browser keeps
 * what was picked for the next load. A pause a page makes by itself, through
 * `setPaused`, isn't kept.
 */
export function LiveToggle({ label = 'Live' }: { label?: string }) {
  const { paused, setPaused, restore } = useLive();
  // The switch brings its own choice back, rather than the clock, so a page
  // without one is never left paused with no way to start it: another app may
  // have been at this address before. Before the paint, so nothing flickers.
  useLayoutEffect(restore, [restore]);
  return (
    <ToggleButton
      size="small"
      isRounded
      color="success"
      pressed={!paused}
      onPressedChange={pressed => {
        setPaused(!pressed);
        savePaused(!pressed);
      }}
      title={paused ? 'Start the live numbers' : 'Pause the live numbers'}
    >
      <Badge dot pulse={!paused} color={paused ? 'dark' : 'white'} mr="2" />
      <Span>{label}</Span>
      <Icon name={paused ? 'play' : 'pause'} ml="1" />
    </ToggleButton>
  );
}
