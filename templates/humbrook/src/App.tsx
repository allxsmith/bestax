import {
  createBrowserRouter,
  Outlet,
  redirect,
  type LoaderFunctionArgs,
  type RouteObject,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AppLayout } from './AppLayout.tsx';
import { PageFrame } from './composites/PageFrame.tsx';
import { directId } from './data/direct.ts';
import { isChannel } from './data/script.ts';
import { HOME } from './data/pages.ts';
import { Agenda } from './pages/Agenda.tsx';
import { AskDays } from './pages/AskDays.tsx';
import { ChannelPage, DirectPage } from './pages/Conversation.tsx';
import { Files } from './pages/Files.tsx';
import { NeedsYou } from './pages/NeedsYou.tsx';
import { NewMessage } from './pages/NewMessage.tsx';
import { Noticeboard } from './pages/Noticeboard.tsx';
import { People } from './pages/People.tsx';
import { PlanCall } from './pages/PlanCall.tsx';
import { CallRoute } from './pages/PlannedCall.tsx';
import { Search } from './pages/Search.tsx';
import { Talk } from './pages/Talk.tsx';
import { You } from './pages/You.tsx';

// Every page sits in the color mode the You page sets, held by the
// color-scheme block.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <PageTitle />
      <ScrollMemory />
      <Outlet />
    </Theme>
  );
}

/** Answers an address no channel or person has with the not found page. */
const known =
  (name: 'channel' | 'person') =>
  ({ params }: LoaderFunctionArgs) => {
    const id = params[name] ?? '';
    if (!isChannel(name === 'person' ? directId(id) : id))
      throw new Response(null, { status: 404 });
    return null;
  };

// Humbrook is its routes: the auth kit's sign-in pages, and the signed-in app
// under /app, whose layout runs the team's day for every page in it. main.tsx
// hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        { index: true, loader: () => redirect(HOME) },
        ...authRoutes,
        {
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, Component: Talk, ...page('Talk', 'App') },
            {
              path: 'needs-you',
              Component: NeedsYou,
              ...page('Needs you', 'App'),
            },
            { path: 'agenda', Component: Agenda, ...page('Agenda', 'App') },
            {
              path: 'agenda/plan',
              Component: PlanCall,
              ...page('Plan a call', 'App'),
            },
            {
              path: 'agenda/ask/:poll?',
              Component: AskDays,
              ...page('Ask which day suits', 'App'),
            },
            {
              path: 'noticeboard',
              Component: Noticeboard,
              ...page('Noticeboard', 'App'),
            },
            { path: 'search', Component: Search, ...page('Search', 'App') },
            { path: 'files', Component: Files, ...page('Files', 'App') },
            { path: 'people', Component: People, ...page('People', 'App') },
            {
              path: 'c/:channel/:thread?',
              loader: known('channel'),
              Component: ChannelPage,
              ...page('Channel', 'App'),
            },
            {
              path: 'd/:person/:thread?',
              loader: known('person'),
              Component: DirectPage,
              ...page('Direct message', 'App'),
            },
            {
              path: 'call/:call',
              Component: CallRoute,
              ...page('Call', 'App'),
            },
            {
              path: 'new',
              Component: NewMessage,
              ...page('New message', 'App'),
            },
            {
              Component: PageFrame,
              children: [
                { path: 'you', Component: You, ...page('You', 'App') },
                // The signed-in account's security center and two-factor
                // setup, at /app/account/..., open to every role.
                ...accountRoutes,
              ],
            },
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
