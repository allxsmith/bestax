import { Link as RouterLink, Outlet, useLocation } from 'react-router';
import {
  AppFrame,
  Block,
  Buttons,
  Button,
  ConfigProvider,
  Flex,
  Icon,
  Link,
  Span,
  Theme,
  type TableOfContentsItem,
} from '@allxsmith/bestax-bulma';
import { prismHighlighter } from './blocks/code-highlight';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { OnThisPage } from './blocks/doc-parts';
import { DocsSidebar } from './blocks/docs-sidebar';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteSearch } from './blocks/site-search';
import { Header, VersionMenu } from './composites/Header';
import { ENTRIES, SITE, TOP, docAt, navFor, type Doc } from './content';

/** A page's parts for the list beside it, the smaller ones under their own. */
function contentsOf(doc: Doc): TableOfContentsItem[] {
  const items: TableOfContentsItem[] = [];
  for (const { id, title, level } of doc.parts) {
    const over = items.at(-1);
    if (level === 3 && over) {
      over.children = [...(over.children ?? []), { id, label: title }];
    } else {
      items.push({ id, label: title });
    }
  }
  return items;
}

/** What the drawer has over the sidebar, since the bar has no room for it. */
function DrawerTop() {
  const { pathname } = useLocation();
  return (
    <Block visibilityDesktop="hidden" mb="4">
      <Buttons>
        {TOP.map(part => {
          const here = pathname.startsWith(part.under);
          return (
            <Button
              key={part.to}
              as={RouterLink}
              to={part.to}
              size="small"
              color={here ? 'primary' : undefined}
              aria-current={here ? 'true' : undefined}
            >
              {part.label}
            </Button>
          );
        })}
      </Buttons>
      <Flex gap="2">
        <VersionMenu />
        <SchemeToggle />
      </Flex>
    </Block>
  );
}

function Foot() {
  return (
    <Flex
      flexWrap="wrap"
      alignItems="center"
      columnGap="5"
      rowGap="2"
      p="5"
      textSize="7"
    >
      <Span>
        © 2026 {SITE.name}, an invented library. Docs under CC BY 4.0, code
        samples under MIT.
      </Span>
      <Link as={RouterLink} to="/help#status">
        Status
      </Link>
      <Link as={RouterLink} to="/help">
        Get help
      </Link>
      <Link as={RouterLink} to="/releases">
        Release notes
      </Link>
      <Span ml="auto">
        <Icon
          name="circle"
          size="small"
          textColor="success"
          colorShade="on-scheme"
        />{' '}
        All systems running
      </Span>
    </Flex>
  );
}

/**
 * Every page: the bar, the page, and the foot. A page of the docs has the
 * sidebar at its left and its own parts at its right. The others keep the
 * sidebar put away on the desktop, and in the drawer below it.
 */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  const doc = docAt(pathname);
  return (
    <Theme isRoot colorMode={mode}>
      <ConfigProvider codeHighlighter={prismHighlighter}>
        <SiteSearch
          entries={ENTRIES}
          label="Search docs"
          suggested={[
            '/guides/quick-start',
            '/guides/retries',
            '/api/queue-enqueue',
            '/cli',
          ]}
          tries={['queues', 'events', 'workers']}
          help={
            <Link href={`mailto:${SITE.email}`}>
              Ask us, if it should be here
            </Link>
          }
        >
          <AppFrame navCollapsed={!doc} labels={{ nav: 'Docs' }}>
            <AppFrame.Header>
              <Header />
            </AppFrame.Header>
            <AppFrame.Nav width="17rem">
              <DrawerTop />
              <DocsSidebar sections={navFor(pathname)} onMuted />
            </AppFrame.Nav>
            <AppFrame.Main>
              <Outlet />
            </AppFrame.Main>
            {doc && (
              <AppFrame.Aside
                width="16rem"
                p="4"
                visibilityTouch="hidden"
                aria-label="About this page"
              >
                <OnThisPage key={doc.to} items={contentsOf(doc)}>
                  <Link as={RouterLink} to="/help">
                    <Icon name="flag" size="small" /> Report a problem
                  </Link>
                </OnThisPage>
              </AppFrame.Aside>
            )}
            <AppFrame.Footer>
              <Foot />
            </AppFrame.Footer>
          </AppFrame>
        </SiteSearch>
      </ConfigProvider>
      <ScrollMemory />
    </Theme>
  );
}
