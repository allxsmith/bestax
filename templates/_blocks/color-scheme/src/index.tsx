/**
 * Light, dark or the system's scheme, kept between visits. `store.ts` holds
 * the mode and works outside React; this file gives React its hook and the
 * two controls a site shows: a one-button toggle for the navbar and a light,
 * dark and system switch for the footer. Hand the mode to bestax's `Theme`
 * at the root:
 *
 *   const { mode } = useColorMode();
 *   return <Theme isRoot colorMode={mode}>...</Theme>;
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useSyncExternalStore } from 'react';
import { Icon, IconButton, SegmentedControl } from '@allxsmith/bestax-bulma';
import {
  getMode,
  getScheme,
  isColorMode,
  setMode,
  subscribe,
  type ColorMode,
  type Scheme,
} from './store';

export {
  getMode,
  getScheme,
  isColorMode,
  setMode,
  subscribe,
  SCHEME_KEY,
  type ColorMode,
  type Scheme,
} from './store';

/**
 * The mode the visitor picked, the scheme on screen, and `setMode`. A server
 * render has no saved choice, so there it is `system` and `light`.
 */
export function useColorMode(): {
  mode: ColorMode;
  scheme: Scheme;
  setMode: (mode: ColorMode) => void;
} {
  const mode = useSyncExternalStore(
    subscribe,
    getMode,
    () => 'system' as const
  );
  const scheme = useSyncExternalStore(
    subscribe,
    getScheme,
    () => 'light' as const
  );
  return { mode, scheme, setMode };
}

/**
 * One button that flips the scheme on screen, for a navbar: a moon in light
 * mode and a sun in dark mode.
 */
export function SchemeToggle({
  isInverted,
  className,
}: {
  /** For a navbar on a dark band: white, outlined. */
  isInverted?: boolean;
  className?: string;
}) {
  const { scheme } = useColorMode();
  const next = scheme === 'dark' ? 'light' : 'dark';
  return (
    <IconButton
      icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      color={isInverted ? 'white' : undefined}
      isOutlined={isInverted}
      className={className}
      onClick={() => setMode(next)}
    />
  );
}

const CHOICES: [ColorMode, string, string][] = [
  ['light', 'Light', 'sun'],
  ['dark', 'Dark', 'moon'],
  ['system', 'System', 'desktop'],
];

/** Light, dark or system, as three segments, for a footer. */
export function SchemeSwitch({ className }: { className?: string }) {
  const { mode } = useColorMode();
  return (
    <SegmentedControl
      aria-label="Color scheme"
      color="primary"
      size="small"
      value={mode}
      onChange={value => {
        if (isColorMode(value)) setMode(value);
      }}
      className={className}
    >
      {CHOICES.map(([value, label, icon]) => (
        <SegmentedControl.Segment key={value} value={value}>
          <Icon name={icon} />
          <span>{label}</span>
        </SegmentedControl.Segment>
      ))}
    </SegmentedControl>
  );
}
