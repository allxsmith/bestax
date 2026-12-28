// INTERNAL: deliberately not exported from src/index.ts. `useColorMode` is the
// public way in.
import type { ColorMode, ColorScheme } from './colorModeScript';
import { warnOnce } from './devWarnings';
import { onMediaQueryChange } from './mediaQuery';
import {
  pageSchemeAttribute,
  themeAttributeNames,
  writePageSchemeAttribute,
} from './themeAttributes';

/** What the store tells React, as one string, so an unchanged one is equal. */
export type ColorModeSnapshot = `${ColorMode} ${ColorScheme}`;

/** The visitor's color mode, saved under one `localStorage` key. */
export interface ColorModeStore {
  /** The mode and the scheme on screen, as a page with this class prefix has them. */
  getSnapshot: (classPrefix: string) => ColorModeSnapshot;
  /** Puts a saved choice on `<html>`, and leaves it alone when there is none. */
  show: (classPrefix: string) => void;
  /** Saves a choice, puts it on `<html>`, and tells every subscriber. */
  setColorMode: (mode: ColorMode, classPrefix: string) => void;
  /**
   * Calls `listener` when the mode or the scheme on screen may have changed:
   * here, in another tab, in the OS, or on `<html>`. Returns the function
   * that stops it.
   */
  subscribe: (classPrefix: string, listener: () => void) => () => void;
}

const isColorMode = (value: unknown): value is ColorMode =>
  value === 'light' || value === 'dark' || value === 'system';

/** Whether a `storage` event is about `localStorage`, not `sessionStorage`. */
const isLocalStorage = (area: Storage | null) => {
  try {
    return area === localStorage;
  } catch {
    return false;
  }
};

/** The OS's scheme, or `null` where the browser can't say. */
const darkQuery = () =>
  typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

/**
 * The attribute the page's stylesheet reads: the prefixed one under a class
 * prefix, unless the prefix holds characters an attribute name can't.
 */
function readAttributeName(classPrefix: string): string {
  const names = themeAttributeNames(classPrefix);
  const name = names[names.length - 1];
  try {
    document.createAttribute(name);
    return name;
  } catch {
    return names[0];
  }
}

const asScheme = (value: string | null): ColorScheme | null =>
  value === 'light' || value === 'dark' ? value : null;

/**
 * Names a mode on `<html>`: `light`, `dark`, or no attribute for `system`.
 * With `null` each attribute keeps what the page itself gives it.
 */
function nameMode(
  mode: ColorMode | null,
  classPrefix: string,
  override: boolean
) {
  for (const name of themeAttributeNames(classPrefix)) {
    const value =
      mode === 'system' ? null : (mode ?? pageSchemeAttribute(name));
    try {
      writePageSchemeAttribute(name, value, override);
    } catch {
      // A class prefix can hold characters an attribute name can't.
      warnOnce(
        'useColorMode:prefix',
        `[bestax-bulma] useColorMode: the class prefix "${classPrefix}" ` +
          `makes ${name} an invalid attribute name, so only data-theme is ` +
          'written, and a stylesheet built with that prefix keeps its scheme.'
      );
    }
  }
}

/** The storage keys with something subscribed. A page should have one. */
const keysInUse = new Set<string>();

