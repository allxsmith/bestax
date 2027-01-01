import { useState } from 'react';
import {
  Link,
  createBrowserRouter,
  useLocation,
  useNavigate,
  type RouteObject,
} from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  AppFrame,
  Box,
  Button,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Menu,
  Paragraph,
  Tag,
  Title,
  useAppFrame,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
  type RowLink,
} from './blocks/app-shell';

// The block on its own: the frame round a page that names where you are,
// with made-up links, notices and an account.
const NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: 'gauge-high', end: true }],
  },
  {
    label: 'Orders',
    items: [
      { to: '/orders', label: 'All orders', icon: 'box', count: '1,204' },
      // Under All orders, and listed after it: still current on its own page.
      { to: '/orders/new', label: 'New order', icon: 'plus' },
      {
        to: '/orders',
        search: 'status=open',
        label: 'Open',
        icon: 'hourglass-half',
        count: '38',
      },
    ],
  },
  {
    label: 'Settings',
    items: [{ to: '/settings', label: 'General', icon: 'sliders' }],
  },
];

function Brand() {
  return (
    <>
      <Icon
        name="seedling"
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
        mr="2"
      />
      <strong>Fernway</strong>
      <Tag isRounded displayMobile="none" ml="3">
        Admin
      </Tag>
    </>
  );
}

function Page() {
  const { pathname, search } = useLocation();
  return (
    <>
      <Title as="h1" size="4">
        A page in the frame
      </Title>
      <Box>
        <Paragraph>
          You're on <code>{pathname + search}</code>. The burger folds the
          column to a rail of icons on a wide screen, and opens it as a drawer
          on a phone.
        </Paragraph>
      </Box>
    </>
  );
}

function Shell() {
  const navigate = useNavigate();
  return (
    <AppShell
      brand={<Brand />}
      nav={NAV}
      navFooter={
        <Menu>
          <Menu.List>
            <Menu.Item href="#help" icon={<Icon name="circle-question" />}>
              Help and docs
            </Menu.Item>
          </Menu.List>
        </Menu>
      }
      search={
        <SearchButton
          placeholder="Search orders and pages"
          actions={NAV.flatMap(group =>
            group.items.map(item => ({
              id: item.search ? `${item.to}?${item.search}` : item.to,
              label: item.label,
              group: group.label,
              icon: <Icon name={item.icon} />,
            }))
          )}
          onSelect={id => navigate(id)}
        />
      }
      // The header holds as much as an admin's: a Live tag from the desktop
      // breakpoint up, the bell, a help link from a tablet up, and the
      // account, so the preview shows the row fitting at every width.
      actions={
        <>
          <PaleTag color="success" isRounded displayTouch="none" mr="2">
            Live
          </PaleTag>
          <Notifications
            notices={[
              {
                id: 'n1',
                icon: 'credit-card',
                color: 'warning',
                text: 'A payment failed for order A-1041.',
                when: '1 h ago',
                unread: true,
              },
              {
                id: 'n2',
                icon: 'box',
                color: 'success',
                text: 'Order A-1042 shipped.',
                when: '3 h ago',
              },
            ]}
            onMarkAllRead={() => {}}
            footer={<Link to="/orders">See every order</Link>}
          />
          <IconButton
            as="a"
            href="#help"
            icon="circle-question"
            aria-label="Help and docs"
            color="text"
            displayMobile="none"
          />
          <AccountMenu name="Casey Miller" detail="Workspace owner">
            <Dropdown.Item as="button">Account</Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item as="button">Sign out</Dropdown.Item>
          </AccountMenu>
        </>
      }
    >
      <Page />
    </AppShell>
  );
}

