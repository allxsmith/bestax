// What a dashboard's controls set, and what its panels read: the window of
// time on show, how often it refreshes, and the layout a visitor has given
// its rows and panels, which stays in their browser.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LiveProvider, useLive } from '../live-data';

/** A range a visitor can pick by name: the last so many minutes. */
export interface QuickRange {
  id: string;
  label: string;
  minutes: number;
}

export const QUICK_RANGES: QuickRange[] = [
  { id: '15m', label: 'Last 15 minutes', minutes: 15 },
  { id: '1h', label: 'Last hour', minutes: 60 },
  { id: '6h', label: 'Last 6 hours', minutes: 360 },
  { id: '24h', label: 'Last 24 hours', minutes: 1440 },
  { id: '7d', label: 'Last 7 days', minutes: 10080 },
];

/** The refresh intervals on offer, in seconds. */
export const REFRESH_CHOICES = [5, 10, 30, 60, 300];

/**
 * The time on show: the last `minutes`, up to now, or up to `end` (a time in
 * milliseconds) once the visitor has stepped back or picked dates of their
 * own.
 */
export interface DashWindow {
  minutes: number;
  end?: number;
}

/** A line of panels as a visitor left it: their order, and each one's share of the width. */
export interface LineLayout {
  order: string[];
  sizes: number[];
}

/** The layout a visitor has saved: what differs from the dashboard's own. */
export interface DashLayout {
  rows?: string[];
  lines?: Record<string, LineLayout>;
}

export interface DashboardState {
  /** The dashboard's name in storage, which keeps one layout per dashboard. */
  id: string;
  window: DashWindow;
  setWindow: (window: DashWindow) => void;
  /** The window's two ends. A live window ends at the clock's last tick. */
  from: Date;
  to: Date;
  /** The moment the newest figures are from: the clock's last tick, to the second, or `to` once the range has ended. */
  at: Date;
  /** The quick range the window is, while it ends now. */
  quick: QuickRange | undefined;
  /** Whether the window ends now and the clock is running. */
  live: boolean;
  /** Stops the clock, so the panels keep their figures. */
  pause: () => void;
  /** Brings the window back to now and starts the clock. */
  resume: () => void;
  /** Ticks the clock once, now. */
  refreshNow: () => void;
  /** Seconds between refreshes, which the clock keeps while it's paused. */
  refresh: number;
  /** Sets the interval and starts the clock, or stops it for 0. */
  setRefresh: (seconds: number) => void;
  /**
   * The rows a visitor has folded (true) or opened (false), by id. A row
   * that isn't here keeps its own default.
   */
  folds: Readonly<Record<string, boolean>>;
  setFolded: (id: string, folded: boolean) => void;
  /** Whether the layout is being edited, and the layout on screen: the draft while it is. */
  editing: boolean;
  layout: DashLayout;
  startEditing: () => void;
  /** Ends editing, keeping the draft or dropping it. */
  stopEditing: (save: boolean) => void;
  /** Changes the layout: the draft while editing, which Save keeps. */
  changeLayout: (change: (layout: DashLayout) => DashLayout) => void;
}

const DashboardContext = createContext<DashboardState | null>(null);

/** The dashboard a panel or a control sits in. */
export function useDashboard(): DashboardState {
  const state = useContext(DashboardContext);
  if (!state) throw new Error('useDashboard needs a Dashboard around it.');
  return state;
}

