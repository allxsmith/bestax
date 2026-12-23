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
import { ago, salesApi } from './api';

// The signed-in frame: the app shell with Tidewell's nav, its search over
// deals, reps and pages, the bell, and the account.
export async function layoutLoader() {
  return salesApi.layout();
}

export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="water"
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
      />
      <Strong>Tidewell</Strong>
      <Tag isRounded displayMobile="none">
        Sales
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
        Every deal and figure is made up in your browser, and wins land every
        few seconds.
      </Paragraph>
      <ResetData />
    </Box>
  );
}

// Puts the deals and the forecast calls back as they started, for a
// visitor who added or changed them. The accounts stay, so they stay
// signed in.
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
          await salesApi.resetData();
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
  const { counts, reps, deals, notices } = useLoaderData<typeof layoutLoader>();
  const session = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const submit = useSubmit();
  const role = session?.user.role ?? 'member';

  const nav: NavGroup[] = [
    {
      label: 'Sales',
      items: [
        { to: '/app', label: 'Overview', icon: 'chart-line', end: true },
        { to: '/app/pipeline', label: 'Pipeline', icon: 'filter' },
        {
          to: '/app/deals',
          label: 'Deals',
          icon: 'handshake',
          count: counts.open.toLocaleString('en-US'),
        },
        { to: '/app/forecast', label: 'Forecast', icon: 'bullseye' },
      ],
    },
    {
      label: 'Team',
      items: [
        {
          to: '/app/reps',
          label: 'Reps',
          icon: 'user-tie',
          count: counts.reps,
        },
        {
          to: '/app/territories',
          label: 'Territories',
          icon: 'map-location-dot',
          count: counts.territories,
        },
      ],
    },
    {
      label: 'Account',
      items: [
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
          placeholder="Search deals, reps and pages"
          actions={[
            ...nav.flatMap(group =>
              group.items.map(item => ({
                id: item.to,
                label: item.label,
                group: 'Pages',
                icon: <Icon name={item.icon} />,
              }))
            ),
            {
              id: '/app/deals?add=1',
              label: 'Add a deal',
              group: 'Actions',
              icon: <Icon name="plus" />,
            },
            ...reps.map(r => ({
              id: `/app/reps/${r.id}`,
              label: r.name,
              group: 'Reps',
              icon: <Icon name="user-tie" />,
            })),
            ...deals.map(d => ({
              id: `/app/deals?q=${encodeURIComponent(d.company)}`,
              label: d.company,
              group: 'Deals',
              icon: <Icon name="handshake" />,
              hint: <Tag>{d.stage}</Tag>,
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
            footer={<Link to="/app/forecast">See the forecast</Link>}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu
            name={session?.user.name ?? 'Signed in'}
            detail={role[0].toUpperCase() + role.slice(1)}
          >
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
