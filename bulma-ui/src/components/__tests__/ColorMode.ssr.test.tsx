/**
 * @vitest-environment node
 *
 * SSR coverage for the color mode hook, controls and script, where `document`
 * and `localStorage` are undefined: a render that read either fails here
 * instead of passing by accident under jsdom.
 */
import { renderToString } from 'react-dom/server';
import { ColorModeSwitch } from '../ColorModeSwitch';
import { ColorModeToggle } from '../ColorModeToggle';
import { getColorModeScript } from '../../helpers/colorModeScript';
import { useColorMode } from '../../helpers/useColorMode';

describe('the color mode controls on the server (node environment)', () => {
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

  it('writes the script', () => {
    expect(getColorModeScript()).toContain('localStorage.getItem("theme")');
  });
});
