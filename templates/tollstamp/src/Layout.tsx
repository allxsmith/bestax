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
import { ReleaseProvider } from './composites/ReleaseProvider';
import { keepClearOf, sayIt, useInView } from './composites/hooks';
import { PAGES } from './composites/pages';
import { useReleasing } from './composites/releasing';
import { browserStore } from './data/browserStore';

export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <ReleaseProvider store={browserStore}>
        <Site />
      </ReleaseProvider>
    </Theme>
  );
}

function Site() {
  const { pathname } = useLocation();
  const { said, problem } = useReleasing();
  const navRef = useInView(pathname);
  // An address may end in a slash.
  const here = pathname.replace(/(.)\/+$/, '$1');
  return (
    <>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <header>
        <Container className="page-width site-head">
          <Link to="/" className="site-brand">
            <Mark />
            Tollstamp
          </Link>
          <nav className="site-nav" aria-label="Main" ref={navRef}>
            {PAGES.map(({ to, name, under }) => (
              <Link
                key={to}
                to={to}
                aria-current={
                  here === to || (under && here.startsWith(under))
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
            <Avatar name={ME.name} size={40} className="site-me" />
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
            A demo. {COMPANY.name}, its releases and its checks are made up.
          </Paragraph>
        </Container>
      </footer>
      <StatusRegion items={said} describe={sayIt} />
      <ScrollMemory />
    </>
  );
}
