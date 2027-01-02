import { useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Button, Icon, IconButton, SkipLink } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { Face } from './composites/Face';
import { Find } from './composites/Find';
import { Mark } from './composites/Mark';
import { Notice, say } from './composites/Notice';
import { useKeptFocus } from './composites/useKeptFocus';
import { COMPANY, ME, office, personOf, useOffice } from './bakehouse';

const PAGES = [
  { to: '/', label: 'The table' },
  { to: '/hiring', label: 'Hiring' },
  { to: '/people', label: 'People' },
  { to: '/time-off', label: 'Time off' },
  { to: '/numbers', label: 'Numbers' },
];

function Header() {
  const { pathname, key } = useLocation();
  // Open for the page it was opened on, so going somewhere closes it.
  const [openOn, setOpenOn] = useState<string>();
  const [isFinding, setIsFinding] = useState(false);
  const isOpen = openOn === key;
  const me = personOf(useOffice(), ME)!;
  return (
    <header className="site-head">
      <div className="site-row">
        <Link to="/" className="site-brand">
          <Mark />
          Trestleby
        </Link>
        <nav
          id="site-nav"
          className={`site-nav ${isOpen ? 'is-open' : ''}`}
          aria-label="Main"
          onKeyDown={event => {
            if (event.key !== 'Escape' || !isOpen) return;
            setOpenOn(undefined);
            document.getElementById('site-menu')?.focus();
          }}
        >
          {PAGES.map(({ to, label }) => (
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
              onClick={() => setOpenOn(undefined)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-tools">
          <IconButton
            color="text"
            icon="magnifying-glass"
            aria-label="Find someone"
            onClick={() => setIsFinding(true)}
          />
          <SchemeToggle />
          <Link
            to={`/people/${ME}`}
            className="site-me"
            aria-label={`${me.name}, you`}
          >
            <Face name={me.name} />
          </Link>
          <Button
            id="site-menu"
            color="text"
            className="site-menu"
            aria-label="Menu"
            aria-expanded={isOpen}
            aria-controls="site-nav"
            onClick={() => setOpenOn(isOpen ? undefined : key)}
          >
            <Icon name={isOpen ? 'xmark' : 'bars'} />
          </Button>
        </div>
      </div>
      <Find isOpen={isFinding} onOpenChange={setIsFinding} />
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
          <p>
            A demo. {COMPANY}, its people and everyone who applies are made up.
          </p>
          <Button
            color="text"
            size="small"
            onClick={() => {
              office.startOver();
              say('It’s this morning again, and everything is as it was.');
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
