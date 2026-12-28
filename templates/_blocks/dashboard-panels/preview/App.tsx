import { Container, CopyButton, Section } from '@allxsmith/bestax-bulma';
import { between, series, useLiveSeries } from './blocks/live-data';
import {
  DashBar,
  DashLine,
  DashPanel,
  DashRow,
  DashRows,
  Dashboard,
  useDashboard,
  windowTimes,
} from './blocks/dashboard-shell';
import {
  AlertList,
  BarGauge,
  CellBar,
  GaugeBody,
  HeatGrid,
  LogList,
  PanelEmpty,
  PanelError,
  PanelLoading,
  StatBody,
  TimeSeries,
  seriesData,
  type AlertRule,
  type LogLine,
  watch,
} from './blocks/dashboard-panels';

// The block on its own: every kind of panel content, on made-up figures
// that tick with the clock.
const POINTS = 24;
const LINES = [
  { name: 'user', label: 'User', color: 'primary', type: 'area' as const },
  { name: 'system', label: 'System', color: 'warning', type: 'area' as const },
];
const FLOWS = [
  { name: 'read', label: 'Read', color: 'link', type: 'area' as const },
  {
    name: 'write',
    label: 'Written',
    color: 'info',
    type: 'area' as const,
    mirrored: true,
  },
];
const CORES = ['core 0', 'core 1', 'core 2', 'core 3'];
const AT = Date.UTC(2026, 11, 16, 15);
/** A figure that went over its limit so many minutes ago. */
const overFor = (minutes: number) => (time: number) =>
  time > AT - minutes * 60_000 ? 95 : 40;
const ALERTS: AlertRule[] = [
  // Two rules worked out from what they watch, either side of the five
  // minutes each has to hold.
  {
    id: 'memory',
    name: 'Memory nearly full',
    summary: 'Over 80% for 5 minutes',
    ...watch(overFor(5.5), { limit: 80, hold: 5, at: AT }),
  },
  {
    id: 'queue',
    name: 'Disk queue long',
    summary: 'Over 80% for 5 minutes',
    ...watch(overFor(4.5), { limit: 80, hold: 5, at: AT }),
  },
  {
    id: 'disk',
    name: 'Root disk nearly full',
    state: 'firing',
    summary: 'Above 90% for 10 minutes',
    value: '91.2%',
    since: '38 min',
  },
  {
    id: 'cpu',
    name: 'CPU busy',
    state: 'pending',
    summary: 'Over 80% for 3 of 5 minutes',
    since: '3 min',
  },
  { id: 'swap', name: 'Swap in use', state: 'silenced', since: '2 days' },
  { id: 'up', name: 'Host is up', state: 'ok', since: '41 days' },
];
const LOGS: LogLine[] = [
  {
    id: '1',
    time: '14:02:11',
    level: 'error',
    source: 'backup.service',
    message: 'No space left on device while writing the archive',
    fields: { unit: 'backup.service', pid: '4410', mount: '/' },
  },
  {
    id: '2',
    time: '14:01:58',
    level: 'warn',
    source: 'kernel',
    message: 'Filesystem on / is 91% full',
    fields: { device: 'nvme0n1p2' },
  },
  {
    id: '3',
    time: '14:01:40',
    level: 'info',
    source: 'sshd',
    message: 'Accepted key for deploy from 10.0.4.17',
  },
  {
    id: '4',
    time: '14:01:02',
    level: 'debug',
    source: 'cron',
    message: 'Ran logrotate in 0.4 s',
  },
];

