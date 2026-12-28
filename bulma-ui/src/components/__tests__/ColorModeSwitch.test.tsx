import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorModeSwitch, type ColorModeSwitchProps } from '../ColorModeSwitch';
import { ConfigProvider } from '../../helpers/Config';
import { Theme } from '../../helpers/Theme';

const root = document.documentElement;
const group = () => screen.getByRole('radiogroup');
const choice = (name: string) => screen.getByRole('radio', { name });

afterEach(() => {
  localStorage.clear();
  for (const name of root.getAttributeNames()) root.removeAttribute(name);
});

describe('ColorModeSwitch', () => {
  it('is a named group of three, with System checked to begin with', () => {
    render(<ColorModeSwitch />);
    expect(group()).toHaveAccessibleName('Color scheme');
    expect(
      screen.getAllByRole('radio').map(segment => segment.textContent)
    ).toEqual(['Light', 'Dark', 'System']);
    expect(choice('System')).toBeChecked();
    // Drawn, so no icon font is needed.
    expect(
      group().querySelectorAll('.icon[aria-hidden="true"] svg')
    ).toHaveLength(3);
    expect(group().querySelector('i')).toBeNull();
  });

  it('picks and saves a choice, by pointer and by keyboard', async () => {
    render(<ColorModeSwitch />);
    await userEvent.click(choice('Dark'));
    expect(choice('Dark')).toBeChecked();
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    await userEvent.keyboard('{ArrowRight}');
    expect(choice('System')).toBeChecked();
    expect(choice('System')).toHaveFocus();
    expect(root).not.toHaveAttribute('data-theme');
    expect(localStorage.getItem('theme')).toBe('system');
  });

  it('puts the checked choice over a Theme that hides it', async () => {
    localStorage.setItem('theme', 'light');
    render(
      <Theme colorMode="dark">
        <ColorModeSwitch />
      </Theme>
    );
    expect(choice('Light')).toBeChecked();
    expect(root).toHaveAttribute('data-theme', 'dark');
    await userEvent.click(choice('Light'));
    expect(root).toHaveAttribute('data-theme', 'light');
  });

  it('starts on the saved choice', () => {
    localStorage.setItem('theme', 'light');
    render(<ColorModeSwitch />);
    expect(choice('Light')).toBeChecked();
  });

  it('takes translations, and keeps the default for one left out', () => {
    render(
      <ColorModeSwitch
        labels={{ group: 'Thème', light: 'Clair', dark: 'Sombre', system: '' }}
      />
    );
    expect(group()).toHaveAccessibleName('Thème');
    expect(choice('Clair')).toBeInTheDocument();
    expect(choice('Sombre')).toBeInTheDocument();
    expect(choice('System')).toBeInTheDocument();
  });

  it('keeps each name with the words turned off', () => {
    render(<ColorModeSwitch showLabel={false} labels={{ system: 'Auto' }} />);
    expect(group()).toHaveTextContent('');
    for (const name of ['Light', 'Dark', 'Auto']) {
      expect(choice(name)).toHaveAttribute('aria-label', name);
    }
  });

  it('is named by an aria-label or aria-labelledby it is given', () => {
    const { rerender } = render(<ColorModeSwitch aria-label="Appearance" />);
    expect(group()).toHaveAccessibleName('Appearance');
    rerender(
      <>
        <h2 id="heading">Theme</h2>
        <ColorModeSwitch aria-labelledby="heading" />
      </>
    );
    expect(group()).toHaveAccessibleName('Theme');
    expect(group()).not.toHaveAttribute('aria-label');
  });

  it('draws the icons it is given', () => {
    render(<ColorModeSwitch icons={{ system: 'laptop' }} />);
    expect(choice('System').querySelector('.icon > i')).toHaveClass(
      'fa-laptop'
    );
    expect(choice('Light').querySelector('.icon > svg')).not.toBeNull();
  });

  it("takes SegmentedControl's props and a ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ColorModeSwitch
        ref={ref}
        size="small"
        color="primary"
        isCentered
        className="mine"
        mt="4"
      />
    );
    expect(ref.current).toBe(group());
    expect(group()).toHaveClass(
      'buttons',
      'has-addons',
      'are-small',
      'is-centered',
      'mine',
      'mt-4'
    );
    expect(choice('System')).toHaveClass('is-primary', 'is-selected');
  });

  it('prefixes its classes and writes the prefixed attribute', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <ColorModeSwitch />
      </ConfigProvider>
    );
    expect(group()).toHaveClass('bestax-buttons', 'bestax-has-addons');
    fireEvent.click(choice('Dark'));
    expect(choice('Dark')).toHaveClass('bestax-button', 'bestax-is-selected');
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveAttribute('data-bestax-theme', 'dark');
  });

  it('refuses the props that hold the value', () => {
    // @ts-expect-error -- the choice comes from useColorMode
    const value: ColorModeSwitchProps = { value: 'dark' };
    // @ts-expect-error -- read useColorMode to follow the choice
    const onChange: ColorModeSwitchProps = { onChange: () => {} };
    expect([value, onChange]).toHaveLength(2);
  });
});
