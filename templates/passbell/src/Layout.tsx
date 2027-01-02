import { useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Button, SkipLink } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { Mark } from './composites/Mark';
import { Notice, say } from './composites/Notice';
import { useKeptFocus } from './composites/useKeptFocus';
import { DAY, fullClock, PLACE, startOver, useLunch } from './lunch';

const PAGES = [
  { to: '/till', label: 'Till', has: ['/till'] },
  { to: '/kitchen', label: 'Kitchen', has: ['/kitchen'] },
  { to: '/tables', label: 'Tables', has: ['/tables', '/pay'] },
  { to: '/menu', label: 'Menu', has: ['/menu'] },
  { to: '/today', label: 'Today', has: ['/today'] },
];

function Header() {
  const { pathname } = useLocation();
  const { now } = useLunch();
  return (
    <header className="site-head">
      <div className="site-row">
        <Link
          to="/"
          className="site-brand"
          aria-label="Passbell, both screens"
          aria-current={pathname === '/' ? 'page' : undefined}
        >
          <Mark />
          Passbell
        </Link>
        {/* On a phone this is the bar across the foot of the screen. */}
        <nav className="site-nav" aria-label="Main">
          {PAGES.map(({ to, label, has }) => (
            <Link
              key={to}
              to={to}
              aria-current={
                pathname === to
                  ? 'page'
                  : has.some(start => pathname.startsWith(start)) ||
                      (to === '/till' && pathname === '/')
                    ? 'true'
                    : undefined
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="site-clock">
          {DAY}, {fullClock(now)}
        </p>
        <SchemeToggle />
      </div>
    </header>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  // A page that took away the link just pressed leaves the focus nowhere.
  useKeptFocus([pathname], () => mainRef.current);
  return (
    <>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-foot">
        <div className="site-row">
          <p>A demo. {PLACE} is made up, and no money moves.</p>
          <Button
            color="text"
            size="small"
            onClick={() => {
              startOver();
              say('It’s 12:24 again, and everything is as it was.');
            }}
          >
            Start the demo over
          </Button>
        </div>
      </footer>
      <Notice />
    </>
  );
}
