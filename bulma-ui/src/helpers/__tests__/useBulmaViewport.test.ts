import { act, renderHook } from '@testing-library/react';
import {
  isAtBulmaBreakpoint,
  MOBILE,
  useBulmaBreakpoint,
  useBulmaViewport,
} from '../useBulmaViewport';

/** A window that answers `matchMedia` as one `width` pixels wide would. */
const windowOf = (width: number) => {
  const asked: string[] = [];
  const win = {
    matchMedia: (query: string) => {
      asked.push(query);
      return {
        matches: query
          .split(',')
          .some(
            part =>
              width >=
              Number(/min-width:\s*(\d+)px/.exec(part)?.[1] ?? Infinity)
          ),
      };
    },
  } as unknown as Window;
  return { win, asked };
};

describe('isAtBulmaBreakpoint', () => {
  it('asks the window it is given, through the query Bulma opens the breakpoint with', () => {
    const { win, asked } = windowOf(1024);
    expect(isAtBulmaBreakpoint('desktop', win)).toBe(true);
    expect(asked).toEqual(['screen and (min-width: 1024px)']);
    expect(isAtBulmaBreakpoint('desktop', windowOf(1023).win)).toBe(false);
    expect(isAtBulmaBreakpoint('tablet', windowOf(769).win)).toBe(true);
  });

  it('reads as wide with no window, or no matchMedia, as a server renders', () => {
    expect(isAtBulmaBreakpoint('desktop', null)).toBe(true);
    expect(isAtBulmaBreakpoint('desktop', {} as Window)).toBe(true);
  });
});

type ListKind = 'addEventListener' | 'addListener' | 'neither';

/**
 * Stubs `window.matchMedia` to answer as a window `width` pixels wide, with
 * lists that take a listener through `kind`. `resize` changes the width and
 * tells the listeners; `listening` gives how many each list made so far still
 * holds. Each list keeps its own listeners, so a hook that follows only some
 * of its lists shows up as a list with none.
 */
function stubMatchMedia(width: number, kind: ListKind) {
  let current = width;
  const lists: Array<Array<() => void>> = [];
  window.matchMedia = ((query: string) => {
    const listeners: Array<() => void> = [];
    lists.push(listeners);
    const add = (fn: () => void) => listeners.push(fn);
    const remove = (fn: () => void) => {
      const at = listeners.indexOf(fn);
      if (at >= 0) listeners.splice(at, 1);
    };
    const list: Record<string, unknown> = {
      media: query,
      get matches() {
        return windowOf(current).win.matchMedia(query).matches;
      },
    };
    if (kind === 'addEventListener') {
      list.addEventListener = (_type: string, fn: () => void) => add(fn);
      list.removeEventListener = (_type: string, fn: () => void) => remove(fn);
    } else if (kind === 'addListener') {
      list.addListener = add;
      list.removeListener = remove;
    }
    return list;
  }) as unknown as typeof window.matchMedia;
  return {
    resize(next: number) {
      current = next;
      act(() => lists.flat().forEach(fn => fn()));
    },
    listening: () => lists.map(listeners => listeners.length),
  };
}

describe('the viewport hooks', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it.each<ListKind>(['addEventListener', 'addListener'])(
    'useBulmaViewport follows the window through %s',
    kind => {
      const media = stubMatchMedia(1100, kind);
      const { result, unmount } = renderHook(() => useBulmaViewport(true));
      // One listener on every list it made, so no breakpoint goes unwatched.
      expect(new Set(media.listening())).toEqual(new Set([1]));
      expect(result.current).toBe(2);
      media.resize(500);
      expect(result.current).toBe(MOBILE);
      unmount();
      expect(new Set(media.listening())).toEqual(new Set([0]));
    }
  );

  it.each<ListKind>(['addEventListener', 'addListener'])(
    'useBulmaBreakpoint follows the window through %s',
    kind => {
      const media = stubMatchMedia(1100, kind);
      const { result, unmount } = renderHook(() =>
        useBulmaBreakpoint('desktop')
      );
      expect(new Set(media.listening())).toEqual(new Set([1]));
      expect(result.current).toBe(true);
      media.resize(800);
      expect(result.current).toBe(false);
      unmount();
      expect(new Set(media.listening())).toEqual(new Set([0]));
    }
  );

  it('reads a list it has no way to follow once, and stays put', () => {
    const media = stubMatchMedia(1100, 'neither');
    const viewport = renderHook(() => useBulmaViewport(true));
    const desktop = renderHook(() => useBulmaBreakpoint('desktop'));
    expect(viewport.result.current).toBe(2);
    expect(desktop.result.current).toBe(true);
    media.resize(500);
    expect(viewport.result.current).toBe(2);
    expect(desktop.result.current).toBe(true);
    expect(() => {
      viewport.unmount();
      desktop.unmount();
    }).not.toThrow();
  });
});
