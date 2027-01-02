import AppShell from '../../templates/_blocks/app-shell/preview/App';
import DashboardShell from '../../templates/_blocks/dashboard-shell/preview/App';
import DashboardPanels from '../../templates/_blocks/dashboard-panels/preview/App';
import KpiTile from '../../templates/_blocks/kpi-tile/preview/App';
import ChartPanel from '../../templates/_blocks/chart-panel/preview/App';
import SectionBox from '../../templates/_blocks/section-box/preview/App';
import DataTablePanel from '../../templates/_blocks/data-table-panel/preview/App';
import PeriodBar from '../../templates/_blocks/period-bar/preview/App';
import ActivityFeed from '../../templates/_blocks/activity-feed/preview/App';
import Leaderboard from '../../templates/_blocks/leaderboard/preview/App';
import Board from '../../templates/_blocks/board/preview/App';
import WidgetBoard from '../../templates/_blocks/widget-board/preview/App';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  DashFrame,
  type FrameRow,
} from '../../templates/_blocks/dashboard-frame/src';
import {
  DashBar,
  DashLine,
  DashPanel,
  DashRow,
  DashRows,
  Dashboard,
} from '../../templates/_blocks/dashboard-shell/src';
import {
  ConfigProvider,
  Paragraph,
  Progress,
  Stat,
  Stats,
  Table,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { say, screen } from './_screens';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Presses the board's buttons by their words or their names. The first tile looks as it does while it is held, with its outline and its corner. */
const press =
  (...words: string[]) =>
  async (h: Element) => {
    for (let i = 0; i < 40 && h.querySelector('.widget-loading'); i++)
      await wait(50);
    for (const w of words) {
      [...h.querySelectorAll('button')]
        .find(
          b => b.textContent!.trim() === w || b.getAttribute('aria-label') === w
        )
        ?.click();
      await wait(300);
    }
    if (words.length === 1)
      h.querySelector('.widget-tile')!.classList.add('is-sized');
    if (!words.length) {
      const c = document.createElement('li'),
        two = [...h.querySelectorAll<HTMLElement>('.widget-tile')].slice(-2);
      c.style.cssText =
        'display:flex;flex-direction:column;gap:1rem;grid-row:span 2;min-width:0';
      c.dataset.kitName = 'column';
      two[0].before(c);
      c.append(...two);
      for (const t of two) t.style.flex = '1';
    } // beside the tall tile
  };
/** The tile under a widget that fills it has the color of the widget, because it grows by the lines of a theme and the widget does not. */
const FULL = '.widget-box:has(>.widget-full){background:var(--bulma-link)}';
/** A tile's box cuts off what is around it, so its outline is a layer of its own between the box and the tools. */
const OUTLINES =
  FULL +
  '.widget-tiles .widget-tile .widget-box .widget-title{display:block}.widget-box{outline:none!important}.widget-tile{isolation:isolate}.widget-tools,.widget-grip{z-index:2}.is-arranging .widget-tile::after{content:"";position:absolute;z-index:1;inset:0;border-radius:var(--bulma-radius-large);outline:2px solid var(--bulma-border)}.is-arranging .widget-tile.is-sized::after{outline:3px solid var(--bulma-text-strong)}';
/** In Figma the body of a card lies over its head, so the card has the color and the body shows the shadow of the head. */
const CARD =
  '.screen{height:900px;overflow:hidden}.modal-card{background:var(--bulma-scheme-main);border-radius:var(--bulma-radius-large)}.modal-card-body{background:none}';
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
const MOUNTS = [
  ['/', 458, 502, 'danger'],
  ['/var', 61, 200, 'primary'],
  ['/home', 34, 100, 'primary'],
  ['/backup', 1310, 2000, 'primary'],
] as const;
const PANELS: Record<string, React.ReactNode> = {
  uptime: (
    <>
      <Stats minCol={8} gap={4}>
        <Stat label="Up for" value="41 days" />
        <Stat label="Last 30 days" value="99.98%" />
      </Stats>
      <Paragraph textSize="7" textColor="grey" mt="3">
        Restarted on November 4 for a kernel update.
      </Paragraph>
    </>
  ),
  load: (
    <>
      <Stats minCol={6} gap={4}>
        <Stat label="1 minute" value="3.42" />
        <Stat label="5 minutes" value="2.87" />
        <Stat label="15 minutes" value="2.61" />
      </Stats>
      <Paragraph textSize="7" textColor="grey" mt="3">
        On 8 cores, so the host has room.
      </Paragraph>
    </>
  ),
  space: (
    <Table isFullwidth mb="0" aria-label="Space by mount">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Mount</Table.Th>
          <Table.Th>Used</Table.Th>
          <Table.Th>Full</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {MOUNTS.map(([at, used, size, color]) => (
          <Table.Tr key={at}>
            <Table.Td>{at}</Table.Td>
            <Table.Td>
              {used.toLocaleString('en-US')} of {size.toLocaleString('en-US')}{' '}
              GB
            </Table.Td>
            <Table.Td isVcentered>
              <Progress
                value={Math.round((used / size) * 100)}
                max={100}
                color={color}
                size="small"
                mb="0"
                aria-label={`${at} is ${Math.round((used / size) * 100)}% full`}
              />
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  ),
};
/** The dashboard frame with panels as a monitoring page has them. */
const Host = () => (
  <Dashboard id="frame-preview">
    <DashFrame
      name="Signalmere"
      icon="wave-square"
      rows={ROWS}
      alerts={[
        {
          id: 'space',
          text: 'The root disk on web-01 is almost full',
          state: 'firing',
          since: '14 min',
        },
      ]}
      searchPlaceholder="Search panels and hosts"
    >
      <DashBar
        title="Host web-01"
        description="Web server in Frankfurt, 8 cores and 16 GB."
        variables={[
          {
            id: 'host',
            label: 'Host',
            value: 'web-01',
            onChange: () => {},
            options: [{ value: 'web-01' }, { value: 'web-02' }],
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
              {row.panels.map(p => (
                <DashPanel key={p.id} id={p.id} title={p.title}>
                  {PANELS[p.id]}
                </DashPanel>
              ))}
            </DashLine>
          </DashRow>
        ))}
      </DashRows>
    </DashFrame>
  </Dashboard>
);
const DashboardFrame = () => (
  <RouterProvider
    router={createMemoryRouter([{ path: '*', Component: Host }])}
  />
);
const RAIN = {
  'What fell overnight. It can fail on purpose.': 'What fell overnight.',
};
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsDashboard',
  group: 'Patterns',
  page: 'Dashboards and apps',
  sets: [],
  screens: [
    screen('App shell', () => <AppShell />, {
      act: say({ 'A page in the frame': 'Good morning, Casey' }, h => {
        h.querySelector('code')!.closest('p')!.textContent =
          '38 orders are open, and 6 of them leave today. The first pickup is at 11:30 AM.';
      }),
    }),
    screen('Dashboard frame', () => <DashboardFrame />),
    screen('Dashboard shell', () => <DashboardShell />, {
      act: say(
        {
          'A small dashboard of invented figures, to show the shell.':
            'The busiest web server, over the last 6 hours.',
          ' times since the page loaded.': ' seconds ago.',
          'Legend: one series': 'Last 6 hours',
        },
        h => {
          h.querySelector('[data-ticks]')!.textContent = '4';
        }
      ),
    }),
    screen('Dashboard panels', () => <DashboardPanels />, {
      act: say({
        Panels: 'Server metrics: web-03',
        'Every kind of panel content, on invented figures.':
          'Load, disks, traffic and what the alerts say.',
      }),
    }),
    screen('KPI tile', () => <KpiTile />),
    screen('Chart panel', () => <ChartPanel />),
    screen('Section box', () => <SectionBox />, {
      act: say({
        'About this box': 'Next payout',
        'A heading with an icon, a title and a note, and content under it.':
          '$136.50 goes to your bank account on Friday, December 18.',
        'A tinted box': 'Two orders need a reply',
        'Box props pass through.': 'Both customers wrote this morning.',
        'The last five, newest first': 'The last three, newest first',
      }),
    }),
    screen('Data table panel', () => <DataTablePanel />),
    screen('Period bar', () => <PeriodBar />, {
      act: say({
        'Every figure below follows the period and filters here.':
          'Closed deals in every region, next to last quarter.',
      }),
    }),
    screen('Activity feed', () => <ActivityFeed />),
    screen('Leaderboard', () => <Leaderboard />, {
      act: say({
        'In a narrow column': 'Top three',
        'Loading, stacked': 'Loading the top three',
      }),
    }),
    screen('Board', () => <Board />),
    screen('Widget board', () => <WidgetBoard />, { css: FULL, act: press() }),
    screen('Widget board, arranging', () => <WidgetBoard />, {
      css: OUTLINES,
      act: say(RAIN, press('Arrange')),
    }),
    screen(
      'Widget board, settings',
      () => (
        <div
          data-kit-name="page"
          style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
        >
          <ConfigProvider portalContainer=".screen">
            <WidgetBoard />
          </ConfigProvider>
        </div>
      ),
      {
        height: 900,
        css: OUTLINES + CARD,
        act: say(RAIN, press('Arrange', 'Settings of Squash bed')),
      }
    ),
  ],
});
