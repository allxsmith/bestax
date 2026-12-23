import { Form, Link, Outlet } from 'react-router';
import {
  Avatar,
  Button,
  Container,
  Icon,
  Section,
  Theme,
} from '@allxsmith/bestax-bulma';
import { PageTitle, useSession } from './blocks/auth-kit';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { CLUB } from './content';

const NAV = [
  { label: 'This month', to: '/' },
  { label: 'Schedule', to: '/schedule' },
  { label: 'Past picks', to: '/books' },
  { label: 'Vote', to: '/vote' },
  { label: 'Members', to: '/members' },
];

/**
 * Every page, the auth kit's included, in the club's colors and the color
 * mode the navbar's toggle and the footer's switch set. Theme sets a
 * library blue as the primary and the link from Bulma's own variables, so
 * every component follows it.
 */
export function Root() {
  const { mode } = useColorMode();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="202"
      primaryS="67%"
      primaryL="36%"
      linkH="202"
      linkS="67%"
      linkL="36%"
    >
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

/** Who is signed in, with a way to their account and a way out, or the ways in. */
function Account() {
  const session = useSession();
  if (!session) {
    return (
      <>
        <Button as={Link} to="/sign-in" color="ghost">
          Sign in
        </Button>
        <Button as={Link} to="/join" color="primary">
          <Icon name="user-plus" />
          <span>Join the club</span>
        </Button>
      </>
    );
  }
  return (
    <>
      <Button as={Link} to="/account/security" color="ghost">
        <Avatar
          name={session.user.name}
          size="24x24"
          color="info"
          mr="2"
          aria-hidden
        />
        <span>{session.user.name.split(' ')[0]}</span>
      </Button>
      <Form method="post" action="/sign-out">
        <Button type="submit">
          <Icon name="right-from-bracket" />
          <span>Sign out</span>
        </Button>
      </Form>
    </>
  );
}

/** The club's own pages: the navbar, the page, and the footer. */
export function SiteLayout() {
  const session = useSession();
  return (
    <>
      <SiteNavbar
        contained
        brand={<Brand compact />}
        links={NAV}
        actions={
          <>
            <SchemeToggle />
            <Account />
          </>
        }
        touchActions={<SchemeToggle />}
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={CLUB.about}
        columns={[
          {
            title: 'The club',
            items: NAV.slice(0, 4),
          },
          {
            title: 'Members',
            items: session
              ? [
                  { label: 'Members', to: '/members' },
                  { label: 'Vote', to: '/vote' },
                  { label: 'Your account', to: '/account/security' },
                ]
              : [
                  { label: 'Join the club', to: '/join' },
                  { label: 'Members', to: '/members' },
                  { label: 'Sign in', to: '/sign-in' },
                ],
          },
          {
            title: 'Where we meet',
            items: [
              {
                label: `${CLUB.venue}, ${CLUB.room}, ${CLUB.address}`,
                icon: 'location-dot',
              },
              { label: 'Third Thursday, 7:00 to 8:30 PM', icon: 'clock' },
              {
                label: CLUB.email,
                icon: 'envelope',
                href: `mailto:${CLUB.email}`,
              },
            ],
          },
        ]}
        copyright={`© 2026 ${CLUB.full}. An invented club, made for a bestax template.`}
      />
    </>
  );
}

/** The auth kit's account pages, set in the site's width under the navbar. */
export function AccountFrame() {
  return (
    <Section bgColor="scheme-main-bis">
      <Container breakpoint="desktop" isMax>
        <Outlet />
      </Container>
    </Section>
  );
}
