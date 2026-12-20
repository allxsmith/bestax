import { createBrowserRouter, useLocation, useNavigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Box,
  Dropdown,
  Icon,
  IconButton,
  Menu,
  Paragraph,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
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
          <Tag color="success" isLight isRounded displayTouch="none" mr="2">
            Live
          </Tag>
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
          />
          <IconButton
            as="a"
            href="#help"
            icon="circle-question"
            aria-label="Help and docs"
            color="text"
            displayMobile="none"
          />
          <AccountMenu name="Avery Okonjo" detail="Workspace owner">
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

const router = createBrowserRouter([{ path: '*', Component: Shell }]);

export default function App() {
  return <RouterProvider router={router} />;
}