/** Reads a saved value, or `fallback` when storage is blocked or holds something else. */
function load<T>(key: string, fallback: T, valid: (value: unknown) => boolean) {
  try {
    const saved = localStorage.getItem(key);
    if (saved === null) return fallback;
    const value: unknown = JSON.parse(saved);
    return valid(value) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked or full, so the choice lasts until the page closes.
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isList = (value: unknown, of: 'string' | 'number') =>
  Array.isArray(value) && value.every(item => typeof item === of);

/** Whether a saved value has a layout's shape, all the way in. */
const isLayout = (value: unknown) =>
  isObject(value) &&
  (value.rows === undefined || isList(value.rows, 'string')) &&
  (value.lines === undefined ||
    (isObject(value.lines) &&
      Object.values(value.lines).every(
        line =>
          isObject(line) &&
          isList(line.order, 'string') &&
          isList(line.sizes, 'number')
      )));

/**
 * `ids` in the order a visitor saved, when what they saved is those same
 * ids. Anything else, such as a layout saved before a panel was added, gives
 * the dashboard's own order.
 */
export function orderOf(
  ids: readonly string[],
  saved: readonly string[] | undefined
): string[] {
  if (
    saved &&
    saved.length === ids.length &&
    new Set(saved).size === ids.length &&
    saved.every(id => ids.includes(id))
  )
    return [...saved];
  return [...ids];
}

/** `ids` with `id` moved one place earlier (-1) or later (1), where there is room. */
export function moved(ids: readonly string[], id: string, by: -1 | 1) {
  const from = ids.indexOf(id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= ids.length) return [...ids];
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function Inner({
  id,
  defaultRange,
  refresh,
  setRefresh,
  children,
}: {
  id: string;
  defaultRange: string;
  refresh: number;
  setRefresh: (seconds: number) => void;
  children: ReactNode;
}) {
  const { tick, paused, setPaused, advance } = useLive();
  const [window, setWindowState] = useState<DashWindow>(() => ({
    minutes: (
      QUICK_RANGES.find(range => range.id === defaultRange) ?? QUICK_RANGES[2]
    ).minutes,
  }));
  // The time of the clock's last tick. It holds while the clock is paused,
  // but for a tick by hand, and catches up when it starts again. The time is
  // read after the render that a tick causes, since a render has to give the
  // same page twice.
  const [now, setNow] = useState(() => Date.now());
  const seenRef = useRef(tick);
  useEffect(() => {
    if (paused && seenRef.current === tick) return undefined;
    const timer = globalThis.setTimeout(() => {
      seenRef.current = tick;
      setNow(Date.now());
    }, 0);
    return () => globalThis.clearTimeout(timer);
  }, [tick, paused]);

  const layoutKey = `dashboard:${id}:layout`;
  const foldedKey = `dashboard:${id}:folded`;
  const [saved, setSaved] = useState<DashLayout>(() =>
    load<DashLayout>(layoutKey, {}, isLayout)
  );
  const [draft, setDraft] = useState<DashLayout | null>(null);
  const [folds, setFolds] = useState<Record<string, boolean>>(() =>
    load<Record<string, boolean>>(foldedKey, {}, isObject)
  );

  // The same function on every render, so a row's effect that opens it runs
  // when its link arrives and not each time a row folds.
  const setFolded = useCallback(
    (row: string, fold: boolean) =>
      setFolds(current => ({ ...current, [row]: fold })),
    []
  );
  useEffect(() => save(foldedKey, folds), [foldedKey, folds]);

  // A window that ends in the past shows no new figures, so the clock stops
  // with it, and starts again when the window comes back to now.
  const setWindow = useCallback(
    (next: DashWindow) => {
      setWindowState(next);
      setPaused(next.end !== undefined);
    },
    [setPaused]
  );

  const state = useMemo<DashboardState>(() => {
    // A live window ends at the last whole minute.
    const to = window.end ?? Math.floor(now / 60000) * 60000;
    return {
      id,
      window,
      setWindow,
      from: new Date(to - window.minutes * 60000),
      to: new Date(to),
      at: new Date(window.end ?? now),
      quick:
        window.end === undefined
          ? QUICK_RANGES.find(range => range.minutes === window.minutes)
          : undefined,
      live: window.end === undefined && !paused,
      pause: () => setPaused(true),
      resume: () => setWindow({ minutes: window.minutes }),
      refreshNow: advance,
      refresh,
      setRefresh: seconds => {
        if (seconds === 0) setPaused(true);
        else {
          setRefresh(seconds);
          setWindow({ minutes: window.minutes });
        }
      },
      folds,
      setFolded,
      editing: draft !== null,
      layout: draft ?? saved,
      startEditing: () => setDraft(saved),
      stopEditing: keep => {
        if (keep && draft) {
          setSaved(draft);
          save(layoutKey, draft);
        }
        setDraft(null);
      },
      changeLayout: change => {
        if (draft) setDraft(change(draft));
        else {
          const next = change(saved);
          setSaved(next);
          save(layoutKey, next);
        }
      },
    };
  }, [
    id,
    window,
    setWindow,
    now,
    paused,
    setPaused,
    advance,
    refresh,
    setRefresh,
    folds,
    setFolded,
    draft,
    saved,
    layoutKey,
  ]);
  return (
    <DashboardContext.Provider value={state}>
      {children}
    </DashboardContext.Provider>
  );
}

export interface DashboardProps {
  /** The dashboard's name in storage, which keeps its layout and folded rows. */
  id: string;
  /**
   * The quick range it opens on, by id.
   * @defaultValue '6h'
   */
  defaultRange?: string;
  /**
   * Seconds between refreshes when it opens, or 0 to open it paused.
   * @defaultValue 10
   */
  defaultRefresh?: number;
  /** Whether it opens paused, as a page that must hold still does. */
  defaultPaused?: boolean;
  children: ReactNode;
}

/**
 * A dashboard: the clock its figures tick to, from the live-data block, and
 * the state its bar, rows and panels share. Put it round the app shell, so
 * the shell's row links follow the rows' order.
 */
export function Dashboard({
  id,
  defaultRange = '6h',
  defaultRefresh = 10,
  defaultPaused = false,
  children,
}: DashboardProps) {
  const off = defaultRefresh <= 0;
  // The interval the clock takes up once it's started, so never 0.
  const [refresh, setRefresh] = useState(off ? 10 : defaultRefresh);
  return (
    <LiveProvider every={refresh * 1000} defaultPaused={defaultPaused || off}>
      <Inner
        id={id}
        defaultRange={defaultRange}
        refresh={refresh}
        setRefresh={setRefresh}
      >
        {children}
      </Inner>
    </LiveProvider>
  );
}

/** A span of minutes in its largest whole unit, as `90 minutes` or `3 days`. */
export function formatSpan(minutes: number) {
  const [size, unit] =
    minutes % 1440 === 0
      ? [minutes / 1440, 'day']
      : minutes % 60 === 0
        ? [minutes / 60, 'hour']
        : [minutes, 'minute'];
  return `${size} ${unit}${size === 1 ? '' : 's'}`;
}

/** Minutes as an age: `14 min`, `5 h` or `41 d`. */
export const formatAge = (minutes: number) =>
  minutes < 60
    ? `${Math.floor(minutes)} min`
    : minutes < 1440
      ? `${Math.floor(minutes / 60)} h`
      : `${Math.floor(minutes / 1440)} d`;

/** The time zone a dashboard writes its times in. */
const ZONE = 'UTC';

const clock = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONE,
});
const day = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: ZONE,
});
const shortDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: ZONE,
});

