import { useRef, useState } from 'react';
import { Link, Outlet, useLocation, useParams } from 'react-router';
import {
  Avatar,
  Button,
  Icon,
  IconButton,
  Notification,
  Paragraph,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { COMPANY, ME } from './blocks/skelderby-world';
import { keepClearOf, useFocusAfter } from './composites/hooks.ts';
import { Mark } from './composites/Mark.tsx';
import { SearchDialog } from './composites/SearchDialog.tsx';
import { FobwickProvider, useFobwick } from './fobwick.tsx';
import { pageOf } from './keys.ts';

/** The pages, the two about one key staying with the key you're looking at. */
function Pages() {
  const { pathname } = useLocation();
  const { id } = useParams();
  const { keys } = useFobwick();
  const key = keys.find(each => each.id === id) ?? keys[0];
  const all = { to: '/keys', name: 'All keys' };
  const pages = key
    ? [
        { to: pageOf(key.id, keys), name: 'One key' },
        all,
        { to: `/replace/${key.id}`, name: 'Replace it' },
      ]
    : [all];
  return (
    <nav className="top-pages" aria-label="Main">
      {pages.map(({ to, name }) => (
        <Link
          key={name}
          to={to}
          aria-current={pathname === to ? 'page' : undefined}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}

function Frame() {
  const [isSearching, setIsSearching] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const { isStarted, startOver, failures, isStale } = useFobwick();
  const focusAfter = useFocusAfter(mainRef, isStarted);
  return (
    <>
      <SkipLink href="#main" />
      <header className="top wrap">
        <Link to="/" className="top-brand">
          <Mark />
          Fobwick
        </Link>
        <Pages />
        <div className="top-end">
          <span className="top-company">{COMPANY.name}</span>
          <IconButton
            icon={<Icon name="magnifying-glass" />}
            aria-label="Search"
            title="Search"
            onClick={() => setIsSearching(true)}
          />
          <SchemeToggle />
          <Avatar name={ME.name} color="primary" className="top-me" />
        </div>
      </header>
      <SearchDialog open={isSearching} onOpenChange={setIsSearching} />
      <main id="main" tabIndex={-1} ref={mainRef}>
        {(failures > 0 || isStale) && (
          <div className="wrap notice" ref={keepClearOf}>
            {/* A new one each time, so a second failure is told too. */}
            <Notification key={failures} color="danger" role="alert" mb="0">
              {failures > 0 &&
                'The key store didn’t take all of that. Try it again. '}
              {isStale &&
                'The key store didn’t answer, so this may be out of date.'}
            </Notification>
          </div>
        )}
        <Outlet />
      </main>
      <footer className="wrap">
        <div className="foot">
          <Paragraph mb="0">
            A demo. {COMPANY.name} and these keys are made up. A real key is
            never shown here, only its name.
          </Paragraph>
          {isStarted && (
            <Button
              className="text-button"
              onClick={() => {
                focusAfter();
                void startOver();
              }}
            >
              Undo every step
            </Button>
          )}
        </div>
      </footer>
      <ScrollMemory />
    </>
  );
}

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <FobwickProvider>
        <Frame />
      </FobwickProvider>
    </Theme>
  );
}
