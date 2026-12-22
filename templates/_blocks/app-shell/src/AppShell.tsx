import { Fragment, type ReactNode } from 'react';
import { Link, matchPath, useLocation } from 'react-router';
import {
  AppFrame,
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
import { ResizableNav } from './ResizableNav.tsx';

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
  /** The nav column's links, in groups. Leave it out when `navContent` fills the column. */
  nav?: NavGroup[];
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
  /**
   * Puts a handle on the nav column's edge that a drag or the arrow keys
   * move, so a visitor sets the column's width, up to 30% of the window. The
   * browser remembers it. The rail and the drawer on a phone keep their own
   * widths.
   */
  resizable?: boolean;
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
                      <Tag isRounded float="right">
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
 * The frame every signed-in page of an admin sits in: AppFrame's header
 * across the top with the brand, the burger, a search and the account, the
 * nav column of links in groups down the side, which collapses to a rail of
 * icons on a wide screen and is a drawer on a phone, and the page. An app
 * whose column holds something else, such as a chat's conversations, gives
 * it as `navContent`, and one whose page lays itself out takes `fill` and an
 * `aside` beside it.
 */
export function AppShell({
  brand,
  home = '/',
  nav = [],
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
  resizable = false,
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

  const Nav = resizable ? ResizableNav : AppFrame.Nav;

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
            {/* One name, open or shut: aria-expanded says which. */}
            <AppFrame.Burger ml="0" aria-label="Navigation" />
            <Flex alignItems="center" flexGrow="1" className="app-shell-search">
              {search}
            </Flex>
            <Flex alignItems="center" gap="1" pr="2">
              {actions}
            </Flex>
          </Navbar.Brand>
        </Navbar>
      </AppFrame.Header>
      <Nav rail aria-label={navLabel}>
        {navContent ?? (
          <NavColumn nav={nav} current={current} footer={navFooter} />
        )}
      </Nav>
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
