import {
  createBrowserRouter,
  Outlet,
  redirect,
  type RouteObject,
} from 'react-router';
import { ConfigProvider, Theme } from '@allxsmith/bestax-bulma';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { prismHighlighter } from './blocks/code-highlight';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { ChatLayout } from './ChatLayout.tsx';
import { seedChats } from './chat/seed.ts';
import { AccountPage } from './pages/Account.tsx';
import { ChatPage } from './pages/Chat.tsx';
import { NewChat } from './pages/NewChat.tsx';
import { Settings } from './pages/Settings.tsx';
import { SettingsProvider } from './settings.tsx';

// Every page sits in the color mode the header's switch sets, held by the
// color-scheme block, with one highlighter for every CodeBlock in it.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <ConfigProvider codeHighlighter={prismHighlighter}>
        <SettingsProvider>
          <PageTitle />
          <Outlet />
        </SettingsProvider>
      </ConfigProvider>
      {/* Here and not in a layout, since it forgets where each page was
          scrolled to when it leaves the page. */}
      <ScrollMemory />
    </Theme>
  );
}

// The demo's chats each have a route of their own, so the page viewer can
// list them; a chat started in the visit opens at chats/:id.
const SEEDED = seedChats().map(chat => ({ id: chat.id, title: chat.title }));

// Slatewing is its routes: the auth kit's account pages, and the signed-in
// app under /app. main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        // The home page is the app itself, which sends a visitor who isn't
        // signed in to sign in first.
        { index: true, loader: () => redirect('/app') },
        ...authRoutes,
        {
          path: 'app',
          middleware: [requireSignedIn],
          Component: ChatLayout,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, Component: NewChat, ...page('New chat', 'App') },
            ...SEEDED.map(chat => ({
              path: `chats/${chat.id}`,
              Component: ChatPage,
              ...page(chat.title, 'App'),
            })),
            { path: 'chats/:id', Component: ChatPage },
            {
              path: 'settings',
              Component: Settings,
              ...page('Settings', 'App'),
            },
            // The account's own pages: security, passkeys and two-step
            // sign-in, from the auth kit, inside the app's frame.
            { Component: AccountPage, children: accountRoutes },
          ],
        },
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ];
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
}
