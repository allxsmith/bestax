import {
  AlertList,
  GaugeBody,
  StatBody,
  TimeSeries,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import {
  DashLine,
  DashPanel,
  DashRow,
  formatMoment,
} from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { HostPanel } from '../composites/HostPanel.tsx';
import {
  cpuBusy,
  eventMarks,
  loadAverages,
  memoryParts,
  memoryPercent,
  mountPercent,
  networkRates,
} from '../data/metrics.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

const LINES: TimeSeriesLine[] = [
  { name: 'cpu', label: 'CPU busy', color: 'link', type: 'area' },
  { name: 'memory', label: 'Memory used', color: 'info' },
];

const HOUR = 3_600_000;
const signed = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value)}`;

export function Overview({ id }: { id: RowId }) {
  const { host, rules, card, moments, at } = useHost();
  const { times, labels } = moments;
  const busy = cpuBusy(host);
  const memory = memoryPercent(host);
  const load = loadAverages(host);
  const network = networkRates(host, card);
  const root = host.mounts[0];
  const full = mountPercent(root);
  const disk = rules.find(rule => rule.id === 'disk')?.state;
  const firing = rules.filter(rule => rule.state === 'firing').length;
  const moved = Math.round((load.one(at) - load.one(at - HOUR)) * 100) / 100;
  const inbound = network.inbound(at);
  const before = network.inbound(at - HOUR);
  const change = Math.round((inbound / Math.max(before, 1) - 1) * 100);
  const data = times.map((time, k) => ({
    time: labels[k],
    cpu: busy(time),
    memory: memory(time),
  }));
  // Every third moment is enough for a tile's trend.
  const trend = (figure: (time: number) => number) =>
    times
      .filter((_, k) => (times.length - 1 - k) % 3 === 0)
      .map(time => Math.round(figure(time) * 100) / 100);

  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="figures" tiles>
        <HostPanel id="uptime" title="Uptime" compact tone="success">
          <StatBody
            value={host.upDays}
            unit="days"
            note={`Up since ${formatMoment(new Date(host.startedAt))}`}
          />
        </HostPanel>
        <HostPanel id="cpu-busy" title="CPU busy" compact>
          <GaugeBody
            value={busy(at)}
            display={`${Math.round(busy(at))}%`}
            label="CPU busy"
            thresholds={{ warning: 75, danger: 90 }}
            note={`of ${host.cores} cores`}
          />
        </HostPanel>
        <HostPanel id="memory-used" title="Memory used" compact>
          <GaugeBody
            value={memory(at)}
            display={`${Math.round(memory(at))}%`}
            label="Memory used"
            thresholds={{ warning: 80, danger: 90 }}
            note={`${memoryParts(host).used(at).toFixed(1)} of ${host.memory} GB`}
          />
        </HostPanel>
        <HostPanel
          id="root-disk"
          title="Root disk"
          compact
          status={disk === 'firing' || disk === 'pending' ? disk : undefined}
        >
          <GaugeBody
            value={full}
            display={`${Math.round(full)}%`}
            label="Root disk used"
            thresholds={{ warning: 80, danger: 90 }}
            note={`${root.used} of ${root.size} GB`}
          />
        </HostPanel>
        <HostPanel id="load" title="Load" compact>
          <StatBody
            value={load.one(at).toFixed(2)}
            delta={signed(moved)}
            note="on an hour ago"
            trend={trend(load.one)}
            trendLabel="Load over the range"
          />
        </HostPanel>
        <HostPanel id="network-in" title="Network in" compact>
          <StatBody
            value={Math.round(inbound)}
            unit="Mb/s"
            delta={`${signed(change)}%`}
            note="on an hour ago"
            trend={trend(network.inbound)}
            trendLabel="Network in over the range"
          />
        </HostPanel>
      </DashLine>
      <DashLine id="cpu-memory-line" sizes={[64, 36]}>
        <HostPanel
          id="cpu-memory"
          title="CPU and memory"
          info="How busy the processors are, and how much of the memory programs hold."
          hasLegend
          data={seriesData(data, LINES)}
        >
          <TimeSeries
            label="CPU and memory"
            data={data}
            series={LINES}
            unit="%"
            domain={[0, 100]}
            threshold={{ value: 90, label: 'Memory alert at 90%' }}
            marks={eventMarks(moments)}
          />
        </HostPanel>
        {/* The alerts show for a host that has gone quiet too, since one of
            them says so. */}
        <DashPanel
          id="alerts"
          title={`Alerts on ${host.id}`}
          flush
          extra={
            firing > 0 && (
              <PaleTag color="danger" isRounded>
                {firing} firing
              </PaleTag>
            )
          }
        >
          <AlertList alerts={rules} />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
