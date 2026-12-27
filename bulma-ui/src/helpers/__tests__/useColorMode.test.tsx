import { StrictMode, type ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import type { MockInstance } from 'vitest';
import { ConfigProvider } from '../Config';
import { resetDevWarnings } from '../devWarnings';
import { Theme } from '../Theme';
import { getColorModeScript } from '../colorModeScript';
import { useColorMode, type UseColorModeOptions } from '../useColorMode';
import { useClientLayoutEffect } from '../useClientLayoutEffect';

const root = document.documentElement;
const originalMatchMedia = window.matchMedia;

/** The OS's scheme, which a test can change while the page is open. */
const os = {
  dark: false,
  listeners: new Set<() => void>(),
  set(dark: boolean) {
    os.dark = dark;
    act(() => os.listeners.forEach(listener => listener()));
  },
};

// A key of its own for each test: a store keeps what it holds for the life
// of the page, and a mode storage refused is meant to outlive its controls.
let count = 0;
let storageKey = '';

let consoleError: MockInstance<typeof console.error>;
let consoleWarn: MockInstance<typeof console.warn>;

beforeEach(() => {
  count += 1;
  storageKey = `mode-${count}`;
  os.dark = false;
  window.matchMedia = vi.fn(
    () =>
      ({
        get matches() {
          return os.dark;
        },
        addEventListener: (_: string, listener: () => void) =>
          os.listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) =>
          os.listeners.delete(listener),
      }) as unknown as MediaQueryList
  );
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  resetDevWarnings();
});

afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  window.matchMedia = originalMatchMedia;
  localStorage.clear();
  for (const name of root.getAttributeNames()) root.removeAttribute(name);
});

/** Shows the mode and the scheme, with a button for each mode. */
function Probe({
  name = 'probe',
  ...options
}: UseColorModeOptions & { name?: string }) {
  const { colorMode, scheme, setColorMode } = useColorMode({
    storageKey,
    ...options,
  });
  return (
    <div data-testid={name}>
      <p>{`${colorMode} ${scheme}`}</p>
      <button onClick={() => setColorMode('light')}>light</button>
      <button onClick={() => setColorMode('dark')}>dark</button>
      <button onClick={() => setColorMode('system')}>system</button>
    </div>
  );
}

/** What a probe shows. */
const shown = (name = 'probe') =>
  screen.getByTestId(name).querySelector('p')?.textContent;

const pick = (mode: string, name = 'probe') =>
  fireEvent.click(
    [...screen.getByTestId(name).querySelectorAll('button')].find(
      button => button.textContent === mode
    )!
  );

/** Another tab saves a choice, which this one hears of through `storage`. */
const otherTab = (value: string | null, key: string | null = storageKey) => {
  if (value === null) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, value);
  act(() => {
    window.dispatchEvent(
      new StorageEvent('storage', { key, storageArea: localStorage })
    );
  });
};

/** Lets the MutationObserver report. */
const settle = () => act(async () => {});

