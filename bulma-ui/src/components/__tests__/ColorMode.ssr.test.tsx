/**
 * @vitest-environment node
 *
 * SSR coverage for the color mode hook, controls and script, where `document`
 * and `localStorage` are undefined: a render that read either fails here
 * instead of passing by accident under jsdom.
 */
import { renderToString } from 'react-dom/server';
import type { MockInstance } from 'vitest';
import { ColorModeSwitch } from '../ColorModeSwitch';
import { ColorModeToggle } from '../ColorModeToggle';
import { ConfigProvider } from '../../helpers/Config';
import { Theme } from '../../helpers/Theme';
import { getColorModeScript } from '../../helpers/colorModeScript';
import { useColorMode } from '../../helpers/useColorMode';

describe('the color mode controls on the server (node environment)', () => {
  // React reports here what a server render does wrong. React 18 says so of a
  // layout effect too, which a server never runs.
  let consoleError: MockInstance<typeof console.error>;
  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('renders the toggle as it is on a light page', () => {
    const html = renderToString(<ColorModeToggle />);
    expect(html).toContain('aria-label="Switch to dark mode"');
    expect(html).toContain('<span class="icon" aria-hidden="true"><svg');
  });

  it('renders the switch with System checked and in the tab order', () => {
    const html = renderToString(<ColorModeSwitch />);
    expect(html).toContain('role="radiogroup"');
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-checked="true"[^>]*tabindex="0"/i);
    expect(html).toMatch(/tabindex="0"[^>]*>(?:(?!<button).)*System/i);
  });

  it('says system and light, and setting a mode there does nothing', () => {
    const Probe = () => {
      const { colorMode, scheme, setColorMode } = useColorMode();
      setColorMode('dark');
      return <p>{`${colorMode} ${scheme}`}</p>;
    };
    expect(renderToString(<Probe />)).toBe('<p>system light</p>');
    expect(renderToString(<Probe />)).toBe('<p>system light</p>');
  });

  it('feeds a Theme system, under a class prefix too', () => {
    const App = () => {
      const { colorMode, scheme } = useColorMode();
      return (
        <Theme isRoot colorMode={colorMode}>
          <p>{`${colorMode} ${scheme}`}</p>
        </Theme>
      );
    };
    expect(renderToString(<App />)).toBe('<p>system light</p>');
    expect(
      renderToString(
        <ConfigProvider classPrefix="bestax-">
          <App />
        </ConfigProvider>
      )
    ).toBe('<p>system light</p>');
  });

  it('writes the script', () => {
    expect(getColorModeScript()).toContain('localStorage.getItem("theme")');
  });
});
