import { useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import {
  Avatar,
  Button,
  Icon,
  IconButton,
  Paragraph,
  SkipLink,
  StatusRegion,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { PaleNotice } from './blocks/pale-tones';
import { ScrollMemory } from './blocks/scroll-memory';
import { COMPANY, ME } from './blocks/skelderby-world';
import {
  keepClearOf,
  sayIt,
  useCurrentInView,
  useFocusAfter,
  useSaid,
} from './composites/hooks.ts';
import { Mark } from './composites/Mark.tsx';
import { PAGES } from './composites/pages.ts';
import { SearchDialog } from './composites/SearchDialog.tsx';
import { headline } from './composites/words.ts';
import { LatchroundProvider, useLatchround } from './latchround.tsx';

function Pages() {
  const { pathname } = useLocation();
  const navRef = useCurrentInView(pathname);
  return (
    <nav className="top-pages" aria-label="Main" ref={navRef}>
      {PAGES.map(({ to, name }) => (
        <Link
          key={to}
          to={to}
          aria-current={
            pathname === to
              ? 'page'
              : to !== '/' && pathname.startsWith(`${to}/`)
                ? 'true'
                : undefined
          }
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
  const { rooms, keys, given, tried, next } = useLatchround();
  const { isChanged, startOver, failures, isStale } = useLatchround();
  const focusAfter = useFocusAfter(mainRef, isChanged);
  const said = useSaid(`${headline(rooms, keys, given, tried)}.`);
  const asked = useSaid(
    next.isAsked ? 'A scan is asked for.' : 'The scan is called off.'
  );
  return (
    <>
      <SkipLink href="#main" />
      <header className="top">
        <div className="wrap top-row">
          <Link to="/" className="top-brand">
            <Mark />
            Latchround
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
        </div>
      </header>
      <SearchDialog open={isSearching} onOpenChange={setIsSearching} />
      <main id="main" tabIndex={-1} ref={mainRef}>
        {(failures > 0 || isStale) && (
          <div className="wrap notice" ref={keepClearOf}>
            {/* A new one each time, so a second failure is told too. */}
            <PaleNotice key={failures} color="danger" role="alert" mb="0">
              {failures > 0 && 'The scanner didn’t take that. Try it again. '}
              {isStale &&
                'The scanner didn’t answer, so this may be out of date.'}
            </PaleNotice>
          </div>
        )}
        <Outlet />
      </main>
      <StatusRegion items={said} describe={sayIt} />
      <StatusRegion items={asked} describe={sayIt} />
      <footer className="wrap">
        <div className="foot">
          <Paragraph mb="0">
            A demo. {COMPANY.name}, its pages and these scans are made up. A
            page a scan didn’t reach isn’t a safe one.
          </Paragraph>
          {isChanged && (
            <Button
              className="text-button"
              onClick={() => {
                focusAfter();
                void startOver();
              }}
            >
              Undo all your changes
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
      <LatchroundProvider>
        <Frame />
      </LatchroundProvider>
    </Theme>
  );
}
