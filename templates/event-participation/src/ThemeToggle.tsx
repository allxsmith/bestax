import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import { setMode, useColorMode } from './blocks/color-scheme';

/**
 * The round button in the corner that switches between the light and dark
 * schemes. Its name stays "Dark mode" and `aria-pressed` says whether it is
 * on, while the icon shows a moon in light mode and a sun in dark mode.
 */
function ThemeToggle() {
  const { scheme } = useColorMode();
  const dark = scheme === 'dark';
  return (
    <IconButton
      color="ghost"
      isRounded
      className="event-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      onClick={() => setMode(dark ? 'light' : 'dark')}
    >
      <Icon size="medium" name={dark ? 'sun' : 'moon'} features="fa-lg" />
    </IconButton>
  );
}

export default ThemeToggle;
