import { Link, Outlet, useLocation } from 'react-router';
import {
  Avatar,
  Container,
  Notification,
  Paragraph,
  SkipLink,
  StatusRegion,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { COMPANY, ME } from './blocks/skelderby-world';
import { Mark } from './composites/Mark';
import { SearchDialog } from './composites/SearchDialog';
import { WatchProvider } from './composites/WatchProvider';
import { keepClearOf, sayIt, useInView } from './composites/hooks';
import { PAGES } from './composites/pages';
import { useWatching } from './composites/watching';
import { browserStore } from './data/browserStore';

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <WatchProvider store={browserStore}>
        <Site />
      </WatchProvider>
    </Theme>
  );
}

function Site() {
  const { pathname } = useLocation();
  const { said, problem } = useWatching();
  const navRef = useInView(pathname);
  return (
    <>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <header>
        <Container className="page-width site-head">
          <Link to="/" className="site-brand">
            <Mark />
            Owlbarrow
          </Link>
          <nav className="site-nav" aria-label="Main" ref={navRef}>
            {PAGES.map(({ to, name, under }) => (
              <Link
                key={to}
                to={to}
                aria-current={
                  (under ? pathname.startsWith(under) : pathname === '/')
                    ? 'page'
                    : undefined
                }
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="site-tools">
            <span className="is-quiet site-place">{COMPANY.name}</span>
            <SearchDialog />
            <SchemeToggle className="site-tool" />
            <Avatar
              name={ME.name}
              color="primary"
              size={40}
              className="site-me"
            />
          </div>
        </Container>
      </header>
      <main id="main" tabIndex={-1}>
        {problem && (
          <div className="site-problem" ref={keepClearOf}>
            <Container className="page-width">
              <Notification color="danger" role="alert" mb="0">
                {problem}
              </Notification>
            </Container>
          </div>
        )}
        <Outlet />
      </main>
      <footer>
        <Container className="page-width site-foot">
          <Paragraph className="is-quiet">
            A demo. {COMPANY.name}, its logs and these alerts are made up.
            “Usual” is a guess from the days before, not a count of what was
            lost.
          </Paragraph>
        </Container>
      </footer>
      <StatusRegion items={said} describe={sayIt} />
      <ScrollMemory />
    </>
  );
}
