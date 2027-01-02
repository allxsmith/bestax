import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import {
  Avatar,
  Icon,
  IconButton,
  Paragraph,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { COMPANY, ME } from './blocks/skelderby-world';
import { useLatest } from './bucketrow.ts';
import { Mark } from './composites/Bucket.tsx';
import { useCurrentInView } from './composites/hooks.ts';
import { SearchDialog } from './composites/SearchDialog.tsx';

const LATEST = [
  { to: '/', name: 'The story' },
  { to: '/during', name: 'During' },
  { to: '/afterward', name: 'Afterward' },
];

function Pages() {
  const { pathname } = useLocation();
  const rowRef = useCurrentInView(pathname);
  const pages = [
    ...(useLatest() ? LATEST : []),
    { to: '/incidents', name: 'All incidents' },
  ];
  return (
    <nav className="top-pages" aria-label="Main" ref={rowRef}>
      {pages.map(({ to, name }) => (
        <Link
          key={to}
          to={to}
          aria-current={
            pathname === to
              ? 'page'
              : pathname.startsWith(`${to}/`) || undefined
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
  return (
    <>
      <SkipLink href="#main" />
      <header className="top">
        <div className="top-bar wrap">
          <Link to="/" className="top-brand">
            <Mark />
            <span>Bucketrow</span>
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
            <Avatar name={ME.name} className="top-me" />
          </div>
        </div>
      </header>
      <SearchDialog open={isSearching} onOpenChange={setIsSearching} />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="wrap">
        <Paragraph className="foot is-quiet">
          A demo. {COMPANY.name}, its people and this morning are made up.
        </Paragraph>
      </footer>
      <ScrollMemory />
    </>
  );
}

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <Frame />
    </Theme>
  );
}
