import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Checkout } from './pages/Checkout';
import { Conduct } from './pages/Conduct';
import { Confirmed } from './pages/Confirmed';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Schedule } from './pages/Schedule';
import { Session } from './pages/Session';
import { Speak } from './pages/Speak';
import { SpeakerPage } from './pages/SpeakerPage';
import { Speakers } from './pages/Speakers';
import { Tickets } from './pages/Tickets';
import { Venue } from './pages/Venue';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'schedule', Component: Schedule, ...page('Schedule', 'Public') },
      {
        path: 'schedule/:talk',
        Component: Session,
        ...page('A session', 'Public'),
      },
      { path: 'speakers', Component: Speakers, ...page('Speakers', 'Public') },
      {
        path: 'speakers/:speaker',
        Component: SpeakerPage,
        ...page('A speaker', 'Public'),
      },
      { path: 'tickets', Component: Tickets, ...page('Tickets', 'Public') },
      {
        path: 'tickets/checkout',
        Component: Checkout,
        ...page('Checkout', 'Public'),
      },
      {
        path: 'tickets/confirmed',
        Component: Confirmed,
        ...page('You’re coming', 'Public'),
      },
      {
        path: 'venue',
        Component: Venue,
        ...page('Venue and travel', 'Public'),
      },
      {
        path: 'speak',
        Component: Speak,
        ...page('Call for proposals', 'Public'),
      },
      {
        path: 'conduct',
        Component: Conduct,
        ...page('Code of conduct', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
