import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import {
  Button,
  Container,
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
import { Mark } from './composites/art';
import { CommandMenu } from './composites/CommandMenu';
import { PAGES } from './composites/places';
import { DayProvider, useDay } from './day';
import { needsYou } from './reading';
import { many } from './write';

/** Which page of the bar an address belongs to. */
function sectionOf(pathname: string) {
  if (pathname === '/' || pathname.startsWith('/runs')) return '/';
  return PAGES.find(({ to }) => to !== '/' && pathname.startsWith(to))?.to;
}

function NavLinks({ onGo }: { onGo?: () => void }) {
  const { day } = useDay();
  const on = sectionOf(useLocation().pathname);
  const waiting = needsYou(day).length;
  return PAGES.map(({ to, name }) => (
    <Link
      key={to}
      to={to}
      aria-current={on === to ? 'page' : undefined}
      onClick={onGo}
    >
      {name}
      {to === '/waiting' && waiting > 0 ? (
        <span className="nav-count">
          <span aria-hidden="true">{waiting}</span>
          <span className="is-sr-only">, {many(waiting, 'agent')}</span>
        </span>
      ) : null}
    </Link>
  ));
}

function Frame() {
  const { day } = useDay();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFinding, setIsFinding] = useState(false);
  return (
    <>
      <header className="site-head">
        <Container className="site-head-row">
          <Link to="/" className="site-brand">
            <Mark />
            Clackbox
          </Link>
          <nav className="site-nav" aria-label="Main">
            <NavLinks />
          </nav>
          <div className="site-tools">
            <IconButton
              icon={<Icon name="magnifying-glass" />}
              aria-label="Search"
              title="Search"
              onClick={() => setIsFinding(true)}
            />
            <SchemeToggle />
            <span className="site-you" title={day.you.name}>
              <span aria-hidden="true">{day.you.initials}</span>
              <span className="is-sr-only">Signed in as {day.you.name}</span>
            </span>
            <IconButton
              className="site-menu-button"
              icon={<Icon name="bars" />}
              aria-label="Menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
            />
          </div>
        </Container>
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
          <Sidebar.Title>Clackbox</Sidebar.Title>
          <Sidebar.Close onClick={() => setIsMenuOpen(false)} />
        </Sidebar.Header>
        <Sidebar.Body>
          <nav className="menu-nav" aria-label="Pages">
            <NavLinks onGo={() => setIsMenuOpen(false)} />
          </nav>
          <p className="is-quiet is-small">Signed in as {day.you.name}</p>
        </Sidebar.Body>
      </Sidebar>
      <CommandMenu isOpen={isFinding} onOpenChange={setIsFinding} />
      <main id="main" tabIndex={-1}>
        <Container className="page">
          <Outlet />
        </Container>
      </main>
      <Container as="footer" className="site-foot">
        A demo on a scripted day. Marlpit Seeds, its agents and its customers
        are made up, and no AI service is running.
      </Container>
      <ScrollMemory />
    </>
  );
}

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <DayProvider
        waiting={({ failed, again }) => (
          <main id="main" className="page is-waiting">
            {failed ? (
              <EmptyState>
                <EmptyState.Title as="h1">
                  Your agents can’t be reached
                </EmptyState.Title>
                <EmptyState.Description>
                  They may still be running. Nothing was changed.
                </EmptyState.Description>
                <EmptyState.Actions>
                  <Button color="primary" onClick={again}>
                    Try again
                  </Button>
                </EmptyState.Actions>
              </EmptyState>
            ) : (
              <Loader aria-label="Finding your agents" />
            )}
          </main>
        )}
      >
        <Frame />
      </DayProvider>
    </Theme>
  );
}
