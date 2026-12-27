import React, { forwardRef } from 'react';
import {
  SegmentedControl,
  type SegmentedControlProps,
} from './SegmentedControl';
import { MoonIcon, ScreenIcon, SunIcon } from '../helpers/colorModeIcons';
import type { ColorMode } from '../helpers/colorModeScript';
import { iconFromProp } from '../helpers/iconGlyph';
import { useColorMode } from '../helpers/useColorMode';

/**
 * The strings ColorModeSwitch shows and announces, each with an English
 * default. A key left out, or set to an empty string, keeps its default.
 */
export interface ColorModeSwitchLabels {
  /**
   * The group's name, for a screen reader. An `aria-label` or
   * `aria-labelledby` on the switch replaces it.
   * @defaultValue 'Color scheme'
   */
  group?: string;
  /**
   * The light choice.
   * @defaultValue 'Light'
   */
  light?: string;
  /**
   * The dark choice.
   * @defaultValue 'Dark'
   */
  dark?: string;
  /**
   * The choice that follows the OS.
   * @defaultValue 'System'
   */
  system?: string;
}

/**
 * The glyphs ColorModeSwitch draws. A string is an `Icon` name, from the icon
 * library `ConfigProvider` sets.
 */
export interface ColorModeSwitchIcons {
  /** Beside the light choice. A sun by default. */
  light?: React.ReactNode;
  /** Beside the dark choice. A moon by default. */
  dark?: React.ReactNode;
  /** Beside the system choice. A screen by default. */
  system?: React.ReactNode;
}

/**
 * Props for the ColorModeSwitch component. The helper props, the other
 * `<div>` attributes and the `ref` all land on the row.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the row's `<div>`.
 * @extraProp {string} [aria-label] - Names the group for a screen reader. Without it or `aria-labelledby`, the name is `labels.group`, or "Color scheme".
 */
export interface ColorModeSwitchProps extends Omit<
  SegmentedControlProps,
  'value' | 'defaultValue' | 'onChange' | 'children'
> {
  /**
   * The `localStorage` key the choice is saved under. Give `useColorMode`,
   * every other control and `getColorModeScript` the same one.
   * @defaultValue 'theme'
   */
  storageKey?: string;
  /**
   * Shows each choice's word beside its glyph. Turned off, each is a glyph
   * alone, named by its word through `aria-label`.
   * @defaultValue true
   */
  showLabel?: boolean;
  /** Translations for the three choices and the group's name. */
  labels?: ColorModeSwitchLabels;
  /**
   * Glyphs of your own, in place of the sun, the moon and the screen, which
   * are drawn as SVG and need no icon font.
   */
  icons?: ColorModeSwitchIcons;
}

/** The choices in order, each with its default word and glyph. */
const choices: { mode: ColorMode; label: string; Glyph: React.FC }[] = [
  { mode: 'light', label: 'Light', Glyph: SunIcon },
  { mode: 'dark', label: 'Dark', Glyph: MoonIcon },
  { mode: 'system', label: 'System', Glyph: ScreenIcon },
];

/**
 * The `ColorModeSwitch` component renders the light, dark and system choices as three segments, and remembers the one a visitor picks.
 *
 * It's `useColorMode` on a `SegmentedControl`, so it needs no `Theme`, takes
 * the same colors and sizes, and is a named radio group with the same keys.
 * It stays in step with every `ColorModeToggle`, `ColorModeSwitch` and
 * `useColorMode` that shares its `storageKey`, in every open tab.
 *
 * The server can't know a visitor's choice, so its markup always has System
 * checked, until React hydrates it.
 *
 * @function
 * @param {ColorModeSwitchProps} props - Props for the ColorModeSwitch component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the row's `<div>`.
 * @returns {JSX.Element} The rendered switch.
 *
 * @example
 * <ColorModeSwitch size="small" />
 *
 * @example
 * <ColorModeSwitch showLabel={false} labels={{ system: 'Auto' }} />
 */
export const ColorModeSwitch = forwardRef<HTMLDivElement, ColorModeSwitchProps>(
  function ColorModeSwitch(
    { storageKey, showLabel = true, labels, icons, ...props },
    ref
  ) {
    const { colorMode, setColorMode } = useColorMode({ storageKey });
    // `aria-labelledby` names the group on its own.
    const groupLabel =
      props['aria-label'] ||
      (props['aria-labelledby'] ? undefined : labels?.group || 'Color scheme');

    return (
      <SegmentedControl
        {...props}
        ref={ref}
        aria-label={groupLabel}
        value={colorMode}
        onChange={value => setColorMode(value as ColorMode)}
      >
        {choices.map(({ mode, label, Glyph }) => {
          const word = labels?.[mode] || label;
          return (
            <SegmentedControl.Segment
              key={mode}
              value={mode}
              aria-label={showLabel ? undefined : word}
              // `onChange` skips the checked one, but a Theme can have the
              // page in another scheme, and this puts the choice over it.
              onClick={
                mode === colorMode ? () => setColorMode(mode) : undefined
              }
            >
              {iconFromProp(icons?.[mode] ?? <Glyph />)}
              {showLabel && <span>{word}</span>}
            </SegmentedControl.Segment>
          );
        })}
      </SegmentedControl>
    );
  }
);

ColorModeSwitch.displayName = 'ColorModeSwitch';

export default ColorModeSwitch;