function Panels() {
  const { from, to } = useDashboard();
  const times = windowTimes(from, to, POINTS);
  const user = useLiveSeries(
    () => series(21, POINTS, { start: 38, step: 5, min: 10, max: 85 }),
    (v, draw) => Math.min(85, Math.max(10, v + between(draw, -5, 5))),
    21
  );
  const system = useLiveSeries(
    () => series(22, POINTS, { start: 12, step: 2, min: 4, max: 30 }),
    (v, draw) => Math.min(30, Math.max(4, v + between(draw, -2, 2))),
    22
  );
  const data = times.map((time, k) => ({
    time,
    user: Math.round(user[k] * 10) / 10,
    system: Math.round(system[k] * 10) / 10,
  }));
  const flows = data.map(row => ({
    time: row.time,
    read: row.user,
    write: row.system,
  }));
  const low = times.map(time => ({ time, user: 50, system: 30 }));
  const busy = Math.round((user[POINTS - 1] + system[POINTS - 1]) * 10) / 10;
  // Each core's load in the last eight moments, from the same walk.
  const heat = CORES.flatMap((core, c) =>
    times.slice(-8).map((time, k) => ({
      x: time,
      y: core,
      value: Math.round(
        Math.min(100, Math.max(0, user[POINTS - 8 + k] + (c - 1.5) * 14))
      ),
    }))
  );
  return (
    <DashRows>
      <DashRow id="figures" title="Figures" count={7}>
        <DashLine id="figures-line">
          <DashPanel id="busy" title="CPU busy">
            <GaugeBody
              value={busy}
              label="CPU busy"
              thresholds={{ warning: 70, danger: 90 }}
            />
          </DashPanel>
          <DashPanel id="load" title="Load, 1 min">
            <StatBody
              value="3.42"
              delta="+0.61"
              note="on 4 cores"
              trend={user}
              trendLabel="Load over the range"
            />
          </DashPanel>
          <DashPanel id="disk" title="Root disk" status="firing" tone="danger">
            <StatBody value="91.2" unit="%" note="38 GB free" />
          </DashPanel>
          <DashPanel id="sent" title="Sent in all">
            <StatBody
              value="21,204,881"
              unit="packets"
              note="since it started"
            />
          </DashPanel>
          <DashPanel id="mounts" title="Space by mount">
            <BarGauge
              thresholds={{ warning: 75, danger: 90 }}
              rows={[
                { label: '/', value: 91, note: '458 of 502 GB' },
                // Reads 90%, and is still under the limit.
                {
                  label: '/var',
                  value: 89.6,
                  display: '90%',
                  note: '179 of 200 GB',
                },
                { label: '/home', value: 34, note: '34 of 100 GB' },
              ]}
            />
          </DashPanel>
        </DashLine>
        {/* A share of what was asked for can pass 100%: the bar is full, and the figure is not cut. */}
        <DashLine id="requests-line">
          <DashPanel id="requests" title="CPU of request">
            <BarGauge
              thresholds={{ warning: 85, danger: 100 }}
              rows={[
                { label: 'ledger', value: 118 },
                { label: 'index', value: 64 },
              ]}
            />
          </DashPanel>
          <DashPanel id="request" title="Memory of request">
            <CellBar
              value={104.5}
              label="Memory ledger uses of its request"
              thresholds={{ warning: 90, danger: 97 }}
            />
          </DashPanel>
        </DashLine>
      </DashRow>
      <DashRow id="charts" title="Charts" count={4}>
        <DashLine id="charts-line" sizes={[60, 40]}>
          <DashPanel
            id="cpu"
            title="CPU by mode"
            info="Time the processors spent in user and system code, stacked."
            status="pending"
            hasLegend
            data={seriesData(data, LINES)}
          >
            <TimeSeries
              label="CPU by mode"
              data={data}
              series={LINES.map(line => ({ ...line, stackId: 'cpu' }))}
              unit="%"
              threshold={{ value: 80, label: 'Alert at 80%' }}
              domain={[0, 100]}
              marks={[{ time: times[20], label: 'Release 2.31 of the API' }]}
            />
          </DashPanel>
          <DashPanel id="cores" title="CPU per core" hasLegend>
            <HeatGrid
              label="CPU per core"
              data={heat}
              columns={times.slice(-8)}
              rows={CORES}
              unit="%"
              domain={[0, 100]}
            />
          </DashPanel>
        </DashLine>
        <DashLine id="flows-line">
          <DashPanel
            id="flows"
            title="Reads and writes"
            hasLegend
            data={seriesData(flows, FLOWS)}
          >
            <TimeSeries
              label="Reads and writes"
              data={flows}
              series={FLOWS}
              unit="MB/s"
              height={160}
            />
          </DashPanel>
          {/* The line is low on the stack, and not on either series alone. */}
          <DashPanel id="low" title="CPU in all" hasLegend>
            <TimeSeries
              label="CPU in all"
              data={low}
              series={LINES.map(line => ({ ...line, stackId: 'low' }))}
              unit="%"
              threshold={{ value: 9, label: 'Idle under 9%' }}
              height={160}
            />
          </DashPanel>
        </DashLine>
      </DashRow>
      <DashRow id="lists" title="Lists" count={2}>
        <DashLine id="lists-line" sizes={[60, 40]}>
          <DashPanel id="log" title="System log" flush>
            <LogList
              lines={LOGS}
              actions={line => <CopyButton size="small" value={line.message} />}
            />
          </DashPanel>
          <DashPanel id="alerts" title="Alerts on web-03" flush>
            <AlertList alerts={ALERTS} />
          </DashPanel>
        </DashLine>
      </DashRow>
      <DashRow id="states" title="States" count={3}>
        <DashLine id="states-line">
          <DashPanel id="loading" title="Loading">
            <PanelLoading />
          </DashPanel>
          <DashPanel id="empty" title="No data">
            <PanelEmpty description="Nothing was recorded for this host in the range." />
          </DashPanel>
          <DashPanel id="failed" title="Failed">
            <PanelError onRetry={() => {}} />
          </DashPanel>
        </DashLine>
      </DashRow>
    </DashRows>
  );
}

export default function App() {
  return (
    <Section>
      <Container>
        <Dashboard id="panels-preview" defaultRefresh={5}>
          <DashBar
            title="Panels"
            description="Every kind of panel content, on invented figures."
          />
          <Panels />
        </Dashboard>
      </Container>
    </Section>
  );
}