const seconds = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONE,
});

/** A time of day, as `09:12`. */
export const formatClock = (date: Date) => clock.format(date);

/** A day and a time, as `Dec 16, 09:12`. */
export const formatMoment = (date: Date) =>
  `${shortDay.format(date)}, ${clock.format(date)}`;

/** A window as short as it goes: its times within a day, or its days, for a phone's button. */
export const formatShortWindow = (from: Date, to: Date) => {
  const write = day.format(from) === day.format(to) ? clock : shortDay;
  return `${write.format(from)} – ${write.format(to)}`;
};

/** The window's two ends in words, as `Wed, Dec 16 · 09:12 – 15:12 UTC`. */
export function formatWindow(from: Date, to: Date) {
  const sameDay = day.format(from) === day.format(to);
  return sameDay
    ? `${day.format(from)} · ${clock.format(from)} – ${clock.format(to)} ${ZONE}`
    : `${formatMoment(from)} – ${formatMoment(to)} ${ZONE}`;
}

/**
 * The times along a chart's x-axis: `points` of them, evenly spaced, the
 * last one the window's end. No two read the same, since a chart tells its
 * moments apart by them: a window of a day or more writes the day too, and
 * points closer than a minute their seconds.
 */
export function windowTimes(from: Date, to: Date, points: number): string[] {
  const span = to.getTime() - from.getTime();
  const write =
    span >= 1440 * 60000
      ? formatMoment
      : span / Math.max(points - 1, 1) < 60000
        ? (date: Date) => seconds.format(date)
        : formatClock;
  return Array.from({ length: points }, (_, k) =>
    write(
      new Date(
        to.getTime() - ((points - 1 - k) * span) / Math.max(points - 1, 1)
      )
    )
  );
}
