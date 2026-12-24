import { useEffect, type ReactNode } from 'react';
import { Link as RouterLink, Outlet, useMatch, useParams } from 'react-router';
import { Link, Theme } from '@allxsmith/bestax-bulma';
import { PageTitle } from './blocks/auth-kit';
import { useColorMode } from './blocks/color-scheme';
import { LeagueProvider, type LeagueTeam } from './blocks/league-kit';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand.tsx';
import { SeasonBar } from './composites/SeasonBar.tsx';
import { SiteNav } from './composites/SiteNav.tsx';
import { LEAGUE, isGroup } from './data/league.ts';
import { setGroup, useGroup } from './store.ts';

/** A team's name as a link to its page: a team's id is the end of its address. */
const renderTeam = (team: LeagueTeam, name: ReactNode) => (
  <Link as={RouterLink} to={`/teams/${team.id}`} textColor="inherit">
    {name}
  </Link>
);

/**
 * Every page, in the color mode the navbar's switch sets: the league's look
 * for the league blocks, discs for marks and names that link to a team's
 * page, then the page itself.
 */
export function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <LeagueProvider shape="disc" renderTeam={renderTeam}>
        <PageTitle />
        <Outlet />
        <ScrollMemory />
      </LeagueProvider>
    </Theme>
  );
}

/**
 * The league's own pages: the navbar, the season bar on a page that follows
 * an age group, the page, and the footer. The home page lays its navbar over
 * its hero, so it brings its own.
 */
export function SiteLayout() {
  const home = useMatch('/');
  const { group } = useParams();
  const stored = useGroup();
  // The site's links follow the group of the page the visitor is on, however they came to it.
  useEffect(() => {
    if (isGroup(group)) setGroup(group);
  }, [group]);
  return (
    <>
      {!home && <SiteNav />}
      {isGroup(group) && <SeasonBar group={group} />}
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Hockey for kids from Learn to Play through U14, in six towns and on five rinks across the Frostmere Valley."
        columns={[
          {
            title: 'Season',
            items: [
              { label: 'Teams', to: `/teams/${stored}` },
              { label: 'Schedule', to: `/schedule/${stored}` },
              { label: 'Results', to: `/results/${stored}` },
              { label: 'Standings', to: `/standings/${stored}` },
              { label: 'Tournaments', to: '/tournaments' },
            ],
          },
          {
            title: 'Families',
            items: [
              { label: 'Register a player', to: '/register' },
              { label: 'Your family', to: '/family' },
              { label: 'Why U10 has no standings', to: '/standings/u10' },
              { label: 'Sign in', to: '/sign-in' },
            ],
          },
          {
            title: 'The league',
            items: [
              {
                label: 'Rinks and directions',
                to: '/rinks',
                icon: 'location-dot',
              },
              { label: 'News', to: '/news', icon: 'newspaper' },
              {
                label: LEAGUE.email,
                href: `mailto:${LEAGUE.email}`,
                icon: 'envelope',
              },
              { label: 'First-Monday meetings', icon: 'calendar' },
            ],
          },
        ]}
        copyright={`© ${new Date().getFullYear()} ${LEAGUE.long}. An invented league, towns and rinks, made for a bestax template.`}
      />
    </>
  );
}