describe('useColorMode', () => {
  it('starts on the system, and writes nothing', () => {
    render(<Probe />);
    expect(shown()).toBe('system light');
    expect(root).not.toHaveAttribute('data-theme');
    expect(localStorage).toHaveLength(0);
  });

  it('saves a choice and puts it on <html>', () => {
    render(<Probe />);
    pick('dark');
    expect(shown()).toBe('dark dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem(storageKey)).toBe('dark');
    pick('light');
    expect(shown()).toBe('light light');
    expect(root).toHaveAttribute('data-theme', 'light');
    pick('system');
    expect(shown()).toBe('system light');
    expect(root).not.toHaveAttribute('data-theme');
    expect(localStorage.getItem(storageKey)).toBe('system');
  });

  it('saves under "theme" by default, the key the script reads', () => {
    render(<Probe storageKey={undefined} />);
    pick('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    root.removeAttribute('data-theme');
    new Function(getColorModeScript())();
    expect(root).toHaveAttribute('data-theme', 'dark');
  });

  it('restores a saved choice with no script, before the paint', () => {
    localStorage.setItem(storageKey, 'dark');
    const seen: (string | null)[] = [];
    const Outer = ({ children }: { children: ReactNode }) => {
      useClientLayoutEffect(() => {
        seen.push(root.getAttribute('data-theme'));
      });
      return children;
    };
    render(
      <Outer>
        <Probe />
      </Outer>
    );
    expect(seen[0]).toBe('dark');
    expect(shown()).toBe('dark dark');
  });

  it('ignores a saved value that is not a mode', () => {
    localStorage.setItem(storageKey, 'purple');
    render(<Probe />);
    expect(shown()).toBe('system light');
    expect(root).not.toHaveAttribute('data-theme');
  });

  it('follows the OS while the page is open, in system only', () => {
    os.dark = true;
    render(<Probe />);
    expect(shown()).toBe('system dark');
    os.set(false);
    expect(shown()).toBe('system light');
    pick('light');
    os.set(true);
    expect(shown()).toBe('light light');
  });

  it('is light in system where the browser has no matchMedia', () => {
    // @ts-expect-error -- an older browser, or a bare test page
    window.matchMedia = undefined;
    render(<Probe />);
    expect(shown()).toBe('system light');
  });

  it('gives a setColorMode that stays the same', () => {
    const setters = new Set<unknown>();
    const Setter = () => {
      setters.add(useColorMode({ storageKey }).setColorMode);
      return null;
    };
    render(
      <>
        <Setter />
        <Probe />
      </>
    );
    pick('dark');
    expect(setters.size).toBe(1);
  });

  it('keeps every component on the page in step', () => {
    render(
      <>
        <Probe name="one" />
        <Probe name="two" />
      </>
    );
    pick('dark', 'one');
    expect(shown('two')).toBe('dark dark');
    pick('system', 'two');
    expect(shown('one')).toBe('system light');
  });

  it('works in StrictMode, and stops listening once unmounted', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(
      <StrictMode>
        <Probe />
      </StrictMode>
    );
    pick('dark');
    expect(shown()).toBe('dark dark');
    unmount();
    const calls = (spy: MockInstance, type: string) =>
      spy.mock.calls.filter(([name]) => name === type).length;
    for (const type of ['storage', 'pageshow']) {
      expect(calls(add, type)).toBeGreaterThan(0);
      expect(calls(add, type)).toBe(calls(remove, type));
    }
    expect(os.listeners.size).toBe(0);
    // The choice outlives the control that made it.
    expect(root).toHaveAttribute('data-theme', 'dark');
  });
});

describe('useColorMode and other tabs', () => {
  it('takes on a choice made in another tab', () => {
    render(<Probe />);
    otherTab('dark');
    expect(shown()).toBe('dark dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
    otherTab('system');
    expect(shown()).toBe('system light');
    expect(root).not.toHaveAttribute('data-theme');
  });

  it.each([true, false])(
    'keeps the choice until a reload when another tab clears it, all of storage %s',
    all => {
      localStorage.setItem(storageKey, 'dark');
      const { unmount } = render(<Probe />);
      otherTab(null, all ? null : storageKey);
      expect(shown()).toBe('dark dark');
      expect(root).toHaveAttribute('data-theme', 'dark');
      // With nothing on the page using it, the choice is gone.
      unmount();
      root.removeAttribute('data-theme');
      render(
        <Theme colorMode="system">
          <Probe />
        </Theme>
      );
      expect(shown()).toBe('system light');
      expect(root).not.toHaveAttribute('data-theme');
    }
  );

  it('stays as it is when the storage holds what it held', () => {
    render(<Probe />);
    otherTab(null, null);
    expect(shown()).toBe('system light');
    expect(root).not.toHaveAttribute('data-theme');
  });

  it('hears nothing from storage it may not read', () => {
    render(<Probe />);
    const event = new StorageEvent('storage', {
      key: storageKey,
      storageArea: localStorage,
    });
    localStorage.setItem(storageKey, 'dark');
    const blocked = vi
      .spyOn(window, 'localStorage', 'get')
      .mockImplementation(() => {
        throw new DOMException('no', 'SecurityError');
      });
    act(() => {
      window.dispatchEvent(event);
    });
    blocked.mockRestore();
    expect(shown()).toBe('system light');
  });

  it('puts a choice another tab saved while it mounted on the page', async () => {
    localStorage.setItem(storageKey, 'light');
    // A layout effect runs after the hook wrote <html> and before it listens.
    const Meanwhile = () => {
      useClientLayoutEffect(() => localStorage.setItem(storageKey, 'dark'), []);
      return null;
    };
    render(
      <>
        <Probe />
        <Meanwhile />
      </>
    );
    await settle();
    expect(shown()).toBe('dark dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
  });

  it('leaves another key alone', () => {
    render(<Probe />);
    localStorage.setItem(storageKey, 'dark');
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'other', storageArea: localStorage })
      );
    });
    expect(shown()).toBe('system light');
  });

  it('reads the choice again when the Back button brings the page back', () => {
    render(<Probe />);
    localStorage.setItem(storageKey, 'dark');
    const pageShow = (persisted: boolean) =>
      act(() => {
        window.dispatchEvent(
          Object.assign(new Event('pageshow'), { persisted })
        );
      });
    pageShow(false);
    expect(shown()).toBe('system light');
    pageShow(true);
    expect(shown()).toBe('dark dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
  });

  it('reads the choice again on a mount after nothing was listening', () => {
    const { unmount } = render(<Probe />);
    pick('dark');
    unmount();
    localStorage.setItem(storageKey, 'light');
    render(<Probe />);
    expect(shown()).toBe('light light');
    expect(root).toHaveAttribute('data-theme', 'light');
  });
});

