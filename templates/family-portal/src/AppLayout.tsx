import { useState } from 'react';
import { Link, Outlet, useNavigate, useSubmit } from 'react-router';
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
} from '@allxsmith/bestax-bulma';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
} from './blocks/app-shell';
import { SchemeToggle } from './blocks/color-scheme';
import { portalApi } from './api';
import { EVENTS, KIDS, SCHOOL, TODAY } from './data/seed';
import { shortDay } from './dates';
import { usePortal } from './composites/usePortal';
import { useSend } from './composites/useSend';

function Brand() {
  return (
    <Flex alignItems="center" gap="1">
      <img
        src={`${import.meta.env.BASE_URL}favicon.svg`}
        alt=""
        width={32}
        height={32}
      />
      <Strong className="brand-name">Thimbleberry</Strong>
    </Flex>
  );
}

// The office's numbers, and the note that the data is made up, with the
// button that puts it back as it started.
function NavFoot() {
  const [send, toast] = useSend();
  const [busy, setBusy] = useState(false);
  return (
    <Box hasShadow={false} bgColor="scheme-main-bis" p="3" mt="5" mb="0">
      <Flex alignItems="center" gap="1" mb="2">
        <Icon name="school" />
        <Strong>Main office</Strong>
      </Flex>
      <Paragraph textSize="7">Office {SCHOOL.office}</Paragraph>
      <Paragraph textSize="7" mb="3">
        Attendance {SCHOOL.attendance}
      </Paragraph>
      <Paragraph textSize="7" mb="2">
        A demo: the school, the family and their data are made up, and kept in
        your browser.
      </Paragraph>
      <Button
        size="small"
        isLoading={busy}
        onClick={async () => {
          setBusy(true);
          await send(portalApi.reset, 'The data is back as it started.');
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
  const { work, threads, slip, parent } = usePortal();
  const navigate = useNavigate();
  const submit = useSubmit();
  const unread = threads.filter(t => t.unread);
  const due = work.filter(w => w.state === 'To do' || w.state === 'Doing');

  const nav: NavGroup[] = [
    {
      label: 'Ollie and Mila',
      items: [
        { to: '/app', label: 'Today', icon: 'sun', end: true },
        { to: '/app/timetable', label: 'Timetable', icon: 'calendar-week' },
        {
          to: '/app/homework',
          label: 'Homework',
          icon: 'book-open',
          count: due.length,
        },
        { to: '/app/progress', label: 'Progress', icon: 'chart-line' },
      ],
    },
    {
      label: 'School',
      items: [
        {
          to: '/app/messages',
          label: 'Messages',
          icon: 'comments',
          count: unread.length || undefined,
        },
        { to: '/app/calendar', label: 'Calendar', icon: 'calendar-days' },
        {
          to: '/app/forms',
          label: 'Forms',
          icon: 'file-signature',
          count: slip ? undefined : 1,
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
      navFooter={<NavFoot />}
      search={
        <SearchButton
          placeholder="Search homework, messages, events"
          actions={[
            ...nav.flatMap(group =>
              group.items.map(item => ({
                id: item.to,
                label: item.label,
                group: 'Pages',
                icon: <Icon name={item.icon} />,
              }))
            ),
            ...work.map(w => ({
              id: `/app/homework/${w.id}`,
              label: w.title,
              group: 'Homework',
              icon: <Icon name="book-open" />,
              hint: KIDS[w.kid].name,
            })),
            ...threads.map(t => ({
              id: `/app/messages/${t.id}`,
              label: t.subject,
              group: 'Messages',
              icon: <Icon name="comment" />,
              hint: t.with,
            })),
            ...EVENTS.filter(e => e.kind !== 'early' && e.date >= TODAY).map(
              e => ({
                id: `/app/calendar?month=${e.date.slice(0, 7)}&event=${e.id}`,
                label: e.title,
                group: 'Events',
                icon: <Icon name="calendar-day" />,
                hint: shortDay(e.date),
              })
            ),
          ]}
          onSelect={to => navigate(to)}
        />
      }
      actions={
        <>
          <Notifications
            notices={[
              ...(slip
                ? []
                : [
                    {
                      id: 'slip',
                      icon: 'file-signature',
                      color: 'warning' as const,
                      text: 'Ollie’s trip slip needs your signature',
                      when: 'By Friday',
                      unread: true,
                    },
                  ]),
              ...threads.slice(0, 4).map(t => ({
                id: t.id,
                icon: 'comment',
                color: t.tone,
                text: `${t.with}: ${t.subject}`,
                when: shortDay(t.messages.at(-1)!.day),
                unread: Boolean(t.unread),
              })),
            ]}
            footer={<Link to="/app/messages">See every message</Link>}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu name={parent} detail="Ollie and Mila">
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
