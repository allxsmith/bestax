import { useState } from 'react';
import { Form, Link, Outlet, useLocation, useNavigation } from 'react-router';
import {
  Avatar,
  Button,
  Container,
  Icon,
  Navbar,
  Progress,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authConfig, useSession } from './blocks/auth-kit';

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
    { to: '/app', label: 'Dashboard' },
    { to: '/app/team', label: 'Team' },
  ];

  return (
    <>
      <Navbar hasShadow>
        <Container breakpoint="desktop" isMax>
          <Navbar.Brand>
            <Navbar.Item as={Link} to="/" onClick={closeMenu}>
              <Avatar
                icon={<Icon name="key" />}
                shape="rounded"
                size="32x32"
                color="primary"
                aria-hidden
              />
              <Strong>{authConfig.appName}</Strong>
            </Navbar.Item>
            <Navbar.Burger
              active={menuOpen}
              onClick={() => setMenuOpen(open => !open)}
            />
          </Navbar.Brand>
          <Navbar.Menu active={menuOpen}>
            <Navbar.Start>
              {links.map(({ to, label }) => (
                <Navbar.Item
                  key={to}
                  as={Link}
                  to={to}
                  aria-current={pathname === to ? 'page' : undefined}
                  onClick={closeMenu}
                >
                  {pathname === to ? <Strong>{label}</Strong> : label}
                </Navbar.Item>
              ))}
            </Navbar.Start>
            <Navbar.End>
              <Navbar.Item as="div" data-testid="account">
                <Avatar name={session?.user.name} size="32x32" aria-hidden />
                {session?.user.email}
              </Navbar.Item>
              <Navbar.Item as="div">
                <Form method="post" action="/sign-out">
                  <Button
                    type="submit"
                    size="small"
                    color="ghost"
                    data-testid="sign-out"
                  >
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
      <Section>
        <Container breakpoint="desktop" isMax>
          <Outlet />
        </Container>
      </Section>
    </>
  );
}
