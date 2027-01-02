import { Link, Outlet, useLocation } from 'react-router';
import { Container, Icon, Navbar, SkipLink } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { Mark } from './composites/Mark';
import { useHouse } from './data/house';
import { useWords } from './data/words';

const PLACES = [
  { to: '/', name: 'Now', icon: 'temperature-half' },
  { to: '/energy', name: 'Energy', icon: 'chart-line' },
  { to: '/schedule', name: 'Schedule', icon: 'calendar-days' },
  { to: '/settings', name: 'Settings', icon: 'sliders' },
];

const Links = ({ className }: { className?: string }) => {
  const { pathname } = useLocation();
  return PLACES.map(({ to, name, icon }) => (
    <Link
      key={to}
      to={to}
      className={className}
      aria-current={pathname === to ? 'page' : undefined}
    >
      {className && <Icon name={icon} />}
      {name}
    </Link>
  ));
};

export function Layout() {
  const { house } = useHouse();
  const { degrees } = useWords();
  return (
    <>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <header className="site-head">
        <Container className="site-row">
          <Link to="/" className="brand">
            <Mark />
            Thawmark
          </Link>
          <nav className="site-nav" aria-label="Main">
            <Links />
          </nav>
          <p className="site-outside">
            <Icon name="tree" size="small" />
            <span className="site-outside-word">Outside</span>{' '}
            <strong className="figure">{degrees(house.outside)}</strong>
          </p>
          <SchemeToggle className="scheme" />
        </Container>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Navbar fixed="bottom" className="tabs-bar" aria-label="Pages">
        <Links className="tab" />
      </Navbar>
    </>
  );
}
