import { Link, Outlet, useMatch } from 'react-router';
import {
  Container,
  SkipLink,
  Span,
  Theme,
  classNames,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { useKeepSplit } from './composites/hooks';
import { Mark } from './composites/Mark';

export function Layout() {
  const { mode } = useColorMode();
  const keep = useKeepSplit();
  const onCampaign = Boolean(useMatch('/campaigns/:id'));
  const onOverview = Boolean(useMatch('/'));
  return (
    <Theme isRoot colorMode={mode}>
      <SkipLink href="#main">Skip to the figures</SkipLink>
      <header className={classNames('site-head', { 'is-band': onOverview })}>
        <Container className="site-head-row">
          <Link to={keep('/')} className="site-brand">
            <Mark />
            Pennantry
          </Link>
          <Span className="is-quiet site-place" textSize="7">
            Otterholt Cabins, fall season
          </Span>
          <nav className="site-nav" aria-label="Main">
            <Link to={keep('/')} aria-current={onOverview ? 'page' : undefined}>
              Overview
            </Link>
            <Link
              to={keep('/campaigns/slow-mornings')}
              aria-current={onCampaign ? 'page' : undefined}
            >
              Campaigns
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