// The column's own content: a Menu whose items each have an icon, so it is
// its own rail when the column folds.
function OwnColumn() {
  const frame = useAppFrame();
  const rail = Boolean(frame?.navCollapsed && !frame.isDrawer);
  return (
    <Flex flexDirection="column" p={rail ? '0' : '2'}>
      {!rail && (
        <Paragraph textSize="7" textColor="grey" px="2" pt="2">
          A column of the app's own
        </Paragraph>
      )}
      <Menu>
        <Menu.List>
          <Menu.Item
            as={Link}
            to="/fill"
            icon={<Icon name="comments" />}
            active
            aria-current="page"
          >
            Chats
          </Menu.Item>
          <Menu.Item as={Link} to="/" icon={<Icon name="gauge-high" />}>
            Back to the admin
          </Menu.Item>
        </Menu.List>
      </Menu>
    </Flex>
  );
}

// The shell with its column's content, its page filling the frame, an aside
// beside it, and its fold held by the page: a chat app's shape.
function FillShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [aside, setAside] = useState(true);
  return (
    <AppShell
      brand={<Brand />}
      navContent={<OwnColumn />}
      navLabel="Chats"
      fill
      resizable
      search={
        // A chat's title, as a chat app gives the header. It asks for no
        // width of its own and takes what the header has left, so it ends in
        // an ellipsis where the header does, on a phone too. No helper clips
        // a line or sets a width of 0.
        <Title
          as="p"
          size="6"
          mb="0"
          flexGrow="1"
          style={{
            width: 0,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          A conversation whose title runs well past a phone's header
        </Title>
      }
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      aside={
        aside && (
          <AppFrame.Aside aria-label="Side panel" width="20rem" p="4">
            <Title as="h2" size="6">
              Beside the page
            </Title>
            <Paragraph>An aside the app gives the shell.</Paragraph>
          </AppFrame.Aside>
        )
      }
    >
      <Flex
        flexDirection="column"
        justifyContent="space-between"
        flexGrow="1"
        p="4"
        style={{ minHeight: 0 }}
      >
        <Title as="h1" size="4">
          A page that fills the frame
        </Title>
        <Flex gap="2" flexWrap="wrap">
          <Button onClick={() => setCollapsed(on => !on)}>
            {collapsed ? 'Open the column' : 'Fold the column'}
          </Button>
          <Button onClick={() => setAside(on => !on)}>
            {aside ? 'Close the aside' : 'Open the aside'}
          </Button>
        </Flex>
      </Flex>
    </AppShell>
  );
}

// A page in rows, as a dashboard lays out its panels, with the column
// linking to each. The third has something to flag.
const ROWS: RowLink[] = [
  { id: 'overview', label: 'Overview', icon: 'gauge-high', count: 8 },
  { id: 'cpu', label: 'CPU', icon: 'microchip', count: 2 },
  { id: 'disk', label: 'Disk', icon: 'hard-drive', alert: '1 firing' },
  { id: 'network', label: 'Network', icon: 'network-wired', count: 3 },
  { id: 'logs', label: 'Logs', icon: 'list-check', count: 2 },
];

// The shell with its column linking to the rows of one long page, and
// starting as the rail: a dashboard's shape.
function RowsShell() {
  return (
    <AppShell
      brand={<Brand />}
      rows={ROWS}
      rowsLabel="On this dashboard"
      defaultCollapsed
      resizable
    >
      {ROWS.map(row => (
        <section key={row.id} id={row.id} aria-labelledby={`${row.id}-title`}>
          <Box mb="5">
            <Title as="h2" size="5" id={`${row.id}-title`}>
              {row.label}
            </Title>
            {/* Taller than a window, so each row scrolls to the top. */}
            <Paragraph style={{ minHeight: '60rem' }}>
              The column's link to this row goes to <code>#{row.id}</code>.
            </Paragraph>
          </Box>
        </section>
      ))}
    </AppShell>
  );
}

const routes: RouteObject[] = [
  { path: '/fill', Component: FillShell },
  { path: '/rows', Component: RowsShell },
  { path: '*', Component: Shell },
];

const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});

export default function App() {
  return <RouterProvider router={router} />;
}
