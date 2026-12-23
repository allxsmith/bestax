import { useState } from 'react';
import {
  Container,
  Paragraph,
  Section,
  Span,
  Stat,
  Tag,
} from '@allxsmith/bestax-bulma';
import { useLive } from './blocks/live-data';
import {
  DashBar,
  DashLine,
  DashPanel,
  DashRow,
  DashRows,
  Dashboard,
  formatClock,
  signal,
  useDashboard,
  useMoments,
  usePanel,
  type PanelData,
} from './blocks/dashboard-shell';

// The block on its own: a small dashboard of made-up figures, with every
// control the bar has, two rows, and panels whose content is a plain figure,
// so what shows is the shell.
const HOSTS = [
  { value: 'web-01', note: 'load 1.2', status: 'success' as const },
  { value: 'web-02', note: 'load 0.9', status: 'success' as const },
  { value: 'web-03', note: 'load 3.4', status: 'warning' as const },
];

/** A figure over the range, with its moments beside its values. */
function useFigure(seed: number, start: number, spread: number) {
  const { times, labels } = useMoments(6);
  const values = times
    .map(signal(seed, { base: start, spread }))
    .map(Math.round);
  const data: PanelData = {
    columns: [
      { key: 'time', label: 'Time (UTC)' },
      { key: 'value', label: 'Value' },
    ],
    rows: values.map((value, k) => ({ time: labels[k], value })),
  };
  return { value: values[values.length - 1], data };
}

function Figure({ value, unit }: { value: number; unit: string }) {
  const { fullScreen, legend } = usePanel();
  return (
    <>
      <Stat
        value={
          <>
            {value}
            <Span textSize="6" textColor="grey" ml="1">
              {unit}
            </Span>
          </>
        }
        label={fullScreen ? 'Shown full screen' : 'Now'}
      />
      {legend && (
        <Paragraph textSize="7" textColor="grey" data-legend>
          Legend: one series
        </Paragraph>
      )}
    </>
  );
}

function Panels({ host }: { host: string }) {
  const { to } = useDashboard();
  const { tick } = useLive();
  const cpu = useFigure(11, 42, 4);
  const memory = useFigure(12, 63, 2);
  const disk = useFigure(13, 91, 1);
  const requests = useFigure(14, 840, 60);
  const errors = useFigure(15, 12, 3);
  return (
    <>
      <Paragraph textSize="7" textColor="grey">
        Refreshed <Span data-ticks>{tick}</Span> times since the page loaded.
      </Paragraph>
      <DashRows>
        <DashRow id="overview" title="Overview" count={3} firing={1}>
          <DashLine id="overview-figures" sizes={[40, 30, 30]}>
            <DashPanel
              id="cpu"
              title="CPU busy"
              info={`How busy ${host}'s processors are, across every core.`}
              data={cpu.data}
              hasLegend
            >
              <Figure value={cpu.value} unit="%" />
            </DashPanel>
            <DashPanel
              id="memory"
              title="Memory used"
              status="pending"
              data={memory.data}
            >
              <Figure value={memory.value} unit="%" />
            </DashPanel>
            <DashPanel
              id="disk"
              title="Root disk"
              status="firing"
              tone="danger"
              data={disk.data}
            >
              <Figure value={disk.value} unit="%" />
            </DashPanel>
          </DashLine>
        </DashRow>
        <DashRow
          id="traffic"
          title="Traffic"
          count={2}
          defaultOpen={false}
          summary={
            <>
              <Span>Requests {requests.value}/s</Span>
              <Span>Errors {errors.value}/s</Span>
            </>
          }
        >
          <DashLine id="traffic-figures" tiles>
            <DashPanel
              id="requests"
              title="Requests"
              compact
              data={requests.data}
              extra={<Tag>{formatClock(to)}</Tag>}
            >
              <Figure value={requests.value} unit="/s" />
            </DashPanel>
            <DashPanel
              id="errors"
              title="Errors"
              compact
              status="firing"
              data={{
                columns: [
                  { key: 'handler', label: 'Handler' },
                  { key: 'change', label: 'Change' },
                ],
                // Text that a spreadsheet would take for a formula, and a number that isn't one.
                rows: [{ handler: '@api/orders', change: -3 }],
              }}
            >
              <Figure value={errors.value} unit="/s" />
            </DashPanel>
          </DashLine>
        </DashRow>
      </DashRows>
    </>
  );
}

// `?refresh=0` opens the preview with its clock off.
const REFRESH = Number(
  new URLSearchParams(window.location.search).get('refresh') ?? 5
);

export default function App() {
  const [environment, setEnvironment] = useState('production');
  const [host, setHost] = useState('web-03');
  return (
    <Section>
      <Container>
        <Dashboard id="preview" defaultRefresh={REFRESH}>
          <DashBar
            title={`Server metrics: ${host}`}
            description="A small dashboard of invented figures, to show the shell."
            variables={[
              {
                id: 'environment',
                label: 'Environment',
                value: environment,
                onChange: setEnvironment,
                options: [{ value: 'production' }, { value: 'staging' }],
              },
              {
                id: 'host',
                label: 'Host',
                value: host,
                onChange: setHost,
                options: HOSTS,
              },
            ]}
          />
          <Panels host={host} />
        </Dashboard>
      </Container>
    </Section>
  );
}
