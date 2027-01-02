import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { AgentSetup, NewAgent } from './pages/AgentSetup';
import { Agents } from './pages/Agents';
import { Home } from './pages/Home';
import { HouseRulesPage } from './pages/HouseRules';
import { Log } from './pages/Log';
import { LookingBack } from './pages/LookingBack';
import { NotFound } from './pages/NotFound';
import { RunPage } from './pages/Run';
import { Waiting } from './pages/Waiting';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('The line', 'App') },
      { path: 'waiting', Component: Waiting },
      {
        path: 'waiting/:id',
        Component: Waiting,
        ...page('A question', 'App'),
      },
      { path: 'runs/:id', Component: RunPage, ...page('A run', 'App') },
      { path: 'agents', Component: Agents, ...page('Agents', 'App') },
      {
        path: 'agents/new',
        Component: NewAgent,
        ...page('A new agent', 'App'),
      },
      {
        path: 'agents/:id',
        Component: AgentSetup,
        ...page('Setting one up', 'App'),
      },
      {
        path: 'looking-back',
        Component: LookingBack,
        ...page('Looking back', 'App'),
      },
      { path: 'log', Component: Log, ...page('Log', 'App') },
      {
        path: 'house-rules',
        Component: HouseRulesPage,
        ...page('House rules', 'App'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
