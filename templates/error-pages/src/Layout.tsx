import { useEffect } from 'react';
import {
  Outlet,
  ScrollRestoration,
  useMatches,
  type Location,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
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
 * What a page's scroll place is kept under. The router gives the page a tab
 * opened at, and each one a plain `#main` link reached, the same key, so
 * those go by their address.
 */
function placeOf({ key, pathname, search, hash }: Location) {
  return key === 'default' ? pathname + search + hash : key;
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
    <Theme
      isRoot
      colorMode={mode}
      // Text in these colors sits on their soft shades, in the tags, so it's
      // a step stronger than bestax's own, in the scheme that needs it.
      bulmaVars={{
        '--bulma-primary-on-scheme-l': { light: '31%', dark: '66%' },
        '--bulma-link-on-scheme-l': { light: '53%', dark: '73%' },
        '--bulma-danger-on-scheme-l': { light: '36%', dark: '70%' },
      }}
    >
      <Outlet />
      <SubscribeModal />
      <ScrollRestoration getKey={placeOf} />
    </Theme>
  );
}
