import { createBrowserRouter, Outlet } from 'react-router';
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
import { ChatLayout } from './ChatLayout.tsx';
import { SiteLayout } from './SiteLayout.tsx';
import { PROJECTS, seedChats } from './chat/seed.ts';
import { ChatStoreProvider } from './chat/store.tsx';
import { Shared } from './pages/Shared.tsx';
import { Checkout } from './pages/account/Checkout.tsx';
import { CheckoutDone } from './pages/account/CheckoutDone.tsx';
import { Plan } from './pages/account/Plan.tsx';
import { ChatPage } from './pages/app/Chat.tsx';
import { History } from './pages/app/History.tsx';
import { Loading } from './pages/app/Loading.tsx';
import { NewChat } from './pages/app/NewChat.tsx';
import { Project } from './pages/app/Project.tsx';
import { SettingsBilling } from './pages/app/SettingsBilling.tsx';
import { SettingsGeneral } from './pages/app/SettingsGeneral.tsx';
import { SettingsMemory } from './pages/app/SettingsMemory.tsx';
import { SettingsTeam } from './pages/app/SettingsTeam.tsx';
import { SettingsUsage } from './pages/app/SettingsUsage.tsx';
import { Changelog } from './pages/site/Changelog.tsx';
import { Developers } from './pages/site/Developers.tsx';
import { Features } from './pages/site/Features.tsx';
import { Apps } from './pages/site/Apps.tsx';
import { Help } from './pages/site/Help.tsx';
import { Home } from './pages/site/Home.tsx';
import { Legal } from './pages/site/Legal.tsx';
import { Pricing } from './pages/site/Pricing.tsx';
import { Security } from './pages/site/Security.tsx';
import { SettingsProvider } from './settings.tsx';

// Every page sits in the color mode the header's switch sets, held by the
// color-scheme block, with one highlighter for every CodeBlock in it, the
// settings, and the demo's chats, which the shared page reads too.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <ConfigProvider codeHighlighter={prismHighlighter}>
        <SettingsProvider>
          <ChatStoreProvider>
            <PageTitle />
            <Outlet />
          </ChatStoreProvider>
        </SettingsProvider>
      </ConfigProvider>
    </Theme>
  );
}

// The demo's chats each have a route of their own, so the page viewer can
// list them; a chat started in the visit opens at chats/:id.
const SEEDED = seedChats().map(chat => ({ id: chat.id, title: chat.title }));

// Skimstone is its routes: the public site, the auth kit's account pages,
// choosing and paying for a plan, a shared chat's page, and the signed-in
// app under /app. main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  return createBrowserRouter([
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            {
              path: 'features',
              Component: Features,
              ...page('Features', 'Public'),
            },
            {
              path: 'pricing',
              Component: Pricing,
              ...page('Pricing', 'Public'),
            },
            { path: 'apps', Component: Apps, ...page('Apps', 'Public') },
            {
              path: 'developers',
              Component: Developers,
              ...page('API', 'Public'),
            },
            { path: 'help', Component: Help, ...page('Help', 'Public') },
            {
              path: 'changelog',
              Component: Changelog,
              ...page('Changelog', 'Public'),
            },
            {
              path: 'security',
              Component: Security,
              ...page('Security', 'Public'),
            },
            { path: 'legal', Component: Legal, ...page('Legal', 'Public') },
          ],
        },
        // A shared chat's link: a read-only copy, with no account needed.
        { path: 's/:id', Component: Shared, ...page('A shared chat', 'Public') },
        ...authRoutes,
        {
          // Choosing a plan and paying for it, once signed in.
          middleware: [requireSignedIn],
          handle: { access: 'signed-in' },
          children: [
            {
              path: 'plan',
              Component: Plan,
              ...page('Choose a plan', 'Account'),
            },
            {
              path: 'checkout',
              Component: Checkout,
              ...page('Checkout', 'Account'),
            },
            {
              path: 'checkout/done',
              Component: CheckoutDone,
              ...page('Checkout, done', 'Account'),
            },
          ],
        },
        {
          path: 'app',
          middleware: [requireSignedIn],
          Component: ChatLayout,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, Component: NewChat, ...page('New chat', 'App') },
            { path: 'chats', Component: History, ...page('All chats', 'App') },
            ...SEEDED.map(chat => ({
              path: `chats/${chat.id}`,
              Component: ChatPage,
              ...page(chat.title, 'App'),
            })),
            { path: 'chats/:id', Component: ChatPage },
            ...PROJECTS.map(project => ({
              path: `projects/${project.id}`,
              Component: Project,
              ...page(`Project: ${project.name}`, 'App'),
            })),
            {
              path: 'settings',
              Component: SettingsGeneral,
              ...page('Settings', 'App'),
            },
            {
              path: 'settings/memory',
              Component: SettingsMemory,
              ...page('Settings: memory', 'App'),
            },
            {
              path: 'settings/usage',
              Component: SettingsUsage,
              ...page('Settings: usage', 'App'),
            },
            {
              path: 'settings/billing',
              Component: SettingsBilling,
              ...page('Settings: billing', 'App'),
            },
            {
              path: 'settings/team',
              Component: SettingsTeam,
              ...page('Settings: team', 'App'),
            },
            {
              path: 'loading',
              Component: Loading,
              ...page('Loading your chats', 'App'),
            },
            // The account's own pages: security, passkeys and two-step
            // sign-in, from the auth kit, inside the app's frame.
            ...accountRoutes,
          ],
        },
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ]);
}
