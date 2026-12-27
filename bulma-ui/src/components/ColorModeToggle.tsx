import React, { forwardRef } from 'react';
import type { ButtonOwnProps } from '../elements/Button';
import { IconButton, type IconButtonProps } from '../elements/IconButton';
import { MoonIcon, SunIcon } from '../helpers/colorModeIcons';
import { useColorMode } from '../helpers/useColorMode';

/**
 * The names ColorModeToggle takes, each with an English default. A key left
 * out, or set to an empty string, keeps its default.
 */
export interface ColorModeToggleLabels {
  /**
   * The button's name while the page is dark, when a press makes it light.
   * @defaultValue 'Switch to light mode'
   */
  light?: string;
  /**
   * The button's name while the page is light, when a press makes it dark.
   * @defaultValue 'Switch to dark mode'
   */
  dark?: string;
}

/**
 * The glyphs ColorModeToggle draws, each keyed by the scheme a press gives. A
 * string is an `Icon` name, from the icon library `ConfigProvider` sets.
 */
export interface ColorModeToggleIcons {
  /** Drawn while the page is dark. A sun by default. */
  light?: React.ReactNode;
  /** Drawn while the page is light. A moon by default. */
  dark?: React.ReactNode;
}

/**
 * Props for the ColorModeToggle component. The helper props, the other button
 * attributes and the `ref` land on the `<button>`.
 *
 * @extraProp {'button' | 'submit' | 'reset'} [type=button] - `button` unless you pass `submit` or `reset`.
 * @extraProp {string} [aria-label] - Replaces the name from `labels` in both states. A name that doesn't change can't say what a press does, so set `labels` instead.
 * @extraProp {React.MouseEventHandler<HTMLButtonElement>} [onClick] - Runs before the switch. An `onClick` that calls `preventDefault()` stops it.
 * @extraProp {React.Ref<HTMLButtonElement>} [ref] - Ref forwarded to the `<button>`.
 */
export interface ColorModeToggleProps
  extends
    Omit<ButtonOwnProps, 'children'>,
    Omit<
      React.ButtonHTMLAttributes<HTMLButtonElement>,
      keyof ButtonOwnProps | 'value'
    > {
  /**
   * The `localStorage` key the choice is saved under. Give `useColorMode`,
   * every other control and `getColorModeScript` the same one.
   * @defaultValue 'theme'
   */
  storageKey?: string;
  /** Translations for the button's name. */
  labels?: ColorModeToggleLabels;
  /**
   * Glyphs of your own, in place of the sun and the moon, which are drawn as
   * SVG and need no icon font.
   */
  icons?: ColorModeToggleIcons;
  /**
   * Displays a loading spinner in place of the glyph and holds the button
   * still, so a press changes nothing and `onClick` doesn't run, until it's
   * cleared. The button stays focusable, with `aria-busy` and `aria-disabled`
   * to say it won't respond.
   */
  isLoading?: boolean;
  /**
   * Draws Bulma's static look and stops the pointer. It's still a tab stop
   * that Enter and Space press, so use `isDisabled` to stop the switch.
   */
  isStatic?: boolean;
  /** Disables the button, with the `disabled` attribute. */
  isDisabled?: boolean;
}

/**
 * The `ColorModeToggle` component renders one icon button that switches the page between light and dark, and remembers the choice.
 *
 * It flips the scheme on screen, so the first press always changes the page,
 * whether the scheme came from the visitor, the page or the OS. A press picks
 * light or dark, never the system's: `ColorModeSwitch` offers all three. Its
 * name and its glyph both say what a press gives, so a light page shows a
 * moon named "Switch to dark mode". It's `useColorMode` on an `IconButton`,
 * so it needs no `Theme` and takes `IconButton`'s colors and sizes.
 *
 * The server can't know a visitor's choice, so its markup always shows the
 * moon, until React hydrates it.
 *
 * @function
 * @param {ColorModeToggleProps} props - Props for the ColorModeToggle component.
 * @param {React.Ref<HTMLButtonElement>} ref - Forwarded ref to the `<button>`.
 * @returns {JSX.Element} The rendered button.
 *
 * @example
 * <ColorModeToggle />
 *
 * @example
 * <ColorModeToggle labels={{ light: 'Mode clair', dark: 'Mode sombre' }} />
 */
export const ColorModeToggle = forwardRef<
  HTMLButtonElement,
  ColorModeToggleProps
>(function ColorModeToggle(
  { storageKey, labels, icons, onClick, ...props },
  ref
) {
  const { scheme, setColorMode } = useColorMode({ storageKey });
  const next = scheme === 'dark' ? 'light' : 'dark';
  const name =
    next === 'light'
      ? labels?.light || 'Switch to light mode'
      : labels?.dark || 'Switch to dark mode';
  const glyph =
    next === 'light'
      ? (icons?.light ?? <SunIcon />)
      : (icons?.dark ?? <MoonIcon />);

  // The caller's onClick runs first, so a `preventDefault()` there stops the
  // switch, as it stops CopyButton's copy.
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) setColorMode(next);
  };

  // IconButton's types refuse `aria-label` beside `aria-labelledby`, which a
  // caller here may pass, and the browser then names it by the latter.
  return (
    <IconButton
      {...({
        ...props,
        'aria-label': props['aria-label'] || name,
      } as IconButtonProps)}
      ref={ref}
      as="button"
      icon={glyph}
      onClick={handleClick}
    />
  );
});

ColorModeToggle.displayName = 'ColorModeToggle';

export default ColorModeToggle;
