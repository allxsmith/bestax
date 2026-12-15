import { useState } from 'react';
import { Form, Link, Outlet, useLocation, useNavigation } from 'react-router';
import { Button, Navbar, Progress } from '@allxsmith/bestax-bulma';
import { authConfig, useSession } from './blocks/auth-kit';

// The signed-in app's frame: a navbar with the account and sign-out.
export function AppLayout() {
  const session = useSession();
  const { pathname } = useLocation();
  const busy = useNavigation().state !== 'idle';
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const links = [
    { to: '/app', label: 'Dashboard' },
    { to: '/app/team', label: 'Team' },
    { to: '/app/account/two-factor', label: 'Two-factor' },
  ];

  return (
    <>
      <Navbar color="dark">
        <Navbar.Brand>
          <Navbar.Item as={Link} to="/" onClick={closeMenu}>
            <strong>{authConfig.appName}</strong>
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
                active={pathname === to}
                onClick={closeMenu}
              >
                {label}
              </Navbar.Item>
            ))}
          </Navbar.Start>
          <Navbar.End>
            <Navbar.Item as="div" data-testid="account">
              {session?.user.email}
            </Navbar.Item>
            <Navbar.Item as="div">
              <Form method="post" action="/sign-out">
                <Button type="submit" size="small" data-testid="sign-out">
                  Sign out
                </Button>
              </Form>
            </Navbar.Item>
          </Navbar.End>
        </Navbar.Menu>
      </Navbar>
      {busy && <Progress size="small" color="primary" aria-label="Loading" />}
      <Outlet />
    </>
  );
}