describe('useColorMode when storage says no', () => {
  const refuse = (method: 'getItem' | 'setItem') =>
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException('no', 'QuotaExceededError');
    });

  it('works from memory when storage is blocked', () => {
    refuse('getItem');
    refuse('setItem');
    const { unmount } = render(<Probe />);
    expect(shown()).toBe('system light');
    pick('dark');
    expect(shown()).toBe('dark dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
    unmount();
    render(<Probe />);
    expect(shown()).toBe('dark dark');
  });

  it('keeps a choice full storage refused over the older saved one', () => {
    localStorage.setItem(storageKey, 'light');
    refuse('setItem');
    const { unmount } = render(<Probe />);
    pick('dark');
    act(() => {
      window.dispatchEvent(
        Object.assign(new Event('pageshow'), { persisted: true })
      );
    });
    expect(shown()).toBe('dark dark');
    // Another tab clears localStorage, or a frame writes sessionStorage.
    act(() => {
      for (const init of [
        { key: null, storageArea: localStorage },
        { key: storageKey, storageArea: sessionStorage },
      ]) {
        window.dispatchEvent(new StorageEvent('storage', init));
      }
    });
    expect(shown()).toBe('dark dark');
    unmount();
    render(<Probe />);
    expect(shown()).toBe('dark dark');
  });
});

describe('useColorMode on a page that pins a scheme', () => {
  it('keeps the pin, and reports it as the mode, until a choice', () => {
    root.setAttribute('data-theme', 'light');
    os.dark = true;
    render(<Probe />);
    expect(shown()).toBe('light light');
    expect(root).toHaveAttribute('data-theme', 'light');
    expect(localStorage).toHaveLength(0);
    pick('dark');
    expect(shown()).toBe('dark dark');
  });

  it('keeps a picked system over the pin after a reload', () => {
    root.setAttribute('data-theme', 'light');
    os.dark = true;
    const { unmount } = render(<Probe />);
    pick('system');
    expect(shown()).toBe('system dark');
    unmount();
    // The next page load serves the pin again, and the script runs first.
    root.setAttribute('data-theme', 'light');
    new Function(getColorModeScript({ storageKey }))();
    expect(root).not.toHaveAttribute('data-theme');
    render(<Probe />);
    expect(shown()).toBe('system dark');
  });

  it('puts a saved system right for a script that ignores it', () => {
    // An older script knows light and dark only, so it leaves the pin.
    root.setAttribute('data-theme', 'light');
    localStorage.setItem(storageKey, 'system');
    os.dark = true;
    render(<Probe />);
    expect(root).not.toHaveAttribute('data-theme');
    expect(shown()).toBe('system dark');
  });

  it('follows the attribute when the page changes it', async () => {
    render(<Probe />);
    root.setAttribute('data-theme', 'dark');
    await settle();
    expect(shown()).toBe('dark dark');
  });
});

