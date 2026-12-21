import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Link, matchPath, useLocation } from 'react-router';
import {
  AppFrame,
  Badge,
  Container,
  Flex,
  Icon,
  Menu,
  Navbar,
  Section,
  Tag,
  useAppFrame,
  useControlled,
} from '@allxsmith/bestax-bulma';

/** A link in the nav column. */
export interface NavItem {
  /** Where it goes. */
  to: string;
  label: string;
  /** A Font Awesome name: the icon the rail keeps when the column collapses. */
  icon: string;
  /** A count beside the label, such as how many rows the page lists. */
  count?: ReactNode;
  /**
   * Whether the item is current only on its own path, and not on the paths
   * under it. A dashboard at `/app` takes it, so it isn't current on
   * `/app/customers` too.
   */
  end?: boolean;
  /** The query its address must have to be current, for a view of a list. */
  search?: string;
}

/** A group of links under a label. */
export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * A link to a row of the page, for a page that is one long view in rows,
 * such as a dashboard's rows of panels.
 */
export interface RowLink {
  /** The `id` of the row's element on the page, which the link goes to. */
  id: string;
  label: string;
  /** A Font Awesome name: the icon the rail keeps when the column collapses. */
  icon: string;
  /** A count beside the label, such as how many panels the row holds. */
  count?: ReactNode;
  /**
   * What the row has to flag, such as "1 firing". It takes the count's place
   * beside the label, in the danger color, and marks the row's icon with a
   * dot, which the rail keeps.
   */
  alert?: ReactNode;
}

export interface AppShellProps {
  /**
   * The app's mark and name, linking home, at the start of the header. On a
   * phone it shares the row with the burger and the actions' icons, and a
   * brand too long for the room left is cut at its end, so show only the
   * mark and a short name there.
   */
  brand: ReactNode;
  /** Where the brand links. */
  home?: string;
  /** The nav column's links, in groups. Leave it out when `rows` or `navContent` fills the column. */
  nav?: NavGroup[];
  /**
   * The nav column links to the rows of the page in place of `nav`'s pages,
   * for an app that is one long page: each link goes to the element whose
   * `id` it names, and the current one is the row at the top of the window.
   */
  rows?: RowLink[];
  /**
   * The heading over the row links.
   * @defaultValue "On this page"
   */
  rowsLabel?: string;
  /**
   * What the nav column holds in place of `nav`'s links, such as a chat app's
   * list of conversations. It draws its own rail: while the column is folded
   * on a wide screen (`useAppFrame()` gives `navCollapsed` without
   * `isDrawer`), render a `Menu` whose items each have an `icon`, which the
   * frame shows as the rail, and hide the rest.
   */
  navContent?: ReactNode;
  /**
   * The nav column's name for a screen reader, such as "Chats".
   * @defaultValue the frame's own, "Sections"
   */
  navLabel?: string;
  /** What sits at the foot of the nav column, such as a note or a help link. */
  navFooter?: ReactNode;
  /** The middle of the header, such as a search field or the page's title. */
  search?: ReactNode;
  /** The end of the header: the bell, a light and dark switch, the account. */
  actions?: ReactNode;
  /** The page. */
  children: ReactNode;
  /**
   * The page fills the frame under the header, edge to edge, with no Section
   * or Container round it: for a page that lays itself out and scrolls its
   * own parts, such as a chat's thread over its composer. The page is as tall
   * as the window less the header, so give it a column layout.
   */
  fill?: boolean;
  /**
   * What sits beside the page from the breakpoint up: an `AppFrame.Aside`, or
   * a component that renders one, such as a side panel. Below the breakpoint
   * the frame puts an aside under the page, so render something else there,
   * or nothing.
   */
  aside?: ReactNode;
  /**
   * Whether the column is folded to its rail, when you hold the state, such
   * as an app that folds it to make room for a side panel. Update it from
   * `onCollapsedChange`.
   */
  collapsed?: boolean;
  /** Called with the state the burger, or the rail, asks for. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Whether the column starts collapsed to its rail, when the shell holds the state. */
  defaultCollapsed?: boolean;
}

function isCurrent(item: NavItem, pathname: string, search: string) {
  const onPath = matchPath({ path: item.to, end: item.end ?? false }, pathname);
  if (!onPath) return false;
  if (item.search === undefined) return true;
  // A view stays current with more in the query, such as a page or a sort.
  const params = new URLSearchParams(search);
  return [...new URLSearchParams(item.search)].every(([key, value]) =>
    params.getAll(key).includes(value)
  );
}

