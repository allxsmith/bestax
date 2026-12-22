import { useState } from 'react';
import { Form, Link, Outlet, useLocation, useNavigation } from 'react-router';
import {
  Avatar,
  Button,
  Container,
  Flex,
  Hero,
  Icon,
  Navbar,
  Paragraph,
  Progress,
  Strong,
} from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';
import { Address } from './composites/Address';
import { Brand } from './composites/Brand';

const LINKS = [
  { to: '/app', label: 'Dashboard', icon: 'table-columns' },
  { to: '/app/team', label: 'Team', icon: 'users' },
  { to: '/app/account/security', label: 'Security', icon: 'shield-halved' },
];

/**
 * The signed-in app the kit's account pages sit in: a navbar with its
 * pages, the account and a way out, and the page under it, on the scheme's
 * second background.
 */
export function AppLayout() {
  const session = useSession();
  const { pathname } = useLocation();
  const busy = useNavigation().state !== 'idle';
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <Navbar hasShadow aria-label="App">
        <Container breakpoint="desktop" isMax>
          <Navbar.Brand>
            <Navbar.Item as={Link} to="/" onClick={closeMenu}>
              <Brand />
            </Navbar.Item>
            <Navbar.Burger
              active={menuOpen}
              aria-controls="app-navbar-menu"
              onClick={() => setMenuOpen(open => !open)}
            />
          </Navbar.Brand>
          <Navbar.Menu id="app-navbar-menu" active={menuOpen}>
            <Navbar.Start>
              {LINKS.map(({ to, label, icon }) => (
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
              <Navbar.Item as="div">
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
                    {session && <Address>{session.user.email}</Address>}
                  </Paragraph>
                </Flex>
              </Navbar.Item>
              <Navbar.Item as="div">
                <Form method="post" action="/sign-out">
                  <Button type="submit" color="ghost">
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
      <main id="main">
        <Hero size="fullheight-with-navbar" bgColor="scheme-main-bis">
          <Hero.Body display="flex" alignItems="flex-start">
            <Container breakpoint="desktop" isMax>
              <Outlet />
            </Container>
          </Hero.Body>
        </Hero>
      </main>
    </>
  );
}