function createStore(storageKey: string): ColorModeStore {
  // The visitor's choice, or `null` before there is one.
  let picked: ColorMode | null = null;
  // The choice last put on `<html>`. Until a new one is there, the attribute
  // can't say which scheme is about to be on screen.
  let written: ColorMode | null = null;
  // Whether storage refused the choice, which then lives here until the page
  // reloads, and which reading storage again mustn't undo.
  let unsaved = false;
  const subscribers = new Set<(override: boolean) => void>();

  /** Reads the saved choice. Blocked storage leaves the one held here. */
  const load = () => {
    try {
      const saved = localStorage.getItem(storageKey);
      picked = isColorMode(saved) ? saved : null;
      unsaved = false;
    } catch {
      // Storage is blocked, as in some private windows and embedded frames.
    }
  };

  const save = (mode: ColorMode) => {
    try {
      localStorage.setItem(storageKey, mode);
      return true;
    } catch {
      // Storage is blocked or full.
      return false;
    }
  };

  /** Without subscribers nothing listens for a change, so each read looks. */
  const refresh = () => {
    if (subscribers.size === 0 && !unsaved) load();
  };

  /** Puts the choice on `<html>`, or with none keeps the scheme a page pins. */
  const put = (classPrefix: string, override: boolean) => {
    written = picked;
    nameMode(picked, classPrefix, override);
  };

  const notify = (override: boolean) => {
    for (const update of [...subscribers]) update(override);
  };

  // The choice changed outside this page, so a Theme that fixes this page's
  // scheme keeps it. With no choice left in storage, as when another tab signs
  // out and clears it, <html> stays as it is until the page reloads.
  const reload = () => {
    const before = picked;
    load();
    if (picked !== before) notify(false);
  };

  // Another tab saved a choice, or cleared the site's storage (a null key),
  // which holds no newer choice than one storage refused here.
  const onStorage = (event: StorageEvent) => {
    if (!isLocalStorage(event.storageArea)) return;
    if (event.key === null ? !unsaved : event.key === storageKey) reload();
  };

  // A page brought back by the Back button heard no `storage` event while it
  // was away.
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted && !unsaved) reload();
  };

  return {
    getSnapshot(classPrefix) {
      refresh();
      const name = readAttributeName(classPrefix);
      // With nothing picked, a page that pins a scheme on <html> shows that
      // one, so that's its mode.
      const mode = picked ?? asScheme(pageSchemeAttribute(name)) ?? 'system';
      const onItsWay = picked !== written && picked !== 'system' && picked;
      const scheme =
        asScheme(document.documentElement.getAttribute(name)) ??
        (onItsWay || (darkQuery()?.matches ? 'dark' : 'light'));
      return `${mode} ${scheme}`;
    },

    show(classPrefix) {
      refresh();
      put(classPrefix, false);
    },

    setColorMode(mode, classPrefix) {
      if (typeof document === 'undefined') return;
      picked = mode;
      unsaved = !save(mode);
      put(classPrefix, true);
      notify(true);
    },

    subscribe(classPrefix, listener) {
      if (subscribers.size === 0) {
        refresh();
        // Another tab may have saved a choice since `show`.
        if (picked !== written) put(classPrefix, false);
        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', onPageShow);
        keysInUse.add(storageKey);
        if (keysInUse.size > 1) {
          warnOnce(
            'useColorMode:storage-keys',
            '[bestax-bulma] useColorMode: this page uses more than one ' +
              `storageKey (${[...keysInUse].join(', ')}). Each keeps a ` +
              'choice of its own, but <html> has one color scheme, so they ' +
              'overwrite each other. Give useColorMode, ColorModeToggle and ' +
              'ColorModeSwitch the same storageKey.'
          );
        }
      }
      const update = (override: boolean) => {
        put(classPrefix, override);
        listener();
      };
      subscribers.add(update);

      const query = darkQuery();
      const stopQuery = query && onMediaQueryChange(query, listener);
      // Whoever writes the attribute, a Theme or the page, changes the scheme
      // on screen.
      const observer = new MutationObserver(listener);
      observer.observe(document.documentElement, {
        attributeFilter: themeAttributeNames(classPrefix),
      });

      return () => {
        subscribers.delete(update);
        stopQuery?.();
        observer.disconnect();
        if (subscribers.size === 0) {
          window.removeEventListener('storage', onStorage);
          window.removeEventListener('pageshow', onPageShow);
          keysInUse.delete(storageKey);
        }
      };
    },
  };
}

const stores = new Map<string, ColorModeStore>();

/** The one store for a storage key, so every control that uses it agrees. */
export function colorModeStore(storageKey: string): ColorModeStore {
  let store = stores.get(storageKey);
  if (!store) {
    store = createStore(storageKey);
    stores.set(storageKey, store);
  }
  return store;
}
