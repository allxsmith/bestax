import { Outlet } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';

/** What every page shares, the lock screen included. */
export function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}
