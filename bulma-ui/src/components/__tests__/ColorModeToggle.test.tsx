import { createRef, type MouseEvent } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorModeToggle, type ColorModeToggleProps } from '../ColorModeToggle';
import { ColorModeSwitch } from '../ColorModeSwitch';
import { ConfigProvider } from '../../helpers/Config';

const root = document.documentElement;
const button = () => screen.getByRole('button');

/** What the glyph draws, to tell the sun, which has a disc, from the moon. */
const drawsSun = () => button().querySelector('.icon svg circle') !== null;

afterEach(() => {
  localStorage.clear();
  for (const name of root.getAttributeNames()) root.removeAttribute(name);
});

describe('ColorModeToggle', () => {
  it('offers dark on a light page, then light on a dark one', async () => {
    render(<ColorModeToggle />);
    expect(button()).toHaveAccessibleName('Switch to dark mode');
    expect(drawsSun()).toBe(false);
    await userEvent.click(button());
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(button()).toHaveAccessibleName('Switch to light mode');
    expect(drawsSun()).toBe(true);
    expect(button()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(root).toHaveAttribute('data-theme', 'light');
  });

  it('changes a page that pins a scheme on the first press', () => {
    root.setAttribute('data-theme', 'dark');
    render(<ColorModeToggle />);
    expect(button()).toHaveAccessibleName('Switch to light mode');
    fireEvent.click(button());
    expect(root).toHaveAttribute('data-theme', 'light');
  });

  it('is an icon button that never submits, and takes its props', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <ColorModeToggle
        ref={ref}
        color="white"
        isOutlined
        size="small"
        className="mine"
        mr="2"
        data-testid="toggle"
      />
    );
    expect(ref.current).toBe(button());
    expect(button()).toHaveClass(
      'button',
      'icon-button',
      'is-white',
      'is-outlined',
      'is-small',
      'mine',
      'mr-2'
    );
    expect(button()).toHaveAttribute('type', 'button');
    expect(button()).toHaveAttribute('data-testid', 'toggle');
    expect(button().querySelector('.icon')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    // No icon font: the glyph is drawn.
    expect(button().querySelector('i')).toBeNull();
  });

  it('takes translations, and keeps the default for an empty one', () => {
    render(<ColorModeToggle labels={{ dark: 'Mode sombre', light: '' }} />);
    expect(button()).toHaveAccessibleName('Mode sombre');
    fireEvent.click(button());
    expect(button()).toHaveAccessibleName('Switch to light mode');
  });

  it('is named by an aria-label or aria-labelledby it is given', () => {
    const { rerender } = render(<ColorModeToggle aria-label="Colors" />);
    expect(button()).toHaveAccessibleName('Colors');
    rerender(
      <>
        <span id="heading">Appearance</span>
        <ColorModeToggle aria-labelledby="heading" />
      </>
    );
    expect(button()).toHaveAccessibleName('Appearance');
  });

  it('draws the icons it is given, by name from the icon library', () => {
    render(
      <ConfigProvider iconLibrary="mdi">
        <ColorModeToggle
          icons={{ dark: 'weather-night', light: <b>light</b> }}
        />
      </ConfigProvider>
    );
    expect(button().querySelector('.icon > i')).toHaveClass(
      'mdi-weather-night'
    );
    fireEvent.click(button());
    expect(button().querySelector('.icon > b')).toHaveTextContent('light');
  });

  it('runs onClick first, and preventDefault stops the switch', () => {
    const onClick = vi.fn((event: MouseEvent) => {
      expect(root).not.toHaveAttribute('data-theme');
      event.preventDefault();
    });
    render(<ColorModeToggle onClick={onClick} />);
    fireEvent.click(button());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(root).not.toHaveAttribute('data-theme');
  });

  it('switches nothing while disabled', () => {
    render(<ColorModeToggle isDisabled />);
    fireEvent.click(button());
    expect(root).not.toHaveAttribute('data-theme');
  });

  it('switches nothing while loading, and runs no onClick', () => {
    const onClick = vi.fn();
    render(<ColorModeToggle isLoading onClick={onClick} />);
    fireEvent.click(button());
    expect(onClick).not.toHaveBeenCalled();
    expect(root).not.toHaveAttribute('data-theme');
    expect(button()).toHaveAttribute('aria-busy', 'true');
    expect(button()).toHaveAttribute('aria-disabled', 'true');
  });

  it('saves under the storageKey, and moves a switch that shares it', () => {
    render(
      <>
        <ColorModeToggle storageKey="docs-mode" />
        <ColorModeSwitch storageKey="docs-mode" />
      </>
    );
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    fireEvent.click(button());
    expect(localStorage.getItem('docs-mode')).toBe('dark');
    expect(localStorage.getItem('theme')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
    expect(button()).toHaveAccessibleName('Switch to dark mode');
  });

  it('prefixes its classes and writes the prefixed attribute', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <ColorModeToggle />
      </ConfigProvider>
    );
    expect(button()).toHaveClass('bestax-button', 'bestax-icon-button');
    expect(button().querySelector('.bestax-icon')).not.toBeNull();
    fireEvent.click(button());
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveAttribute('data-bestax-theme', 'dark');
  });

  it('refuses the props it sets itself', () => {
    // @ts-expect-error -- it draws its own glyph
    const children: ColorModeToggleProps = { children: 'x' };
    expect(children).toBeDefined();
  });
});
