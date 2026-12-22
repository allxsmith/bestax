import {
  createBrowserRouter,
  Outlet,
  ScrollRestoration,
  type Location,
} from 'react-router';
import { ConfigProvider, Theme } from '@allxsmith/bestax-bulma';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireRole,
  requireSignedIn,
  useSession,
  type Role,
} from './blocks/auth-kit';
import { prismHighlighter } from './blocks/code-highlight';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ChatLayout } from './ChatLayout.tsx';
import { SiteLayout } from './SiteLayout.tsx';
import { PROJECTS, seedChats } from './chat/seed.ts';
import { ChatStoreProvider } from './chat/store.tsx';
import { OwnPlan } from './composites/SetupFrame.tsx';
import { AccountPages } from './composites/app/Page.tsx';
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
import { SettingsTeam, teamLoader } from './pages/app/SettingsTeam.tsx';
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
import { DEFAULTS, SettingsProvider, useSettings } from './settings.tsx';
import { VisitProvider } from './visit.tsx';

/** What a page's scroll place is kept under, for Back and Forward. */
function placeOf({ key, pathname, search, hash }: Location) {
  // Picking another way to confirm a sign-in changes the address, and the
  // page stays where it is.
  if (pathname === '/sign-in/two-factor') return pathname;
  // The router gives the page a tab opened at, and one a plain `#` link made,
  // the same key, so those go by their address.
  return key === 'default' ? pathname + search + hash : key;
}

// Every page sits in the color mode the header's switch sets, held by the
// color-scheme block, in the accent Settings holds, with one highlighter for
// every CodeBlock in it and the demo's chats, which the shared page reads too.
function Themed() {
  const { mode } = useColorMode();
  const { settings } = useSettings();
  const who = useSession()?.user.id ?? 'signed-out';
  // The accent Settings holds becomes the primary color's hue, saturation
  // and lightness. The default leaves bestax's own primary alone.
  const accent =
    settings.accent.toLowerCase() === DEFAULTS.accent
      ? null
      : hsl(settings.accent);
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH={accent ? `${accent.h}deg` : undefined}
      primaryS={accent ? `${accent.s}%` : undefined}
      primaryL={accent ? `${accent.l}%` : undefined}
      bulmaVars={
        accent ? { '--bulma-primary-invert-l': accent.invertL } : undefined
      }
    >
      <ConfigProvider codeHighlighter={prismHighlighter}>
        {/* Keyed by who is signed in, so one person's chats are never the
            next person's. */}
        <ChatStoreProvider key={who}>
          <VisitProvider>
            <PageTitle />
            <Outlet />
          </VisitProvider>
        </ChatStoreProvider>
      </ConfigProvider>
      {/* Here and not in a layout, since it forgets where each page was
          scrolled to when it leaves the page. */}
      <ScrollRestoration getKey={placeOf} />
    </Theme>
  );
}

function Root() {
  return (
    <SettingsProvider>
      <Themed />
    </SettingsProvider>
  );
}

/** A `#rrggbb` color as hue, saturation and lightness, or null for anything else. */
function hsl(hex: string) {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return null;
  const [r, g, b] = match.slice(1).map(part => parseInt(part, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h =
    d === 0
      ? 0
      : max === r
        ? ((g - b) / d) % 6
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
  const hue = Math.round((h * 60 + 360) % 360);
  const sat = Math.round(s * 100);
  // Kept out of the palest and the darkest, where no label reads.
  const light = Math.min(55, Math.max(25, Math.round(l * 100)));
  return {
    h: hue,
    s: sat,
    l: light,
    // A pale color, a yellow say, takes a dark label and any other a white
    // one: whichever stands further from it.
    invertL: luminance(hue, sat / 100, light / 100) > 0.179 ? '10%' : '100%',
  };
}

/** How bright a color looks, from 0 to 1, as contrast is worked out from. */
function luminance(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
}

// The demo's chats each have a route of their own, so the page viewer can
// list them; a chat started in the visit opens at chats/:id.
const SEEDED = seedChats().map(chat => ({ id: chat.id, title: chat.title }));

/** An app page only some roles may open, which the page viewer marks. */
const rolePage = (title: string, role: Role[]) => {
  const { handle } = page(title, 'App');
  return { handle: { ...handle, access: { role } } };
};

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
        {
          path: 's/:id',
          Component: Shared,
          ...page('A shared chat', 'Public'),
        },
        ...authRoutes,
        {
          // Choosing a plan and paying for it, once signed in.
          middleware: [requireSignedIn],
          Component: OwnPlan,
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
              middleware: [requireRole('owner')],
              Component: SettingsBilling,
              ...rolePage('Settings: billing', ['owner']),
            },
            {
              path: 'settings/team',
              middleware: [requireRole('owner', 'admin')],
              loader: teamLoader,
              Component: SettingsTeam,
              ...rolePage('Settings: team', ['owner', 'admin']),
            },
            {
              path: 'loading',
              Component: Loading,
              ...page('Loading your chats', 'App'),
            },
            // The account's own pages: security, passkeys and two-step
            // sign-in, from the auth kit, inside the app's frame.
            { Component: AccountPages, children: accountRoutes },
          ],
        },
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ]);
}
