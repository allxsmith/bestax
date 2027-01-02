import { Outlet } from 'react-router';
import { Paragraph, SkipLink, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { TopBar } from './composites/TopBar';

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <TopBar />
      <main id="main" tabIndex={-1} className="page-width page-body">
        <Outlet />
      </main>
      <footer className="page-width page-foot">
        <Paragraph className="is-quiet is-small">
          A demo. Glazewick and everyone who works there are made up.
        </Paragraph>
      </footer>
      <ScrollMemory />
    </Theme>
  );
}
