import { Link, Outlet, useMatch } from 'react-router';
import { Container, SkipLink, Span, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { useKeepOvens } from './composites/hooks';
import { Mark } from './composites/Mark';

export function Layout() {
  const { mode } = useColorMode();
  const keep = useKeepOvens();
  const onCircuit = Boolean(useMatch('/circuits/:id'));
  const onOverview = Boolean(useMatch('/'));
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main">Skip to the figures</SkipLink>
      <header className="site-head">
        <Container className="site-head-row">
          <Link to={keep('/')} className="site-brand">
            <Mark />
            Daylarder
          </Link>
          <Span className="is-quiet site-place" textSize="7">
            Quernhouse, 60 kW roof, 120 kWh battery
          </Span>
          <nav className="site-nav" aria-label="Main">
            <Link to={keep('/')} aria-current={onOverview ? 'page' : undefined}>
              Overview
            </Link>
            <Link
              to={keep('/circuits/cold-store')}
              aria-current={onCircuit ? 'page' : undefined}
            >
              Circuits
            </Link>
          </nav>
          <SchemeToggle className="site-scheme" />
        </Container>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollMemory />
    </Theme>
  );
}
