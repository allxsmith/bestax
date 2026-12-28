import { useMemo } from 'react';
import './index.css';
import { createBrowserRouter, useParams, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  AppFrame,
  Box,
  ConfigProvider,
  Button,
  Flex,
  Icon,
  Navbar,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ChatSidebar,
  type SidebarConversation,
  type SidebarProject,
} from './blocks/chat-sidebar';

// The block on its own, in an AppFrame's column: an invented studio's chats
// about its code, counted back from a fixed Wednesday morning.
const NOW = new Date(2026, 11, 16, 10, 50).getTime();
// At ?dst, the morning after Europe's clocks went back (Sunday 25 October
// 2026, a 25-hour day), with a chat from just after its midnight, which
// belongs under Yesterday.
const DST = new URLSearchParams(window.location.search).has('dst');
const DST_NOW = new Date(2026, 9, 26, 10, 50).getTime();
const DST_CHAT = new Date(2026, 9, 25, 0, 30).getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const PROJECTS: SidebarProject[] = [
  {
    id: 'orders',
    name: 'orders-service',
    icon: 'box',
    color: 'success',
    count: 4,
  },
  {
    id: 'web',
    name: 'web-dashboard',
    icon: 'chart-line',
    color: 'primary',
    count: 3,
  },
  { id: 'ui', name: 'ui-kit', icon: 'shapes', color: 'warning', count: 2 },
];

const LIST: Omit<SidebarConversation, 'to'>[] = [
  {
    id: 'refactor',
    title: 'Refactor groupOrdersByDay',
    projectId: 'orders',
    updatedAt: NOW - 6 * 60_000,
    text: 'The slow part is days.find inside the loop. A Map keyed by the day makes each order one lookup.',
  },
  {
    id: 'crash',
    title: 'Why OrdersTable crashes on load',
    projectId: 'web',
    updatedAt: NOW - 36 * 60_000,
    status: 'writing',
    text: 'OrdersTable reads data.orders on its first render, before useOrders has the data. Or fetch in a useEffect and keep a loading flag.',
  },
  {
    id: 'webhooks',
    title: 'Retry failed webhook deliveries',
    projectId: 'orders',
    updatedAt: NOW - 18 * HOUR,
    status: 'waiting',
    text: 'sendWebhook now tries up to 5 times, with backoff and jitter.',
  },
  {
    id: 'flaky',
    title: 'Date test fails only on CI',
    projectId: 'web',
    updatedAt: NOW - 20 * HOUR,
    text: 'CI runners use UTC. The fake clock starts in a useEffect, after the first render.',
  },
  {
    id: 'eslint',
    title: 'Move to ESLint flat config',
    projectId: 'ui',
    updatedAt: NOW - 2 * DAY - 3 * HOUR,
    text: 'The flat config lives in eslint.config.js.',
  },
  {
    id: 'sku',
    title: 'Regex for SKU codes',
    projectId: 'orders',
    updatedAt: NOW - 9 * DAY,
    text: 'Three letters, a dash, then five digits.',
  },
];

const CONVERSATIONS: SidebarConversation[] = (
  DST
    ? [
        {
          id: 'clock',
          title: 'Just after midnight',
          projectId: 'web',
          updatedAt: DST_CHAT,
        },
      ]
    : LIST
).map(conversation => ({
  ...conversation,
  to: `/c/${conversation.id}`,
}));

function Frame() {
  const { id } = useParams();
  const open = useMemo(
    () => CONVERSATIONS.find(conversation => conversation.id === id),
    [id]
  );
  return (
    <AppFrame>
      <AppFrame.Header>
        <Navbar aria-label="App">
          <Navbar.Brand>
            <Navbar.Item href={import.meta.env.BASE_URL}>
              <Icon
                name="feather-pointed"
                bgColor="primary"
                textColor="white"
                radius="normal"
                mr="2"
              />
              <Strong>Chat sidebar</Strong>
            </Navbar.Item>
            <AppFrame.Burger aria-label="Navigation" ml="0" />
          </Navbar.Brand>
        </Navbar>
      </AppFrame.Header>
      <AppFrame.Nav rail aria-label="Chats">
        <ChatSidebar
          conversations={CONVERSATIONS}
          activeId={open?.id ?? null}
          projects={PROJECTS}
          workspace={{ name: 'Quillwren Studio', detail: 'Team · 3 projects' }}
          workspaceMenu={
            <Paragraph textSize="7">One workspace in this preview.</Paragraph>
          }
          newChatTo="/"
          settingsTo="/settings"
          now={DST ? DST_NOW : NOW}
          footer={
            <Box
              hasShadow={false}
              bgColor="info"
              backgroundColorShade="soft"
              p="3"
              mb="0"
            >
              <Paragraph textSize="7">
                Made-up chats, in your browser.
              </Paragraph>
            </Box>
          }
        />
      </AppFrame.Nav>
      <AppFrame.Main>
        <Section>
          <Title as="h1" size="4">
            {open ? open.title : 'No chat open'}
          </Title>
          <Flex gap="2">
            <Button size="small">
              <Icon name="keyboard" />
              <span>Ctrl+K finds a chat</span>
            </Button>
          </Flex>
        </Section>
      </AppFrame.Main>
    </AppFrame>
  );
}

const routes: RouteObject[] = [
  { path: '/c/:id', Component: Frame },
  { path: '*', Component: Frame },
];

const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});

// At ?prefix, the whole page under a class prefix, as an app on a prefixed
// Bulma build has it: the classes change, and the keys must still work.
const PREFIX = new URLSearchParams(window.location.search).has('prefix');

export default function App() {
  return PREFIX ? (
    <ConfigProvider classPrefix="acme-">
      <RouterProvider router={router} />
    </ConfigProvider>
  ) : (
    <RouterProvider router={router} />
  );
}
