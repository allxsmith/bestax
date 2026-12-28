import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Buttons,
  Flex,
  FloatButton,
  FloatButtons,
  Group,
  Icon,
  IconButton,
  IconText,
  Sidebar,
  Span,
  Stack,
  Strong,
  Tabs,
  Tag,
  Tooltip,
  classNames,
} from '@allxsmith/bestax-bulma';
import { AccountsTab } from './AccountsTab.tsx';
import { CREDIT, onLiveDemo, REPOSITORY } from './credit.ts';
import { InboxTab } from './InboxTab.tsx';
import type { RouterLike, ViewerPage } from './pages.ts';
import { PagesTab } from './PagesTab.tsx';
import { SchemeSwitch, useColorMode, type Scheme } from '../color-scheme';
import { sourceOf } from './sources.ts';
import { template } from './template.ts';
import { useDemo } from './useDemo.ts';
import { useSchemeOnScreen } from './useSchemeOnScreen.ts';
import { useSite } from './useSite.ts';
import './page-viewer.css';

export interface PageViewerProps {
  router?: RouterLike;
  pages?: readonly { path: string; title: string }[];
  // Open at first, as the viewer's own preview shows it for the gallery.
  defaultOpen?: boolean;
}

const PHONE = '(max-width: 768px)';

function usePhone() {
  return useSyncExternalStore(
    listener => {
      const query = window.matchMedia(PHONE);
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => window.matchMedia(PHONE).matches
  );
}

// Where the button floats: tight against the right edge, a quarter of the way
// down. A corner belongs to the template, whose chat keeps Send in one and
// whose panels keep their buttons in the others, none of which scroll out
// from under it. Here it sits mostly in the page's margin, over what scrolls.
// A phone's margin is too narrow for that, so there it's a tab on the edge,
// placed by page-viewer.css.
const BUTTON_PLACE = {
  '--bulma-affix-offset-vertical': '25%',
  '--bulma-affix-offset-horizontal': '0.25rem',
} as CSSProperties;

// The file each template's pages are drawn in when no route names one.
const APP_FILE = 'src/App.tsx';

// The scheme on screen. A template that keeps it in the color-scheme block's
// store follows the store, which the viewer's switch sets. Any other one
// sets it its own way, with a switch of its own or a scheme pinned on
// <html>, so the viewer leaves the store alone, which could rewrite the
// pin, and reads the scheme off the page.
function FollowingStore(props: PageViewerProps) {
  const { scheme } = useColorMode();
  return <Viewer {...props} scheme={scheme} />;
}

function ReadingPage(props: PageViewerProps) {
  return <Viewer {...props} scheme={useSchemeOnScreen()} />;
}

export function PageViewer(props: PageViewerProps) {
  return template.schemeSwitch ? (
    <FollowingStore {...props} />
  ) : (
    <ReadingPage {...props} />
  );
}

// Each tab keeps its index when there is no Accounts tab between them.
const TAB = { pages: 0, accounts: 1, inbox: 2 } as const;

function Viewer({
  router,
  pages: given,
  defaultOpen = false,
  scheme,
}: PageViewerProps & { scheme: Scheme }) {
  const site = useSite(router, given);
  const demo = useDemo(site.settled);
  const phone = usePhone();
  // A demo with an inbox may sign no one in, as a store without accounts
  // does. One whose accounts were all deleted keeps the tab while someone is
  // signed in, and its reset, on the inbox then, puts them back.
  const hasAccounts =
    demo !== null && (demo.accounts.length > 0 || demo.user !== null);
  const [open, setOpen] = useState(defaultOpen);
  // The panel is drawn from the first time it opens, so a page that never
  // opens it pays nothing for it, and shows no edge of it.
  const [drawn, setDrawn] = useState(defaultOpen);
  const [picked, setTab] = useState<number>(TAB.pages);
  // The accounts can go while their tab is the one showing.
  const tab = picked === TAB.accounts && !hasAccounts ? TAB.pages : picked;
  // The file of the page it was found for, so a page opened since shows
  // none until its own is found.
  const [found, setFound] = useState<{ page: ViewerPage; file: string }>();
  const titleId = useId();

  const here = site.current;
  useEffect(() => {
    if (!open || !here) return;
    let live = true;
    void sourceOf(here, APP_FILE).then(file => {
      if (live) setFound({ page: here, file });
    });
    return () => {
      live = false;
    };
  }, [open, here]);
  const source = found && found.page === here ? found.file : undefined;

  // The inbox's tab counts as read once it's showing.
  const inboxShown = open && tab === TAB.inbox && demo !== null;
  const markSeen = demo?.markSeen;
  useEffect(() => {
    if (inboxShown) markSeen?.();
  }, [inboxShown, markSeen]);

  const unread = demo?.unread ?? 0;
  const name = unread
    ? `Pages and demo tools, ${unread} new ${unread === 1 ? 'message' : 'messages'}`
    : 'Pages and demo tools';
  // Neutral: dark on a light page and light on a dark one, so it never
  // competes with the template's own buttons.
  const neutral = scheme === 'dark' ? 'light' : 'dark';
  const close = () => setOpen(false);
  // On a phone the panel covers the page, so picking a page closes it.
  const afterPick = () => phone && close();

  const pagesTab = (
    <PagesTab
      active={open && (demo === null || tab === TAB.pages)}
      pages={site.pages}
      current={here}
      signedIn={Boolean(demo?.user)}
      role={demo?.user?.role}
      onPick={page => {
        site.go(page);
        afterPick();
      }}
    />
  );

  return (
    <>
      <FloatButtons
        position="top-right"
        className={phone ? 'page-viewer-tab-place' : undefined}
        style={phone ? undefined : BUTTON_PLACE}
      >
        {/* The tab has no room for a number, so it has a dot, and its name
            says how many. */}
        <Badge
          {...(phone
            ? { dot: true, position: 'top-left' }
            : { content: unread, overlap: 'circle' })}
          color="danger"
          invisible={unread === 0}
        >
          <FloatButton
            aria-label={name}
            icon={<Icon name="compass" variant="regular" />}
            color={neutral}
            className={phone ? 'page-viewer-tab' : undefined}
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => {
              if (open) {
                close();
                return;
              }
              setDrawn(true);
              // A frame after the panel is first drawn, so it slides in.
              requestAnimationFrame(() =>
                requestAnimationFrame(() => setOpen(true))
              );
            }}
          />
        </Badge>
        {/* A template's visitor may never open the panel, so on the live
            demos this says what the page is made with. It keeps the referrer,
            as the panel's own links to bestax do, so bestax.io can tell a
            visit came from a demo. */}
        {onLiveDemo() && (
          <FloatButton
            as="a"
            href={template.gallery}
            target="_blank"
            rel="noopener"
            aria-label={CREDIT}
            showLabel
            color={neutral}
            className={classNames(
              'page-viewer-credit',
              phone && 'page-viewer-tab'
            )}
          />
        )}
      </FloatButtons>
      {drawn && (
        <Sidebar
          isOpen={open}
          onClose={close}
          position="right"
          width="440px"
          isFullwidth={phone}
          overlay={phone}
          aria-labelledby={titleId}
          data-page-viewer
        >
          <Sidebar.Header>
            <Group gap="3" alignItems="flex-start" flexGrow="1">
              <Icon
                name="compass"
                variant="regular"
                size="large"
                bgColor={neutral}
                textColor={scheme === 'dark' ? 'dark' : 'light'}
                radius="large"
                features="fa-lg"
              />
              <Stack gap="1">
                <Sidebar.Title id={titleId}>{template.title}</Sidebar.Title>
                {demo?.user ? (
                  <Group
                    gap="2"
                    alignItems="center"
                    textSize="7"
                    textColor="grey"
                  >
                    <Avatar
                      name={demo.user.name}
                      size="24x24"
                      color="primary"
                      aria-hidden
                    />
                    <Span>
                      Signed in as <Strong>{demo.user.name}</Strong>
                    </Span>
                  </Group>
                ) : (
                  <IconText
                    iconProps={
                      hasAccounts
                        ? { name: 'circle-user', variant: 'regular' }
                        : { name: 'sitemap' }
                    }
                    textSize="7"
                    textColor="grey"
                  >
                    {hasAccounts
                      ? 'Signed out'
                      : `${site.pages.length} ${site.pages.length === 1 ? 'page' : 'pages'}`}
                  </IconText>
                )}
              </Stack>
            </Group>
            <Sidebar.Close onClick={close} />
          </Sidebar.Header>
          <Sidebar.Body>
            {here && (
              <Box
                bgColor="primary"
                backgroundColorShade="soft"
                p="3"
                mb="4"
                data-testid="this-page"
              >
                <Flex alignItems="center" gap="3">
                  <Stack gap="1" flexGrow="1">
                    <IconText
                      iconProps={{ name: 'file-lines', variant: 'regular' }}
                      textSize="7"
                      textWeight="semibold"
                      textTransform="uppercase"
                      textColor="grey"
                    >
                      This page
                    </IconText>
                    <Group gap="2" alignItems="center">
                      <Strong>{here.title}</Strong>
                      <Tag isRounded fontFamily="code">
                        {here.path}
                      </Tag>
                    </Group>
                    {source && (
                      <IconText
                        iconProps={{ name: 'file-code', variant: 'regular' }}
                        textSize="7"
                        fontFamily="code"
                        textColor="grey"
                        data-testid="source"
                      >
                        {source}
                      </IconText>
                    )}
                  </Stack>
                  {template.stackblitz && source && (
                    <Tooltip label="Open in StackBlitz" position="left">
                      <IconButton
                        as="a"
                        href={`${template.stackblitz}?file=${source}`}
                        target="_blank"
                        rel="noreferrer"
                        icon="arrow-up-right-from-square"
                        aria-label="Open this page's source in StackBlitz"
                      />
                    </Tooltip>
                  )}
                </Flex>
              </Box>
            )}
            {demo ? (
              <Tabs
                isFullwidth
                // Three tabs with their icons and counts fit a phone small.
                size={phone ? 'small' : undefined}
                value={tab}
                onChange={setTab}
              >
                <Tabs.List>
                  <Tabs.Tab index={TAB.pages}>
                    <Icon name="sitemap" />
                    <Span>Pages</Span>
                    <Tag isRounded ml="2">
                      {site.pages.length}
                    </Tag>
                  </Tabs.Tab>
                  {hasAccounts && (
                    <Tabs.Tab index={TAB.accounts}>
                      <Icon name="users" />
                      <Span>Accounts</Span>
                    </Tabs.Tab>
                  )}
                  <Tabs.Tab index={TAB.inbox}>
                    <Icon name="inbox" />
                    <Span>Inbox</Span>
                    {unread > 0 && (
                      <Tag isRounded color="primary" ml="2">
                        {unread}
                      </Tag>
                    )}
                  </Tabs.Tab>
                </Tabs.List>
                <Tabs.Content>
                  <Tabs.Content.Item index={TAB.pages}>
                    {pagesTab}
                  </Tabs.Content.Item>
                  {hasAccounts && (
                    <Tabs.Content.Item index={TAB.accounts}>
                      <AccountsTab
                        demo={demo}
                        onChange={() => {
                          site.reopen();
                          demo.reload();
                          afterPick();
                        }}
                      />
                    </Tabs.Content.Item>
                  )}
                  <Tabs.Content.Item index={TAB.inbox}>
                    <InboxTab
                      messages={demo.messages}
                      hasAccounts={hasAccounts}
                      onReset={() => {
                        site.reopen();
                        demo.reload();
                      }}
                      onOpen={path => {
                        site.open(path);
                        afterPick();
                      }}
                    />
                  </Tabs.Content.Item>
                </Tabs.Content>
              </Tabs>
            ) : (
              pagesTab
            )}
          </Sidebar.Body>
          <Sidebar.Footer>
            <Flex
              justifyContent="space-between"
              alignItems="center"
              gap="3"
              mb="3"
              data-testid="credit"
            >
              <IconText
                iconProps={{ name: 'cubes' }}
                textSize="7"
                textColor="grey"
              >
                {CREDIT}
              </IconText>
              <Buttons mb="0">
                <Button
                  as="a"
                  size="small"
                  href={template.gallery}
                  target="_blank"
                  rel="noopener"
                >
                  bestax.io
                </Button>
                <Button
                  as="a"
                  size="small"
                  href={REPOSITORY}
                  target="_blank"
                  rel="noopener"
                >
                  <Icon name="github" variant="brands" />
                  <Span>GitHub</Span>
                </Button>
              </Buttons>
            </Flex>
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              {template.schemeSwitch ? (
                <>
                  <IconText
                    iconProps={{ name: 'palette' }}
                    textSize="7"
                    textColor="grey"
                  >
                    Color scheme
                  </IconText>
                  <SchemeSwitch />
                </>
              ) : (
                <IconText
                  iconProps={
                    template.scheme === 'both'
                      ? { name: 'circle-half-stroke' }
                      : {
                          name: template.scheme === 'dark' ? 'moon' : 'sun',
                          variant: 'regular',
                        }
                  }
                  textSize="7"
                  textColor="grey"
                >
                  {template.scheme === 'both'
                    ? 'Light and dark are up to this template'
                    : `This template is ${template.scheme} only`}
                </IconText>
              )}
            </Flex>
          </Sidebar.Footer>
        </Sidebar>
      )}
    </>
  );
}
