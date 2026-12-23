import { useState } from 'react';
import {
  Link,
  Outlet,
  useNavigate,
  useSubmit,
  useLocation,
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
import { SchemeToggle } from './blocks/color-scheme';
import { crmApi } from './api';
import { TODAY } from './data/seed';
import { dueDay } from './dates';
import { isOpen, quietFor, useCrm } from './composites/useCrm';
import { useSend } from './composites/useSend';
import { KIND } from './composites/Tags';

function Brand() {
  return (
    <Flex alignItems="center" gap="1">
      <Icon
        name="signs-post"
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
      />
      <Strong>Cairnway</Strong>
      <Tag isRounded displayMobile="none">
        CRM
      </Tag>
    </Flex>
  );
}

// Says the data is made up, and puts it back as it started. The accounts
// stay, so whoever pressed it stays signed in.
function DemoNote() {
  const [send, toast] = useSend();
  const [busy, setBusy] = useState(false);
  return (
    <Box
      hasShadow={false}
      bgColor="info"
      backgroundColorShade="soft"
      p="3"
      mt="5"
      mb="0"
    >
      <Flex alignItems="center" gap="1" mb="1">
        <Icon name="flask" textColor="info" colorShade="bold" />
        <Strong textColor="info" colorShade="bold">
          Demo data
        </Strong>
      </Flex>
      <Paragraph textSize="7" mb="2">
        Every client, deal and call is made up, and kept in your browser.
      </Paragraph>
      <Button
        size="small"
        isLoading={busy}
        onClick={async () => {
          setBusy(true);
          await send(crmApi.reset, 'The data is back as it started.');
          setBusy(false);
        }}
      >
        <Icon name="rotate-left" />
        <Span>Reset the data</Span>
      </Button>
      {toast}
    </Box>
  );
}

export function AppLayout() {
  const crm = useCrm();
  const navigate = useNavigate();
  const submit = useSubmit();
  // The board's five columns need the room, so the nav starts folded there.
  // Whoever folds it or opens it by hand has it their way from then on.
  const { pathname, search } = useLocation();
  const onBoard = pathname === '/app/pipeline';
  const [folded, setFolded] = useState<boolean>();
  const mine = crm.tasks.filter(
    t => t.owner === 'me' && !t.done && t.due <= TODAY
  );
  const quiet = crm.contacts
    .filter(c => quietFor(c))
    .sort((a, b) => quietFor(b) - quietFor(a));

  const nav: NavGroup[] = [
    {
      label: 'Work',
      items: [
        { to: '/app', label: 'Home', icon: 'house', end: true },
        {
          to: '/app/pipeline',
          label: 'Pipeline',
          icon: 'table-columns',
          count: crm.deals.filter(isOpen).length,
        },
        {
          to: '/app/tasks',
          label: 'Tasks',
          icon: 'square-check',
          count: mine.length,
        },
      ],
    },
    {
      label: 'Relationships',
      items: [
        {
          to: '/app/contacts',
          label: 'Contacts',
          icon: 'address-book',
          count: crm.contacts.length,
        },
        {
          to: '/app/companies',
          label: 'Companies',
          icon: 'building',
          count: crm.companies.length,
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
      collapsed={folded ?? onBoard}
      onCollapsedChange={setFolded}
      navFooter={<DemoNote />}
      search={
        <SearchButton
          placeholder="Search people, companies, deals"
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
              id: '/app/pipeline?add=1',
              label: 'Add a deal',
              group: 'Actions',
              icon: <Icon name="plus" />,
            },
            ...crm.contacts.map(c => ({
              id: `/app/contacts/${c.id}`,
              label: c.name,
              group: 'People',
              icon: <Icon name="user" />,
              hint: crm.companyName(c.company),
            })),
            ...crm.companies.map(c => ({
              id: `/app/contacts?company=${c.id}`,
              label: c.name,
              group: 'Companies',
              icon: <Icon name="building" />,
            })),
            ...crm.deals.map(d => ({
              id: `/app/pipeline/${d.id}`,
              label: d.name,
              group: 'Deals',
              icon: <Icon name="handshake" />,
              hint: crm.companyName(d.company),
            })),
          ]}
          // An action on the page already open shows its form over it, where
          // it is and with its filters.
          onSelect={to => {
            if (to !== `${pathname}?add=1`) return void navigate(to);
            const query = new URLSearchParams(search);
            query.set('add', '1');
            void navigate(
              { search: query.toString() },
              { preventScrollReset: true }
            );
          }}
        />
      }
      actions={
        <>
          <Notifications
            notices={[
              ...mine.map(task => ({
                id: task.id,
                icon: KIND[task.kind].icon,
                color:
                  task.due < TODAY
                    ? ('danger' as const)
                    : KIND[task.kind].color,
                text: task.title,
                when:
                  task.due < TODAY
                    ? `Overdue since ${dueDay(task.due)}`
                    : (task.time ?? 'Today'),
                unread: task.due < TODAY,
              })),
              ...quiet.map(c => ({
                id: c.id,
                icon: 'hourglass-half',
                color: 'warning' as const,
                text: `${c.name} has been quiet for ${quietFor(c)} days`,
                when: crm.companyName(c.company),
              })),
            ].slice(0, 5)}
            footer={<Link to="/app/tasks">See every task</Link>}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu name={crm.me} detail="Partner">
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
