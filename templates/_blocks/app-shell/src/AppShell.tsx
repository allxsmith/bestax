import { Fragment, useState, type ReactNode } from 'react';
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
  /** The nav column's links, in groups. */
  nav: NavGroup[];
  /** What sits at the foot of the nav column, such as a note or a help link. */
  navFooter?: ReactNode;
  /** The middle of the header, such as a search field. */
  search?: ReactNode;
  /** The end of the header: the bell, a light and dark switch, the account. */
  actions?: ReactNode;
  /** The page. */
  children: ReactNode;
  /** Whether the column starts collapsed to its rail. */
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
 * icons on a wide screen and is a drawer on a phone, and the page.
 */
export function AppShell({
  brand,
  home = '/',
  nav,
  navFooter,
  search,
  actions,
  children,
  defaultCollapsed = false,
}: AppShellProps) {
  const { pathname, search: query } = useLocation();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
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
      <AppFrame.Nav rail>
        <NavColumn nav={nav} current={current} footer={navFooter} />
      </AppFrame.Nav>
      {/* The page sits on the scheme's second shade, a step off the boxes on
          it, and fills the frame's height, so a short page has no band
          under it. */}
      <AppFrame.Main display="flex" flexDirection="column">
        <Section bgColor="scheme-main-bis" flexGrow="1" p="5">
          <Container>{children}</Container>
        </Section>
      </AppFrame.Main>
    </AppFrame>
  );
}
