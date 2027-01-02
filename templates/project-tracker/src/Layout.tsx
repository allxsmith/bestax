import { useCallback, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Kbd,
  Loader,
  Sidebar,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { AddBox } from './composites/AddBox';
import { Face, Mark } from './composites/art';
import { Keys } from './composites/Keys';
import { PAGES } from './composites/places';
import { useKept } from './hooks';
import type { FrameContext } from './pages/Next';
import { personOf } from './reading';
import { useWork, WorkProvider } from './work';

/** Every way of seeing the work, and each thing in it, is under the first. */
const pageOf = (pathname: string) =>
  PAGES.find(({ to }) => to !== '/' && pathname === to)?.to ?? '/';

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
  const { board } = useWork();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFinding, setIsFinding] = useState(false);
  const [isShowingKeys, setIsShowingKeys] = useState(false);
  const [hasKeys, setHasKeys] = useKept('tallshelf-keys', true);
  const find = useCallback(() => setIsFinding(true), []);
  const you = personOf(board, board.you);
  return (
    <>
      <header className="site-head">
        <Link to="/" className="site-brand">
          <Mark />
          Tallshelf
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLinks />
        </nav>
        <div className="site-tools">
          <Button isRounded className="site-find" onClick={find}>
            <Icon name="magnifying-glass" size="small" />
            <span>Find or add</span>
            <Kbd aria-hidden="true">/</Kbd>
          </Button>
          <IconButton
            className="site-find-small"
            isRounded
            icon={<Icon name="magnifying-glass" />}
            aria-label="Find or add"
            title="Find or add"
            onClick={find}
          />
          <SchemeToggle />
          <span className="site-you">
            <Face person={you} size={40} />
            <span className="is-sr-only">Signed in as {you.name}</span>
          </span>
          <IconButton
            className="site-menu-button"
            isRounded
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
          <Sidebar.Title>Tallshelf</Sidebar.Title>
          <Sidebar.Close onClick={() => setIsMenuOpen(false)} />
        </Sidebar.Header>
        <Sidebar.Body>
          <nav className="menu-nav" aria-label="Pages">
            <NavLinks onGo={() => setIsMenuOpen(false)} />
          </nav>
          <p className="is-quiet is-small">Signed in as {you.name}</p>
        </Sidebar.Body>
      </Sidebar>
      <AddBox isOpen={isFinding} onOpenChange={setIsFinding} />
      <Keys
        isOpen={isShowingKeys}
        onOpenChange={setIsShowingKeys}
        onFind={find}
        isOn={hasKeys}
        onTurn={setHasKeys}
      />
      <main id="main" tabIndex={-1}>
        <Outlet context={{ find, hasKeys } satisfies FrameContext} />
      </main>
      <footer className="site-foot">
        <span>
          A demo. The Garrow Quay Museum, its boats and everyone who works there
          are made up.
        </span>
        <Button
          isRounded
          size="small"
          className="is-plain"
          onClick={() => setIsShowingKeys(true)}
        >
          Keyboard shortcuts
        </Button>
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
                  The shelf can’t be reached
                </EmptyState.Title>
                <EmptyState.Description>
                  Nothing on it has changed.
                </EmptyState.Description>
                <EmptyState.Actions>
                  <Button color="primary" isRounded onClick={again}>
                    Try again
                  </Button>
                </EmptyState.Actions>
              </EmptyState>
            ) : (
              <Loader aria-label="Getting the shelf" />
            )}
          </main>
        )}
      >
        <Frame />
      </WorkProvider>
    </Theme>
  );
}