const itemKey = (item: NavItem) => `${item.to}?${item.search ?? ''}`;

/**
 * The column's links, and its footer while the column is open. Folded to the
 * rail, the column keeps only the icons, so the footer and the padding go;
 * the drawer on a phone always has room for both.
 */
function NavColumn({
  nav,
  current,
  footer,
}: {
  nav: NavGroup[];
  current: NavItem | undefined;
  footer: ReactNode;
}) {
  const frame = useAppFrame();
  const rail = Boolean(frame?.navCollapsed && !frame.isDrawer);
  // Beside the label: at the column's far edge while it's open. The rail
  // shows the label in a tooltip, where a float would sit over its words.
  const beside = rail ? ({ ml: '2' } as const) : ({ float: 'right' } as const);
  return (
    <Flex flexDirection="column" p={rail ? '0' : '2'}>
      <Menu>
        {nav.map(group => (
          <Fragment key={group.label}>
            <Menu.Label>{group.label}</Menu.Label>
            <Menu.List>
              {group.items.map(item => {
                const active = item === current;
                return (
                  <Menu.Item
                    key={itemKey(item)}
                    as={Link}
                    to={item.search ? `${item.to}?${item.search}` : item.to}
                    icon={<Icon name={item.icon} />}
                    active={active}
                    aria-current={active ? 'page' : undefined}
                  >
                    {item.label}
                    {item.count !== undefined && (
                      <Tag isRounded {...beside}>
                        {item.count}
                      </Tag>
                    )}
                  </Menu.Item>
                );
              })}
            </Menu.List>
          </Fragment>
        ))}
      </Menu>
      {!rail && footer}
    </Flex>
  );
}

/**
 * The row at the top of the window: the last one whose element has reached
 * the line under the header, or the last one of all once the page is
 * scrolled to its foot, where a short last row never reaches that line.
 */
function useCurrentRow(rows: RowLink[] | undefined) {
  const ids = (rows ?? []).map(row => row.id).join(' ');
  const [current, setCurrent] = useState<string | undefined>(rows?.[0]?.id);
  useEffect(() => {
    if (!ids) return;
    const list = ids.split(' ');
    const root = document.documentElement;
    let frame = 0;
    const read = () => {
      frame = 0;
      // AppFrame pads the scroll by its header's height, which is where an
      // in-page link lands a row. A few pixels more let a row that landed
      // there count.
      const line =
        (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + 8;
      const atFoot =
        root.scrollHeight > window.innerHeight &&
        window.scrollY + window.innerHeight >= root.scrollHeight - 2;
      let found: string | undefined;
      let last: string | undefined;
      for (const id of list) {
        const element = document.getElementById(id);
        if (!element) continue;
        found ??= id;
        last = id;
        if (element.getBoundingClientRect().top <= line) found = id;
      }
      setCurrent(atFoot ? last : found);
    };
    const queue = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    // A row that folds or loads moves the ones under it with no scroll.
    const resized = new ResizeObserver(queue);
    resized.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      resized.disconnect();
    };
  }, [ids]);
  return current;
}

/**
 * The column's links to the rows of the page, under their heading, and its
 * footer while the column is open, as `NavColumn` keeps it. Each is a plain
 * in-page link, so the browser scrolls the row under the header, where
 * AppFrame pads the scroll, and moves focus there.
 */
function RowColumn({
  rows,
  label,
  footer,
}: {
  rows: RowLink[];
  label: string;
  footer: ReactNode;
}) {
  const frame = useAppFrame();
  const rail = Boolean(frame?.navCollapsed && !frame.isDrawer);
  const current = useCurrentRow(rows);
  // Beside the label: at the column's far edge while it's open. The rail
  // shows the label in a tooltip, where a float would sit over its words.
  const beside = rail ? ({ ml: '2' } as const) : ({ float: 'right' } as const);
  return (
    <Flex flexDirection="column" p={rail ? '0' : '2'}>
      <Menu>
        <Menu.Label>{label}</Menu.Label>
        <Menu.List>
          {rows.map(row => {
            const active = row.id === current;
            const flagged = row.alert !== undefined;
            return (
              <Menu.Item
                key={row.id}
                href={`#${row.id}`}
                icon={
                  flagged ? (
                    <Badge dot color="danger" overlap="square">
                      <Icon name={row.icon} />
                    </Badge>
                  ) : (
                    <Icon name={row.icon} />
                  )
                }
                active={active}
                aria-current={active ? 'location' : undefined}
              >
                {row.label}
                {flagged ? (
                  <Tag color="danger" isLight isRounded {...beside}>
                    {row.alert}
                  </Tag>
                ) : (
                  row.count !== undefined && (
                    <Tag isRounded {...beside}>
                      {row.count}
                    </Tag>
                  )
                )}
              </Menu.Item>
            );
          })}
        </Menu.List>
      </Menu>
      {!rail && footer}
    </Flex>
  );
}

