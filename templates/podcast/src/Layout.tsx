import { useEffect, useState } from 'react';
import { Link as RouterLink, Outlet, useMatches } from 'react-router';
import {
  Block,
  Button,
  Icon,
  IconButton,
  Theme,
} from '@allxsmith/bestax-bulma';
import { MiniPlayer } from './blocks/audio-player';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { FollowDialog } from './composites/FollowDialog';
import { NAV, SEASONS, SHOW } from './content';

/** What every page can do through the layout: open the Follow dialog. */
export interface Frame {
  follow: () => void;
}

/**
 * The browser tab takes the page's title. An episode's page names itself
 * (useTitle), so its route's own title, "An episode", is left alone here.
 */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    if (title === 'An episode') return;
    document.title =
      title && title !== 'Home'
        ? `${title} - ${SHOW.name}`
        : `${SHOW.name} - ${SHOW.line.toLowerCase()}`;
  }, [title]);
}

/**
 * Every page: the navbar, the page, the footer, then the bar that keeps an
 * episode playing from one page to the next.
 */
export function Layout() {
  const { mode } = useColorMode();
  const [following, setFollowing] = useState(false);
  const frame: Frame = { follow: () => setFollowing(true) };
  usePageTitle();
  return (
    <Theme isRoot colorMode={mode}>
      <SiteNavbar
        brand={<Brand />}
        links={NAV}
        touchActions={
          <IconButton
            as={RouterLink}
            to="/episodes"
            icon={<Icon name="magnifying-glass" />}
            aria-label="Search episodes"
            color="ghost"
            textColor="inherit"
          />
        }
        actions={
          <>
            <IconButton
              as={RouterLink}
              to="/episodes"
              icon={<Icon name="magnifying-glass" />}
              aria-label="Search episodes"
              color="ghost"
              textColor="inherit"
            />
            <SchemeToggle />
            <Button color="primary" onClick={frame.follow}>
              <Icon name="square-rss" />
              <span>Follow</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet context={frame} />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={SHOW.about}
        columns={[
          {
            title: 'Listen',
            items: [
              { label: 'All episodes', to: '/episodes' },
              ...SEASONS.map(season => ({
                label: `Season ${season}`,
                to: `/episodes?season=${season}`,
              })),
            ],
          },
          {
            title: 'The show',
            items: [
              { label: 'About', to: '/about' },
              { label: 'Pitch us', to: '/pitch' },
              { label: SHOW.email, href: `mailto:${SHOW.email}` },
            ],
          },
          {
            title: 'Follow',
            items: [
              { label: 'Support the show', to: '/support' },
              { label: 'The feed', href: SHOW.feed },
            ],
          },
        ]}
        copyright={`© 2026 ${SHOW.name}. An invented show, made for a bestax template.`}
      />
      {/* The spacer keeps the bar's close button clear of the page viewer's
          button, which sits in the same corner on a phone. */}
      <MiniPlayer
        end={<Block mb="0" px="5" visibilityDesktop="hidden" aria-hidden />}
      />
      {following && <FollowDialog onClose={() => setFollowing(false)} />}
      <ScrollMemory />
    </Theme>
  );
}
