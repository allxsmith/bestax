import { Span } from '@allxsmith/bestax-bulma';
import {
  BarGauge,
  TimeSeries,
  firingIn,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashRow } from '../blocks/dashboard-shell';
import { HostPanel } from '../composites/HostPanel.tsx';
import {
  formatSize,
  memoryParts,
  memoryRows,
  processes,
} from '../data/metrics.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

const PARTS: TimeSeriesLine[] = stacked('memory', [
  { name: 'used', label: 'Used by programs', color: 'primary' },
  { name: 'buffers', label: 'Buffers', color: 'info' },
  { name: 'cache', label: 'Cache', color: 'link' },
]);

export function Memory({ id }: { id: RowId }) {
  const { host, rules, moments, at } = useHost();
  const { used, cache, swap } = memoryParts(host);
  const rows = memoryRows(host, moments);
  const programs = processes(host, at)
    .sort((a, b) => b.memory - a.memory)
    .slice(0, 5);
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        host.silentFor === undefined && (
          <>
            <Span>Used {formatSize(used(at))}</Span>
            <Span>Cache {formatSize(cache(at))}</Span>
            <Span>Swap {formatSize(swap(at))}</Span>
          </>
        )
      }
    >
      <DashLine id="memory-line" sizes={[58, 42]}>
        <HostPanel
          id="memory-parts"
          title="Memory by use"
          info="The cache gives its memory back when a program needs it."
          hasLegend
          data={seriesData(rows, PARTS)}
        >
          <TimeSeries
            label="Memory by use"
            data={rows}
            series={PARTS}
            unit="GB"
            domain={[0, host.memory]}
            threshold={{
              value: host.memory,
              label: `Installed ${host.memory} GB`,
              tone: 'warning',
            }}
          />
        </HostPanel>
        <HostPanel
          id="memory-processes"
          title="Memory by process"
          data={{
            columns: [
              { key: 'name', label: 'Process' },
              { key: 'pid', label: 'PID' },
              { key: 'memory', label: 'Memory (GB)' },
            ],
            rows: programs.map(({ name, pid, memory }) => ({
              name,
              pid,
              memory,
            })),
          }}
        >
          <BarGauge
            color="primary"
            rows={programs.map(({ name, pid, memory }) => ({
              label: name,
              note: `pid ${pid}`,
              value: memory,
              max: host.memory / 4,
              display: formatSize(memory),
            }))}
          />
        </HostPanel>
      </DashLine>
    </DashRow>
  );
}
