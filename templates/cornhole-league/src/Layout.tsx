import { useEffect } from 'react';
import {
  Form,
  Link as RouterLink,
  Outlet,
  useLocation,
  useMatches,
} from 'react-router';
import {
  Button,
  Flex,
  Icon,
  IconButton,
  Link,
  Tag,
} from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';
import { LeagueProvider } from './blocks/league-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { LEAGUE, VENUES, isPlaceholder } from './data/league';

const NAV = [
  { label: 'Standings', to: '/standings' },
  { label: 'Schedule', to: '/schedule' },
  { label: 'Teams', to: '/teams' },
  { label: 'Players', to: '/players' },
  { label: 'Playoffs', to: '/playoffs' },
  { label: 'Leaders', to: '/leaders' },
  { label: 'Rules', to: '/rules' },
];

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
        ? `${title} - ${LEAGUE.name}`
        : `${LEAGUE.name} - a county cornhole league`;
  }, [title]);
}

/** A link to a section of a page, `/rules#scoring`, scrolls to it once the page is there. */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/**
 * Every page of the league's site: the navbar, the page, the footer. A
 * signed-in admin gets a tag and a sign-out button where a visitor gets the
 * sign-up button. Every team's name, on any page, links to the team's page.
 */
export function Layout() {
  const session = useSession();
  usePageTitle();
  useScrollToSection();
  const year = new Date().getFullYear();
  return (
    <LeagueProvider
      shape="patch"
      renderTeam={(team, name) =>
        isPlaceholder(team) ? (
          name
        ) : (
          <Link as={RouterLink} to={`/teams/${team.id}`} textColor="inherit">
            {name}
          </Link>
        )
      }
    >
      <SiteNavbar
        brand={<Brand compact />}
        links={NAV}
        contained
        actions={
          session ? (
            <Flex alignItems="center" gap="2">
              <Tag color="warning" isLight>
                <Icon name="user-shield" size="small" />
                <span>Admin</span>
              </Tag>
              <Form method="post" action="/sign-out">
                <IconButton
                  type="submit"
                  icon="right-from-bracket"
                  aria-label="Sign out"
                  color="ghost"
                />
              </Form>
            </Flex>
          ) : (
            <Button as={RouterLink} to="/join" color="primary">
              <Icon name="clipboard-list" displayDesktopOnly="none" />
              <span>Sign up a team</span>
            </Button>
          )
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="A friendly county league for two-player teams. Ten Thursday nights a season, a playoff night, and a lot of airmail."
        columns={[
          {
            title: 'League',
            items: [
              { label: 'Standings', to: '/standings' },
              { label: 'Schedule', to: '/schedule' },
              { label: 'Playoffs', to: '/playoffs' },
              { label: 'Leaders', to: '/leaders' },
            ],
          },
          {
            title: 'Play',
            items: [
              { label: 'Sign up a team', to: '/join' },
              { label: 'Rules', to: '/rules' },
              { label: 'Teams', to: '/teams' },
              { label: 'Players', to: '/players' },
            ],
          },
          {
            title: 'Find us',
            items: [
              { label: VENUES.grange.name, icon: 'location-dot' },
              { label: VENUES.taproom.name, icon: 'location-dot' },
              {
                label: LEAGUE.email,
                href: `mailto:${LEAGUE.email}`,
                icon: 'envelope',
              },
              { label: 'League admin sign in', to: '/admin', icon: 'lock' },
            ],
          },
        ]}
        copyright={`© ${year} ${LEAGUE.long}. An invented league in a made-up county, for a bestax template.`}
      />
    </LeagueProvider>
  );
}