/**
 * The frame every signed-in page of an admin sits in: AppFrame's header
 * across the top with the brand, the burger, a search and the account, the
 * nav column of links in groups down the side, which collapses to a rail of
 * icons on a wide screen and is a drawer on a phone, and the page. An app
 * whose column holds something else, such as a chat's conversations, gives
 * it as `navContent`, one that is a single long page gives its `rows`, and
 * one whose page lays itself out takes `fill` and an `aside` beside it.
 */
export function AppShell({
  brand,
  home = '/',
  nav = [],
  rows,
  rowsLabel = 'On this page',
  navContent,
  navLabel,
  navFooter,
  search,
  actions,
  children,
  fill = false,
  aside,
  collapsed: collapsedProp,
  onCollapsedChange,
  defaultCollapsed = false,
}: AppShellProps) {
  const { pathname, search: query } = useLocation();
  const [collapsed, setOwnCollapsed] = useControlled(
    collapsedProp,
    defaultCollapsed
  );
  const setCollapsed = (next: boolean) => {
    setOwnCollapsed(next);
    onCollapsedChange?.(next);
  };
  // One item is current, whatever the nav's order: of the items that match,
  // the most specific, its path the longest (`/orders/new` over `/orders`),
  // and of two on the same path, the view (a list with ?status=) over the
  // list's own item.
  const rank = (item: NavItem) =>
    item.to.length * 2 + (item.search === undefined ? 0 : 1);
  const current = nav
    .flatMap(group => group.items)
    .filter(item => isCurrent(item, pathname, query))
    .reduce<NavItem | undefined>(
      (best, item) => (best && rank(best) >= rank(item) ? best : item),
      undefined
    );

  return (
    <AppFrame navCollapsed={collapsed} onNavCollapsedChange={setCollapsed}>
      <AppFrame.Header>
        <Navbar aria-label="App">
          {/* The row gives way to fit the window, as app-shell.css says:
              the search first, and on a phone the brand. */}
          <Navbar.Brand flexGrow="1" flexShrink="1" className="app-shell-row">
            <Navbar.Item as={Link} to={home} className="app-shell-brand">
              {brand}
            </Navbar.Item>
            <AppFrame.Burger ml="0" />
            <Flex alignItems="center" flexGrow="1" className="app-shell-search">
              {search}
            </Flex>
            <Flex alignItems="center" gap="1" pr="2">
              {actions}
            </Flex>
          </Navbar.Brand>
        </Navbar>
      </AppFrame.Header>
      <AppFrame.Nav rail aria-label={navLabel}>
        {navContent ??
          (rows ? (
            <RowColumn rows={rows} label={rowsLabel} footer={navFooter} />
          ) : (
            <NavColumn nav={nav} current={current} footer={navFooter} />
          ))}
      </AppFrame.Nav>
      {fill ? (
        // The page is the window less the header, so its own parts scroll
        // and the frame's document doesn't. No helper sets a height from
        // the frame's header variable, so it's a style.
        <AppFrame.Main
          display="flex"
          flexDirection="column"
          style={{
            height: 'calc(100dvh - var(--bulma-app-frame-header-height))',
            minHeight: 0,
          }}
        >
          {children}
        </AppFrame.Main>
      ) : (
        // The page sits on the scheme's second shade, a step off the boxes
        // on it, and fills the frame's height, so a short page has no band
        // under it.
        <AppFrame.Main display="flex" flexDirection="column">
          <Section bgColor="scheme-main-bis" flexGrow="1" p="5">
            <Container>{children}</Container>
          </Section>
        </AppFrame.Main>
      )}
      {aside}
    </AppFrame>
  );
}
