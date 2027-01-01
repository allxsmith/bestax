import { Link as RouterLink, Outlet, useLocation } from 'react-router';
import {
  Container,
  Navbar,
  Section,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { ClinicProvider } from './clinic.tsx';
import { Mark } from './composites/Mark.tsx';
import { NOW, TODAY } from './data/day.ts';
import { time } from './data/format.ts';

/** Every page: the clinic's name, its two pages and the time, then the page. */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  // On a page opened from one of the two, that one is marked, but isn't the page.
  const link = (to: string, name: string, under: string) => (
    <Navbar.Item
      as={RouterLink}
      to={to}
      active={pathname === to || pathname.startsWith(under)}
      aria-current={
        pathname === to
          ? 'page'
          : pathname.startsWith(under)
            ? 'true'
            : undefined
      }
      className={to === '/' ? 'is-first' : 'is-last'}
    >
      <span className="page-name">{name}</span>
    </Navbar.Item>
  );
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main" />
      <Navbar aria-label="Main" className="top">
        <Container>
          <Navbar.Brand>
            <Navbar.Item as={RouterLink} to="/" className="wordmark">
              <Mark />
              Fennelgate
            </Navbar.Item>
            {link('/', 'Today', '/clinicians/')}
            {link('/visits', 'Visits', '/visits/')}
            <Navbar.Item as="div" className="top-time">
              <span>{TODAY}</span>
              <strong>{time(NOW)}</strong>
            </Navbar.Item>
            <Navbar.Item as="div" className="top-toggle">
              <SchemeToggle />
            </Navbar.Item>
          </Navbar.Brand>
        </Container>
      </Navbar>
      <ClinicProvider>
        <Section className="page">
          <Container as="main" id="main" tabIndex={-1}>
            <Outlet />
          </Container>
        </Section>
      </ClinicProvider>
      <ScrollMemory />
    </Theme>
  );
}
