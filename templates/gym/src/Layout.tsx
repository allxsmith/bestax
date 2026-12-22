import { useEffect, useRef } from 'react';
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
  useNavigationType,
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
 * A link to a section of a page, `/memberships#passes`, scrolls to it. Back
 * and Forward return to where the visitor was, which ScrollRestoration does.
 */
function useScrollToSection() {
  const { hash, key } = useLocation();
  const type = useNavigationType();
  const isFirstRef = useRef(true);
  useEffect(() => {
    // A plain link to a section, `#main`, is a POP too, and leaves no state
    // where the router's own pages have some.
    const returning =
      type === 'POP' && !isFirstRef.current && window.history.state !== null;
    isFirstRef.current = false;
    if (!hash || returning) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, type]);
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
      <ScrollRestoration />
    </Theme>
  );
}
