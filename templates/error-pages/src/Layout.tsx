import { useEffect } from 'react';
import { Outlet, useMatches } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SubscribeModal } from './composites/SubscribeModal';
import { SITE } from './content';

/** The browser tab takes the page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title = title ? `${title} - ${SITE.name}` : `${SITE.name} status`;
  }, [title]);
}

/**
 * Every page. Each one brings its own bar, since the status page's sits in
 * its band and an error page's in the error page; the subscribe dialog is
 * here so any page's Subscribe link can open it.
 */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  return (
    <Theme isRoot colorMode={mode}>
      <Outlet />
      <SubscribeModal />
      <ScrollMemory />
    </Theme>
  );
}
