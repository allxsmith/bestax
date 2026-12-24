import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import { setMode, useColorMode } from './blocks/color-scheme';

/**
 * The light and dark switch in the corner. It keeps one name, "Dark mode",
 * and says whether dark mode is on through `aria-pressed`; the moon and the
 * sun are decoration, so `Icon` hides them.
 */
function ThemeToggle() {
  const { scheme } = useColorMode();
  const dark = scheme === 'dark';
  return (
    <IconButton
      color="ghost"
      isRounded
      aria-label="Dark mode"
      aria-pressed={dark}
      onClick={() => setMode(dark ? 'light' : 'dark')}
    >
      <Icon name={dark ? 'sun' : 'moon'} size="medium" features="fa-lg" />
    </IconButton>
  );
}

export default ThemeToggle;
