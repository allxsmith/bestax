import { useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Avatar, SkipLink } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { Mark } from './composites/Mark';
import { Notice } from './composites/Notice';
import { useKeptFocus } from './composites/useKeptFocus';

const PAGES = [
  { to: '/', label: 'The plan' },
  { to: '/what-if', label: 'What if' },
  { to: '/today', label: 'Today' },
  { to: '/budget', label: 'Budget' },
  { to: '/debts', label: 'Debts' },
];

function Header() {
  const { pathname } = useLocation();
  /** A goal is part of the plan, whatever its address says. */
  const isIn = (to: string) =>
    to === '/'
      ? pathname === '/' || pathname.startsWith('/goals')
      : pathname.startsWith(to);
  return (
    <header className={pathname === '/' ? 'site-head is-sky' : 'site-head'}>
      <div className="site-row">
        <Link to="/" className="site-brand">
          <Mark />
          Hedgestile
        </Link>
        <nav className="site-nav" aria-label="Main">
          {PAGES.map(({ to, label }) => (
            <Link key={to} to={to} aria-current={isIn(to) ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-actions">
          <SchemeToggle />
          <Avatar name="Casey Miller" size={36} />
        </div>
      </div>
    </header>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  // A page that took away the link just pressed leaves the focus nowhere.
  useKeptFocus(pathname, () => mainRef.current);
  return (
    <>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-foot">
        <div className="site-row">
          <p>
            Every person and figure here is invented. This is a demo, not
            financial advice.
          </p>
          <Link to="/assumptions">What we assume</Link>
        </div>
      </footer>
      <Notice />
    </>
  );
}
