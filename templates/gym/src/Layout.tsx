import { useEffect, useRef } from 'react';
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
  useNavigationType,
  type Location,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand';
import { CLUB } from './content';

/** The browser tab takes the deepest page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title =
      title && title !== 'Home'
        ? `${title} - ${CLUB.name}`
        : `${CLUB.name} - coached classes in the old rail shed`;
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
 * A link to a section of a page, `/memberships#passes`, scrolls to it. Back
 * and Forward return to where the visitor was, which ScrollRestoration does.
 */
function useScrollToSection() {
  const { hash, key, pathname } = useLocation();
  const type = useNavigationType();
  const lastRef = useRef(pathname);
  useEffect(() => {
    // A plain link to a section, `#main`, is a POP too, on its own page, but
    // the router has no key for it.
    const returning =
      type === 'POP' && (lastRef.current !== pathname || key !== 'default');
    lastRef.current = pathname;
    if (!hash || returning) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, pathname, type]);
}

/** Every page: its own dark band and sections, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme isRoot colorMode={mode}>
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={`Coached strength, conditioning, cycle, boxing and yoga, in the old rail shed on Depot Street since ${CLUB.since}.`}
        columns={[
          {
            title: 'Train',
            items: [
              { label: 'Timetable', to: '/timetable' },
              { label: 'Classes', to: '/classes' },
              { label: 'Memberships', to: '/memberships' },
              { label: 'Coaches', to: '/coaches' },
              { label: 'Join', to: '/join' },
            ],
          },
          {
            title: 'Hours',
            items: [
              { label: 'Weekdays 5 AM to 10 PM' },
              { label: 'Weekends 7 AM to 8 PM' },
              { label: '24/7 floor for key fobs' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              { label: CLUB.address, icon: 'location-dot' },
              { label: CLUB.phone, icon: 'phone', href: CLUB.phoneHref },
              {
                label: CLUB.email,
                icon: 'envelope',
                href: `mailto:${CLUB.email}`,
              },
            ],
          },
        ]}
        copyright={`© 2026 ${CLUB.name} ${CLUB.kind}. An invented gym, made for a bestax template.`}
      />
      <ScrollRestoration getKey={placeOf} />
    </Theme>
  );
}
