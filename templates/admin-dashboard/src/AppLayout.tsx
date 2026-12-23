import { useState } from 'react';
import {
  Link,
  Outlet,
  useLoaderData,
  useLocation,
  useNavigate,
  useRevalidator,
  useSubmit,
} from 'react-router';
import {
  Block,
  Box,
  Button,
  Dropdown,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
} from './blocks/app-shell';
import { useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { LiveToggle } from './blocks/live-data';
import { adminApi, ago } from './api';

// The signed-in admin's frame: the app shell with Mossgate's nav, its
// search over customers and pages, the bell, and the account.
export async function layoutLoader() {
  const [{ customers }, { notices }] = await Promise.all([
    adminApi.customers(),
    adminApi.overview(),
  ]);
  const count = (status?: string) =>
    (status
      ? customers.filter(c => c.status === status)
      : customers
    ).length.toLocaleString('en-US');
  return {
    counts: { all: count(), trial: count('Trial'), pastDue: count('Past due') },
    search: customers.map(c => ({ id: c.id, name: c.name, plan: c.plan })),
    notices,
  };
}

export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="seedling"
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
      />
      <Strong>Mossgate</Strong>
      <Tag isRounded displayMobile="none">
        Admin
      </Tag>
    </Flex>
  );
}

function DemoNote() {
  return (
    <Box
      hasShadow={false}
      bgColor="info"
      backgroundColorShade="soft"
      p="3"
      mt="5"
      mb="0"
    >
      <Flex alignItems="center" justifyContent="space-between" gap="2" mb="1">
        <Flex alignItems="center" gap="1">
          <Icon name="flask" textColor="info" colorShade="bold" />
          <Strong textColor="info" colorShade="bold">
            Demo data
          </Strong>
        </Flex>
        <Block mb="0" displayDesktop="none">
          <LiveToggle />
        </Block>
      </Flex>
      <Paragraph textSize="7" mb="2">
        Every number is made up in your browser, and the live ones tick every
        few seconds.
      </Paragraph>
      <ResetData />
    </Box>
  );
}

// Puts the customers, settings and team back as they started, for a visitor
// who deleted or changed them. The accounts stay, so they stay signed in.
function ResetData() {
  const { revalidate } = useRevalidator();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="small"
      isOutlined
      color="info"
      isLoading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await adminApi.resetData();
          await revalidate();
        } finally {
          setBusy(false);
        }
      }}
    >
      <Icon name="rotate-left" />
      <Span>Reset the data</Span>
    </Button>
  );
}

export function AppLayout() {
  const { counts, search, notices } = useLoaderData<typeof layoutLoader>();
  const session = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const submit = useSubmit();
  const role = session?.user.role ?? 'member';
  // The workspace's settings and team are for an owner or an admin (App.tsx
  // guards them), so nobody else is shown a way there. Security is each
  // account's own, so every role has it.
  const manages = role === 'owner' || role === 'admin';

  const nav: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { to: '/app', label: 'Dashboard', icon: 'gauge-high', end: true },
      ],
    },
    {
      label: 'Customers',
      items: [
        {
          to: '/app/customers',
          label: 'All customers',
          icon: 'building',
          count: counts.all,
        },
        {
          to: '/app/customers',
          search: 'status=trial',
          label: 'Trials',
          icon: 'hourglass-half',
          count: counts.trial,
        },
        {
          to: '/app/customers',
          search: 'status=past-due',
          label: 'Past due',
          icon: 'triangle-exclamation',
          count: counts.pastDue,
        },
      ],
    },
    {
      label: 'Settings',
      items: [
        ...(manages
          ? [
              {
                to: '/app/settings',
                label: 'General',
                icon: 'sliders',
                end: true,
              },
              { to: '/app/settings/team', label: 'Team', icon: 'users' },
            ]
          : []),
        {
          to: '/app/account/security',
          label: 'Security',
          icon: 'shield-halved',
        },
      ],
    },
  ];

  return (
    <AppShell
      brand={<Brand />}
      home="/app"
      nav={nav}
      navFooter={<DemoNote />}
      search={
        <SearchButton
          placeholder="Search customers and pages"
          actions={[
            ...nav.flatMap(group =>
              group.items.map(item => ({
                id: item.search ? `${item.to}?${item.search}` : item.to,
                label: item.label,
                group: 'Pages',
                icon: <Icon name={item.icon} />,
              }))
            ),
            {
              id: '/app/customers?add=1',
              label: 'Add a customer',
              group: 'Actions',
              icon: <Icon name="plus" />,
            },
            ...(manages
              ? [
                  {
                    id: '/app/settings/team',
                    label: 'Invite someone',
                    group: 'Actions',
                    icon: <Icon name="user-plus" />,
                  },
                ]
              : []),
            ...search.map(c => ({
              id: `/app/customers/${c.id}`,
              label: c.name,
              group: 'Customers',
              icon: <Icon name="building" />,
              hint: <Tag>{c.plan}</Tag>,
            })),
          ]}
          // An action on the page already open shows its form over it, where it is.
          onSelect={to =>
            navigate(to, { preventScrollReset: to === `${pathname}?add=1` })
          }
        />
      }
      actions={
        <>
          <Block mb="0" mr="2" displayTouch="none">
            <LiveToggle />
          </Block>
          <Notifications
            notices={notices.map(n => ({ ...n, when: ago(n.minutes) }))}
            footer={<Link to="/app">See the activity on the dashboard</Link>}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu
            name={session?.user.name ?? 'Signed in'}
            detail={role[0].toUpperCase() + role.slice(1)}
          >
            {manages && (
              <>
                <Dropdown.Item
                  as="button"
                  onClick={() => navigate('/app/settings')}
                >
                  <Icon name="sliders" mr="2" />
                  Settings
                </Dropdown.Item>
                <Dropdown.Item
                  as="button"
                  onClick={() => navigate('/app/settings/team')}
                >
                  <Icon name="users" mr="2" />
                  Team
                </Dropdown.Item>
              </>
            )}
            <Dropdown.Item
              as="button"
              onClick={() => navigate('/app/account/security')}
            >
              <Icon name="shield-halved" mr="2" />
              Security
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item
              as="button"
              onClick={() =>
                submit(null, { method: 'post', action: '/sign-out' })
              }
            >
              <Icon name="right-from-bracket" mr="2" />
              Sign out
            </Dropdown.Item>
          </AccountMenu>
        </>
      }
    >
      <Outlet />
    </AppShell>
  );
}
