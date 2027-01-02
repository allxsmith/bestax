import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { Avatar, Button, Icon, SkipLink, Span } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { focusIfLost } from './blocks/lost-focus';
import { lockVault, useAutoLock } from './composites/lock';
import { Mark } from './composites/Mark';
import { Pill } from './composites/Pill';
import { useBoard } from './composites/trouble';
import { VaultProvider } from './composites/VaultProvider';
import { store } from './vault';

const PAGES = [
  { to: '/', label: 'Vault', icon: 'key' },
  { to: '/checkup', label: 'Checkup', icon: 'triangle-exclamation' },
  { to: '/make', label: 'Make one', icon: 'arrows-rotate' },
  { to: '/people', label: 'People', icon: 'users' },
];

function Count() {
  const { toDo } = useBoard();
  if (toDo.length === 0) return null;
  return (
    <Pill tone="bad" className="nav-count">
      {toDo.length}
      <span className="is-sr-only"> to sort out</span>
    </Pill>
  );
}

/** The bar across the top. On a phone its pages sit at the foot of the window. */
function Header() {
  const { pathname } = useLocation();
  /** An item is in the vault, whatever its address says. */
  const isIn = (to: string) =>
    to === '/'
      ? pathname === '/' || pathname.startsWith('/items')
      : pathname.startsWith(to);
  return (
    <header className="site-head">
      <div className="site-row">
        <Link to="/" className="site-brand">
          <Mark />
          Brasspeg
        </Link>
        <nav className="site-nav" aria-label="Main">
          {PAGES.map(({ to, label, icon }) => (
            <Link key={to} to={to} aria-current={isIn(to) ? 'page' : undefined}>
              <Icon name={icon} className="nav-icon" />
              <span>{label}</span>
              {to === '/checkup' && <Count />}
            </Link>
          ))}
        </nav>
        <div className="site-actions">
          <Button onClick={() => void lockVault()} className="lock-button">
            <Icon name="lock" size="small" />
            <Span>Lock</Span>
          </Button>
          <SchemeToggle />
          <Link
            to="/settings"
            className="site-me"
            aria-label="CM: locking and devices"
          >
            <Avatar name="Casey Miller" size={36} aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Layout() {
  const state = useSyncExternalStore(store.subscribe, store.state);
  const { key, pathname, search } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  useAutoLock();
  // A page that took away the link just pressed leaves the focus nowhere. The
  // page a tab opens at keeps it there, so the first Tab finds the skip link.
  const openedAtRef = useRef(key === 'default' ? pathname : undefined);
  useEffect(() => {
    if (openedAtRef.current === pathname) return;
    openedAtRef.current = undefined;
    focusIfLost(mainRef.current);
  }, [pathname]);

  if (state === 'locked')
    return (
      <Navigate to="/locked" replace state={{ from: pathname + search }} />
    );
  return (
    <VaultProvider>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <aside className="demo-line" aria-label="About this demo">
        <Icon name="flask" size="small" />
        <p>
          Every login here is invented. Don’t type a real password into this
          demo.
        </p>
      </aside>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1} className="main">
        <Outlet />
      </main>
    </VaultProvider>
  );
}
