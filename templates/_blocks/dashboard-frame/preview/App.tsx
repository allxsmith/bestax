import {
  RouterProvider,
  createBrowserRouter,
  type RouteObject,
} from 'react-router';
import { Paragraph, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import {
  DashFrame,
  useVariables,
  type FrameRow,
} from './blocks/dashboard-frame';
import {
  DashBar,
  DashLine,
  DashPanel,
  DashRow,
  DashRows,
  Dashboard,
} from './blocks/dashboard-shell';

// The block on its own: a dashboard of three rows, whose panels hold a line
// of text, with one alert firing and a host to switch.
const HOSTS = ['web-01', 'web-02'];

const ROWS: FrameRow[] = [
  {
    id: 'overview',
    title: 'Overview',
    icon: 'gauge-high',
    panels: [
      { id: 'uptime', title: 'Uptime' },
      { id: 'load', title: 'Load' },
    ],
  },
  {
    id: 'disk',
    title: 'Disk',
    icon: 'hard-drive',
    panels: [{ id: 'space', title: 'Space by mount' }],
    firing: 1,
  },
  {
    id: 'network',
    title: 'Network',
    icon: 'network-wired',
    panels: [{ id: 'traffic', title: 'Traffic' }],
  },
];

function Preview() {
  const { mode } = useColorMode();
  const { values, set } = useVariables({ host: HOSTS[0] });
  const host = HOSTS.includes(values.host) ? values.host : HOSTS[0];
  return (
    <Theme isRoot colorMode={mode}>
      <Dashboard id="frame-preview">
        <DashFrame
          name="Signalmere"
          icon="wave-square"
          rows={ROWS}
          alerts={[
            {
              id: 'space',
              text: `The root disk on ${host} is almost full`,
              state: 'firing',
              since: '14 min',
            },
          ]}
          actions={HOSTS.map(option => ({
            id: option,
            label: option,
            group: 'Hosts',
            icon: 'server',
            onSelect: () => set({ host: option }),
          }))}
          searchPlaceholder="Search panels and hosts"
          dataNote="Every figure here is made up."
        >
          <DashBar
            title={`Host ${host}`}
            description="A dashboard's frame, with its rows in the column."
            variables={[
              {
                id: 'host',
                label: 'Host',
                value: host,
                onChange: next => set({ host: next }),
                options: HOSTS.map(value => ({ value })),
              },
            ]}
          />
          <DashRows>
            {ROWS.map(row => (
              <DashRow
                key={row.id}
                id={row.id}
                title={row.title}
                count={row.panels.length}
                firing={row.firing}
                defaultOpen={row.id !== 'network'}
              >
                <DashLine id={`${row.id}-line`}>
                  {row.panels.map(panel => (
                    <DashPanel key={panel.id} id={panel.id} title={panel.title}>
                      {/* Tall, so each row scrolls to the top. */}
                      <Paragraph style={{ minHeight: '24rem' }}>
                        What the panel draws goes here.
                      </Paragraph>
                    </DashPanel>
                  ))}
                </DashLine>
              </DashRow>
            ))}
          </DashRows>
        </DashFrame>
      </Dashboard>
    </Theme>
  );
}

const routes: RouteObject[] = [{ path: '*', Component: Preview }];
const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});

export default function App() {
  return <RouterProvider router={router} />;
}
