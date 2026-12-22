import { useState } from 'react';
import {
  Form,
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigation,
} from 'react-router';
import {
  Avatar,
  Button,
  Container,
  Flex,
  Icon,
  Navbar,
  Hero,
  Paragraph,
  Progress,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authConfig, BrandMark, useSession } from './blocks/auth-kit';

// The signed-in app's frame: a navbar with the account and sign-out, and
// the page under it, both held to the width Bulma gives the desktop
// breakpoint.
export function AppLayout() {
  const session = useSession();
  const { pathname } = useLocation();
  const busy = useNavigation().state !== 'idle';
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const links = [
    { to: '/app', label: 'Dashboard', icon: 'table-columns' },
    { to: '/app/team', label: 'Team', icon: 'users' },
    { to: '/app/account/security', label: 'Security', icon: 'shield-halved' },
  ];

  return (
    <>
      <Navbar hasShadow>
        <Container breakpoint="desktop" isMax>
          <Navbar.Brand>
            <Navbar.Item as={Link} to="/" onClick={closeMenu}>
              <BrandMark />
              <Strong>{authConfig.appName}</Strong>
            </Navbar.Item>
            <Navbar.Burger
              active={menuOpen}
              onClick={() => setMenuOpen(open => !open)}
            />
          </Navbar.Brand>
          <Navbar.Menu active={menuOpen}>
            <Navbar.Start>
              {links.map(({ to, label, icon }) => (
                <Navbar.Item
                  key={to}
                  as={Link}
                  to={to}
                  aria-current={pathname === to ? 'page' : undefined}
                  onClick={closeMenu}
                >
                  <Icon name={icon} textColor="grey" />
                  {pathname === to ? <Strong>{label}</Strong> : label}
                </Navbar.Item>
              ))}
            </Navbar.Start>
            <Navbar.End>
              <Navbar.Item as="div" data-testid="account">
                <Avatar
                  name={session?.user.name}
                  size="32x32"
                  color="primary"
                  aria-hidden
                />
                <Flex flexDirection="column">
                  <Paragraph textWeight="semibold" textSize="7">
                    {session?.user.name}
                  </Paragraph>
                  <Paragraph textColor="grey" textSize="7">
                    {session?.user.email}
                  </Paragraph>
                </Flex>
              </Navbar.Item>
              <Navbar.Item as="div">
                <Form method="post" action="/sign-out">
                  <Button type="submit" color="ghost" data-testid="sign-out">
                    <Icon name="right-from-bracket" />
                    <span>Sign out</span>
                  </Button>
                </Form>
              </Navbar.Item>
            </Navbar.End>
          </Navbar.Menu>
        </Container>
      </Navbar>
      {busy && <Progress size="small" color="primary" aria-label="Loading" />}
      {/* The page sits on the scheme's second background, as the mockup's
          muted page does, which Bulma flips with the scheme. */}
      <Hero size="fullheight-with-navbar" bgColor="scheme-main-bis">
        <Hero.Body display="flex" alignItems="flex-start">
          <Container breakpoint="desktop" isMax>
            <Outlet />
            <ScrollRestoration />
          </Container>
        </Hero.Body>
      </Hero>
    </>
  );
}