describe('useColorMode with a class prefix', () => {
  const Prefixed = ({ prefix = 'bestax-' }: { prefix?: string }) => (
    <ConfigProvider classPrefix={prefix}>
      <Probe />
    </ConfigProvider>
  );

  it('writes and clears both attributes', () => {
    render(<Prefixed />);
    pick('dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveAttribute('data-bestax-theme', 'dark');
    pick('system');
    expect(root).not.toHaveAttribute('data-theme');
    expect(root).not.toHaveAttribute('data-bestax-theme');
  });

  it('reads the attribute a prefixed stylesheet reads', () => {
    root.setAttribute('data-theme', 'light');
    root.setAttribute('data-bestax-theme', 'dark');
    render(<Prefixed />);
    expect(shown()).toBe('dark dark');
  });

  it('takes no scheme from an attribute that stylesheet ignores', () => {
    root.setAttribute('data-theme', 'light');
    os.dark = true;
    render(<Prefixed />);
    expect(shown()).toBe('system dark');
  });

  it('writes both attributes for a choice made in another tab', () => {
    render(<Prefixed />);
    otherTab('dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveAttribute('data-bestax-theme', 'dark');
  });

  it('writes only data-theme, and warns, for a prefix no attribute takes', () => {
    render(<Prefixed prefix="my app " />);
    pick('dark');
    expect(shown()).toBe('dark dark');
    expect(root.getAttributeNames()).toEqual(['data-theme']);
    expect(consoleWarn).toHaveBeenCalledTimes(1);
    expect(consoleWarn.mock.calls[0][0]).toContain('class prefix "my app "');
  });
});

describe('useColorMode with two storage keys', () => {
  it('keeps a choice for each, lets the last one win, and warns', async () => {
    render(
      <>
        <Probe name="one" storageKey={`${storageKey}-a`} />
        <Probe name="two" storageKey={`${storageKey}-b`} />
      </>
    );
    expect(consoleWarn).toHaveBeenCalledTimes(1);
    expect(consoleWarn.mock.calls[0][0]).toContain('more than one storageKey');
    pick('dark', 'one');
    pick('light', 'two');
    await settle();
    expect(root).toHaveAttribute('data-theme', 'light');
    // Each still says what's on screen, a system the other key chose included.
    pick('system', 'two');
    await settle();
    expect(shown('one')).toBe('dark light');
    pick('light', 'two');
    await settle();
    expect(shown('one')).toBe('dark light');
    expect(shown('two')).toBe('light light');
  });

  it('says nothing when a component changes its key', () => {
    const { rerender } = render(<Probe storageKey={`${storageKey}-a`} />);
    rerender(<Probe storageKey={`${storageKey}-b`} />);
    pick('dark');
    expect(localStorage.getItem(`${storageKey}-b`)).toBe('dark');
    expect(consoleWarn).not.toHaveBeenCalled();
  });
});

describe('useColorMode and Theme', () => {
  /** An app that hands the mode on to its Theme, as the templates do. */
  const Passing = ({ isRoot = true }: { isRoot?: boolean }) => {
    const { colorMode } = useColorMode({ storageKey });
    return (
      <Theme isRoot={isRoot} colorMode={colorMode}>
        <Probe />
      </Theme>
    );
  };

  describe.each([
    ['', ['data-theme']],
    ['bestax-', ['data-theme', 'data-bestax-theme']],
  ])('with the class prefix %j', (prefix, names) => {
    const values = () => names.map(name => root.getAttribute(name));
    const all = (value: string | null) => names.map(() => value);
    const app = (children: ReactNode) => (
      <ConfigProvider classPrefix={prefix}>{children}</ConfigProvider>
    );

    it.each([true, false])(
      'agrees with a Theme it feeds, isRoot %s',
      isRoot => {
        localStorage.setItem(storageKey, 'dark');
        const { rerender } = render(app(<Passing isRoot={isRoot} />));
        expect(values()).toEqual(all('dark'));
        for (const mode of ['light', 'system', 'dark'] as const) {
          pick(mode);
          expect(values()).toEqual(all(mode === 'system' ? null : mode));
        }
        // The Theme goes, and the visitor's choice stays.
        rerender(app(<Probe />));
        expect(values()).toEqual(all('dark'));
        expect(shown()).toBe('dark dark');
      }
    );

    it.each([true, false])(
      'gives way to a Theme that pins a scheme, isRoot %s, and comes back',
      async isRoot => {
        localStorage.setItem(storageKey, 'light');
        const page = (pinned: boolean) =>
          app(
            <>
              {pinned && (
                <Theme isRoot={isRoot} colorMode="dark">
                  pinned
                </Theme>
              )}
              <Probe key="probe" />
            </>
          );
        // Both on the first render, the Theme's scheme shows, though the hook's
        // effects run after its own.
        const { rerender } = render(page(true));
        await settle();
        expect(values()).toEqual(all('dark'));
        expect(shown()).toBe('light dark');
        rerender(page(false));
        await settle();
        expect(values()).toEqual(all('light'));
        expect(shown()).toBe('light light');
        // And when it mounts later.
        rerender(page(true));
        await settle();
        expect(values()).toEqual(all('dark'));
        // A choice made under it shows at once, and outlasts it.
        pick('system');
        expect(values()).toEqual(all(null));
        rerender(page(false));
        await settle();
        expect(values()).toEqual(all(null));
        expect(shown()).toBe('system light');
      }
    );

    it('shows a saved choice through a Theme fixed to system', async () => {
      localStorage.setItem(storageKey, 'dark');
      const page = (route: boolean) =>
        app(
          <Theme isRoot colorMode="system">
            <Probe />
            {route && <Theme colorMode="system">route</Theme>}
          </Theme>
        );
      const { rerender } = render(page(false));
      await settle();
      expect(values()).toEqual(all('dark'));
      expect(shown()).toBe('dark dark');
      rerender(page(true));
      await settle();
      expect(values()).toEqual(all('dark'));
      otherTab('light');
      expect(values()).toEqual(all('light'));
      rerender(page(false));
      await settle();
      expect(values()).toEqual(all('light'));
      pick('system');
      expect(values()).toEqual(all(null));
      expect(shown()).toBe('system light');
    });

    it('shows a pinned scheme through a Theme fixed to system', async () => {
      names.forEach(name => root.setAttribute(name, 'dark'));
      render(
        app(
          <Theme isRoot colorMode="system">
            <Probe />
          </Theme>
        )
      );
      await settle();
      expect(values()).toEqual(all('dark'));
      expect(shown()).toBe('dark dark');
    });

    it('keeps a pick over a fixed Theme when one inside it goes', async () => {
      const page = (route: boolean) =>
        app(
          <Theme isRoot colorMode="dark">
            <Probe />
            {route && <Theme colorMode="system">route</Theme>}
          </Theme>
        );
      const { rerender } = render(page(false));
      pick('light');
      rerender(page(true));
      rerender(page(false));
      await settle();
      expect(values()).toEqual(all('light'));
      expect(shown()).toBe('light light');
    });

    it('leaves a fixed Theme alone for a choice in another tab', async () => {
      const page = (pinned: boolean) =>
        app(
          <>
            {pinned && <Theme colorMode="dark">pinned</Theme>}
            <Probe key="probe" />
          </>
        );
      const { rerender } = render(page(true));
      otherTab('light');
      await settle();
      expect(values()).toEqual(all('dark'));
      expect(shown()).toBe('light dark');
      rerender(page(false));
      await settle();
      expect(values()).toEqual(all('light'));
    });

    it('keeps a pinned page through a Theme that is fed the mode', async () => {
      names.forEach(name => root.setAttribute(name, 'dark'));
      const { rerender } = render(app(<Passing />));
      await settle();
      expect(values()).toEqual(all('dark'));
      expect(shown()).toBe('dark dark');
      rerender(app(<Probe />));
      expect(values()).toEqual(all('dark'));
    });
  });

  it('leaves a Theme with no colorMode out of it', () => {
    localStorage.setItem(storageKey, 'dark');
    const { unmount } = render(
      <Theme isRoot primaryH="10">
        <Probe />
      </Theme>
    );
    expect(root).toHaveAttribute('data-theme', 'dark');
    unmount();
    expect(root).toHaveAttribute('data-theme', 'dark');
  });
});

describe('useColorMode after a server render', () => {
  let app: Root | undefined;
  let host: HTMLElement | undefined;

  afterEach(() => {
    act(() => app?.unmount());
    host?.remove();
  });

  /**
   * Puts a server's markup on the page. It's written out, since a render
   * here would have a window, which a server doesn't. Hydrating it fails if
   * it isn't what the component renders first, and ColorMode.ssr.test.tsx
   * holds the server to the same words with no window.
   */
  const serve = (markup: string) => {
    host = document.createElement('div');
    host.innerHTML = markup;
    document.body.append(host);
  };

  const hydrate = (element: ReactNode, markup: string) => {
    serve(markup);
    act(() => {
      app = hydrateRoot(host!, element, {
        onRecoverableError: error => {
          throw error;
        },
      });
    });
  };

  it.each(['light', 'dark', 'system'])(
    'hydrates with no mismatch for a saved %s',
    mode => {
      os.dark = true;
      localStorage.setItem(storageKey, mode);
      new Function(getColorModeScript({ storageKey }))();
      hydrate(
        <Probe />,
        '<div data-testid="probe"><p>system light</p>' +
          '<button>light</button><button>dark</button>' +
          '<button>system</button></div>'
      );
      expect(shown()).toBe(
        mode === 'system' ? 'system dark' : `${mode} ${mode}`
      );
      // afterEach holds console.error, where React reports a mismatch, to
      // no calls.
    }
  );

  it('corrects the page before a paint, a Theme it feeds included', async () => {
    localStorage.setItem(storageKey, 'dark');
    new Function(getColorModeScript({ storageKey }))();
    const App = () => {
      const { colorMode, scheme } = useColorMode({ storageKey });
      return (
        <Theme isRoot colorMode={colorMode}>
          <p>{`${colorMode} ${scheme}`}</p>
        </Theme>
      );
    };
    serve('<p>system light</p>');
    // Outside `act`, which would run the passive effects too. The Theme takes
    // the attribute off as it hydrates, and the observer reports that in a
    // microtask right after the commit, before anything can be painted.
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    const afterCommit = await new Promise<string>(resolve => {
      new MutationObserver((_, observer) => {
        observer.disconnect();
        resolve(
          `${host!.querySelector('p')?.textContent} ` +
            root.getAttribute('data-theme')
        );
      }).observe(root, { attributes: true });
      app = hydrateRoot(host!, <App />);
    });
    vi.unstubAllGlobals();
    expect(afterCommit).toBe('dark dark dark');
  });

  it('keeps a pinned page through a Theme that is fed the mode', () => {
    root.setAttribute('data-theme', 'dark');
    const App = () => {
      const { colorMode, scheme } = useColorMode({ storageKey });
      return (
        <Theme isRoot colorMode={colorMode}>
          <div data-testid="probe">
            <p>{`${colorMode} ${scheme}`}</p>
          </div>
        </Theme>
      );
    };
    hydrate(<App />, '<div data-testid="probe"><p>system light</p></div>');
    expect(shown()).toBe('dark dark');
    expect(root).toHaveAttribute('data-theme', 'dark');
  });
});
