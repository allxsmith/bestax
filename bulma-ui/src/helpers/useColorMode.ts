import { useCallback, useReducer, useSyncExternalStore } from 'react';
import {
  defaultColorModeKey,
  type ColorMode,
  type ColorScheme,
} from './colorModeScript';
import { colorModeStore, type ColorModeSnapshot } from './colorModeStore';
import { useClassPrefix } from './Config';
import { useClientLayoutEffect } from './useClientLayoutEffect';

/** Options for useColorMode. */
export interface UseColorModeOptions {
  /**
   * The `localStorage` key the choice is saved under. Set your own when the
   * origin hosts another app that uses `theme`, and give it to the hook, the
   * two controls and `getColorModeScript` alike. Use one key in a page: each
   * key keeps a choice of its own, but `<html>` has one color scheme, so two
   * overwrite each other, the last one picked winning. That warns in
   * development.
   * @defaultValue 'theme'
   */
  storageKey?: string;
}

/** What useColorMode returns. */
export interface UseColorModeResult {
  /**
   * What the visitor picked. Before they pick, it's the scheme the page pins
   * on `<html>`, or `'system'` when it pins none. A server render, and the
   * render that hydrates it, always say `'system'`.
   */
  colorMode: ColorMode;
  /**
   * The scheme on screen, whichever way it got there. With `'system'` it's
   * the OS's, and follows it. A server render, and the render that hydrates
   * it, always say `'light'`.
   */
  scheme: ColorScheme;
  /**
   * Picks a mode: saves it and puts it on `<html>`. Where storage is blocked
   * or full, the choice lasts until the page reloads. Stays the same function
   * from render to render.
   */
  setColorMode: (colorMode: ColorMode) => void;
}

const serverSnapshot = (): ColorModeSnapshot => 'system light';

/**
 * The visitor's light, dark or system choice, kept between visits, with the scheme on screen and the function that changes it.
 *
 * It writes Bulma's `data-theme` on `<html>` itself, and under a
 * `ConfigProvider` `classPrefix` the prefixed attribute too, so no `Theme` is
 * needed. Passing `colorMode` on to a `Theme` works, and changes nothing. A
 * `Theme` fixed to light or dark shows its own scheme when it mounts, and
 * gives the visitor's back when it unmounts. The choice is saved in
 * `localStorage`, and every component that uses the hook, every open tab and
 * the OS setting stay in step.
 *
 * A saved choice goes on `<html>` before the browser paints what React
 * rendered, but the page can paint before your script runs at all.
 * `getColorModeScript` covers that first paint.
 *
 * @function useColorMode
 * @param options - The storage key, when it isn't the default.
 * @returns The mode, the scheme on screen, and `setColorMode`.
 *
 * @example
 * const { colorMode, setColorMode } = useColorMode();
 * <Button onClick={() => setColorMode('dark')}>Dark ({colorMode})</Button>
 */
export function useColorMode({
  storageKey = defaultColorModeKey,
}: UseColorModeOptions = {}): UseColorModeResult {
  const classPrefix = useClassPrefix();
  const store = colorModeStore(storageKey);

  const snapshot = useSyncExternalStore(
    useCallback(
      (listener: () => void) => store.subscribe(classPrefix, listener),
      [store, classPrefix]
    ),
    () => store.getSnapshot(classPrefix),
    serverSnapshot
  );

  useClientLayoutEffect(() => {
    store.show(classPrefix);
  }, [store, classPrefix]);

  // The render that hydrates says what the server said. React would correct
  // it after a paint, so correct it here, before one: a visitor with a saved
  // choice never sees the server's guess once React has the page.
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  useClientLayoutEffect(() => {
    if (store.getSnapshot(classPrefix) !== snapshot) renderAgain();
  }, [store, classPrefix, snapshot]);

  const setColorMode = useCallback(
    (mode: ColorMode) => store.setColorMode(mode, classPrefix),
    [store, classPrefix]
  );

  const [colorMode, scheme] = snapshot.split(' ') as [ColorMode, ColorScheme];
  return { colorMode, scheme, setColorMode };
}
