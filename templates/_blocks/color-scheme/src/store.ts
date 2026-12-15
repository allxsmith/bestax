/**
 * The visitor's color mode, light, dark or the system's, as a plain module
 * store that works outside React too. It saves the choice in localStorage
 * under `theme`, the key the script in index.html reads before the first
 * paint, and keeps Bulma's `data-theme` on <html> as `Theme colorMode`
 * writes it with no class prefix: `light` or `dark`, and no attribute for
 * `system`, so Bulma follows the OS. Every control and every tab that shows the mode stays in
 * step through `subscribe`.
 */

export type ColorMode = 'light' | 'dark' | 'system';
export type Scheme = 'light' | 'dark';

/** The localStorage key the index.html script reads the saved mode from. */
export const SCHEME_KEY = 'theme';

const ATTRIBUTE = 'data-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

export const isColorMode = (value: unknown): value is ColorMode =>
  value === 'light' || value === 'dark' || value === 'system';

/** The saved mode, `system` when none is saved, or null when storage is blocked. */
function readSaved(): ColorMode | null {
  try {
    const saved = localStorage.getItem(SCHEME_KEY);
    return isColorMode(saved) ? saved : 'system';
  } catch {
    // A browser can block storage, in a private window or an embedded
    // preview, so the mode lives in memory until the page reloads.
    return null;
  }
}

function save(mode: ColorMode) {
  try {
    if (mode === 'system') localStorage.removeItem(SCHEME_KEY);
    else localStorage.setItem(SCHEME_KEY, mode);
  } catch {
    // Storage is blocked, so the mode lives in memory until the page
    // reloads.
  }
}

/**
 * `data-theme` as `Theme colorMode` writes it with no class prefix: the
 * mode, or no attribute for `system`.
 */
function writeAttribute(mode: ColorMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'system') root.removeAttribute(ATTRIBUTE);
  else root.setAttribute(ATTRIBUTE, mode);
}

const darkQuery = (): MediaQueryList | null =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY)
    : null;

// Kept in step by the `storage` and OS events while something subscribes,
// and read afresh on every call while nothing does.
let mode: ColorMode = 'system';
let systemDark = false;
let query: MediaQueryList | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Read the saved mode and the OS's scheme again. */
function refresh() {
  if (typeof window === 'undefined') return;
  mode = readSaved() ?? mode;
  systemDark = darkQuery()?.matches ?? false;
}

/** The mode the visitor picked. */
export function getMode(): ColorMode {
  if (listeners.size === 0) refresh();
  return mode;
}

/** The scheme on screen: the mode, or the system's for `system`. */
export function getScheme(): Scheme {
  const current = getMode();
  if (current !== 'system') return current;
  return systemDark ? 'dark' : 'light';
}

/** Pick a mode: save it, write `data-theme`, and tell every subscriber. */
export function setMode(next: ColorMode) {
  mode = next;
  save(next);
  writeAttribute(next);
  notify();
}

// Another tab changed the saved mode.
function onStorage(event: StorageEvent) {
  if (event.key !== SCHEME_KEY && event.key !== null) return;
  const next = readSaved();
  if (next === null || next === mode) return;
  mode = next;
  writeAttribute(next);
  notify();
}

// The OS switched schemes, which changes the scheme on screen in `system`.
function onSystemChange(event: MediaQueryListEvent) {
  systemDark = event.matches;
  notify();
}

/**
 * Call `listener` whenever the mode or the scheme on screen changes, here,
 * in another tab, or in the OS. Returns the function that stops it. The
 * first subscriber also writes a saved light or dark mode on `<html>`, for
 * a project with no Theme to write it.
 */
export function subscribe(listener: () => void): () => void {
  if (listeners.size === 0 && typeof window !== 'undefined') {
    refresh();
    // A saved light or dark mode goes on <html>; with nothing saved the
    // attribute is left as the page has it, so a page that pins one scheme
    // in its index.html keeps it.
    if (mode !== 'system') writeAttribute(mode);
    window.addEventListener('storage', onStorage);
    query = darkQuery();
    query?.addEventListener('change', onSystemChange);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      query?.removeEventListener('change', onSystemChange);
      query = null;
    }
  };
}
