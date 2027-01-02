import { Outlet } from 'react-router';
import { SkipLink, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { Masthead } from './composites/Masthead';
import { PageFoot } from './composites/PageFoot';

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main">Skip to the news</SkipLink>
      <Masthead />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <PageFoot />
      <ScrollMemory />
    </Theme>
  );
}
