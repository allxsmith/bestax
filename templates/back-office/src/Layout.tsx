import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Loader,
  Sidebar,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { Find } from './composites/Find';
import { Mark } from './composites/art';
import { Face } from './composites/Page';
import { PAGES } from './composites/places';
import { personOf } from './reading';
import { useWork, WorkProvider } from './work';

/** Each page under one of the bar's, by how its address starts. */
const UNDER: Record<string, string> = {
  stock: '/stock',
  count: '/stock',
  order: '/stock',
  invoices: '/invoices',
  expenses: '/expenses',
  claim: '/expenses',
};
const pageOf = (pathname: string) =>
  UNDER[pathname.split('/')[1]!] ?? (pathname === '/' ? '/' : undefined);

function NavLinks({ onGo }: { onGo?: () => void }) {
  const on = pageOf(useLocation().pathname);
  return PAGES.map(({ to, name }) => (
    <Link
      key={to}
      to={to}
      aria-current={on === to ? 'page' : undefined}
      onClick={onGo}
    >
      {name}
    </Link>
  ));
}

function Frame() {
  const { office } = useWork();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFinding, setIsFinding] = useState(false);
  const you = personOf(office, office.you);
  return (
    <>
      <header className="site-head">
        <Link to="/" className="site-brand">
          <Mark />
          Pegline
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLinks />
        </nav>
        <div className="site-tools">
          <IconButton
            icon={<Icon name="magnifying-glass" />}
            aria-label="Find"
            title="Find"
            onClick={() => setIsFinding(true)}
          />
          <SchemeToggle />
          <span className="site-you">
            <Face person={you} size={38} />
            <span className="is-sr-only">Signed in as {you.name}</span>
          </span>
          <IconButton
            className="site-menu-button"
            icon={<Icon name="bars" />}
            aria-label="Menu"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(true)}
          />
        </div>
      </header>
      <Sidebar
        className="site-menu"
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        position="right"
        width="min(20rem, 88vw)"
        aria-label="Menu"
      >
        <Sidebar.Header>
          <Sidebar.Title>Pegline</Sidebar.Title>
          <Sidebar.Close onClick={() => setIsMenuOpen(false)} />
        </Sidebar.Header>
        <Sidebar.Body>
          <nav className="menu-nav" aria-label="Pages">
            <NavLinks onGo={() => setIsMenuOpen(false)} />
          </nav>
          <p className="is-quiet is-small">Signed in as {you.name}</p>
        </Sidebar.Body>
      </Sidebar>
      <Find isOpen={isFinding} onOpenChange={setIsFinding} />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-foot">
        A demo. {office.company.name}, its people, customers and suppliers are
        made up, and nothing here is tax or accounting advice.
      </footer>
      <ScrollMemory />
    </>
  );
}

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <WorkProvider
        waiting={({ failed, again }) => (
          <main id="main" className="page is-empty">
            {failed ? (
              <EmptyState>
                <EmptyState.Title as="h1">
                  The office can’t be reached
                </EmptyState.Title>
                <EmptyState.Description>
                  Nothing in it has changed.
                </EmptyState.Description>
                <EmptyState.Actions>
                  <Button color="primary" onClick={again}>
                    Try again
                  </Button>
                </EmptyState.Actions>
              </EmptyState>
            ) : (
              <Loader aria-label="Getting the office" />
            )}
          </main>
        )}
      >
        <Frame />
      </WorkProvider>
    </Theme>
  );
}
