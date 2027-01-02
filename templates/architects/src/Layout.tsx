import { useEffect, useRef } from 'react';
import {
  Link as RouterLink,
  Outlet,
  useLocation,
  useMatches,
  useParams,
} from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Footer,
  Link,
  Paragraph,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteNavbar } from './blocks/site-navbar';
import { Mark } from './drawings/marks.tsx';
import { projectOf } from './projects.ts';
import {
  ADDRESS,
  DEMO_LINE,
  EMAIL,
  FULL_NAME,
  LINKS,
  NAME,
  PHONE,
} from './site.ts';
import { YoursProvider } from './yours.tsx';

/** The browser's tab takes the page's name, or the building's. */
function usePageTitle() {
  const { id } = useParams();
  const page = useMatches()
    .map(({ handle }) => (handle as { title?: string } | undefined)?.title)
    .findLast(Boolean);
  const title = projectOf(id)?.name ?? page;
  useEffect(() => {
    document.title = title ? `${title} - ${NAME}` : NAME;
  }, [title]);
}

/**
 * A link that goes away with its page leaves the focus nowhere, so the new
 * page's heading takes it, which reads it out. A link in the bar keeps it.
 */
function useHeadingFocus() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastRef = useRef(pathname);
  useEffect(() => {
    if (lastRef.current === pathname) return;
    lastRef.current = pathname;
    const { activeElement, body } = document;
    if (activeElement === body || activeElement === mainRef.current)
      mainRef.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [pathname]);
  return mainRef;
}

/** Every page, between the bar and the footer. */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  const mainRef = useHeadingFocus();
  usePageTitle();
  return (
    <Theme isRoot colorMode={mode}>
      <div className="site">
        <SkipLink href="#main" />
        <SiteNavbar
          contained
          className="bar"
          brand={
            <span className="brand">
              <Mark />
              {NAME}
            </span>
          }
          links={LINKS}
          touchActions={<SchemeToggle />}
          actions={
            <>
              <Button as={RouterLink} to="/yours" color="primary">
                Put yours on the street
              </Button>
              <SchemeToggle />
            </>
          }
        />
        <YoursProvider>
          <main ref={mainRef} id="main" tabIndex={-1}>
            <Outlet key={pathname} />
          </main>
        </YoursProvider>
        <Footer>
          <Container>
            <Columns>
              <Column>
                <Paragraph textWeight="semibold">{FULL_NAME}</Paragraph>
                <Paragraph>{ADDRESS}</Paragraph>
              </Column>
              <Column>
                <Paragraph textWeight="semibold">
                  <Link href={`mailto:${EMAIL}`}>{EMAIL}</Link>
                </Paragraph>
                <Paragraph>
                  <Link href={`tel:${PHONE.replace('-', '')}`}>{PHONE}</Link>
                </Paragraph>
              </Column>
              <Column>
                <Paragraph className="quiet">{DEMO_LINE}</Paragraph>
              </Column>
            </Columns>
          </Container>
        </Footer>
        <ScrollMemory />
      </div>
    </Theme>
  );
}
