import { Span } from '@allxsmith/bestax-bulma';
import {
  HeatGrid,
  TimeSeries,
  firingIn,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashRow, useMoments } from '../blocks/dashboard-shell';
import { HostPanel } from '../composites/HostPanel.tsx';
import {
  coreCells,
  cpuBusy,
  cpuModes,
  cpuRows,
  eventMarks,
  loadAverages,
  loadRows,
} from '../data/metrics.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

const MODES: TimeSeriesLine[] = stacked('cpu', [
  { name: 'user', label: 'User', color: 'link' },
  { name: 'system', label: 'System', color: 'info' },
  { name: 'iowait', label: 'Waiting on the disk', color: 'warning' },
  { name: 'steal', label: 'Stolen by the hypervisor', color: 'danger' },
]);

const LOADS: TimeSeriesLine[] = [
  { name: 'one', label: '1 minute', color: 'link' },
  { name: 'five', label: '5 minutes', color: 'info' },
  {
    name: 'fifteen',
    label: '15 minutes',
    color: 'primary',
    strokeDasharray: '5 5',
  },
];

export function Cpu({ id }: { id: RowId }) {
  const { host, rules, moments, at } = useHost();
  const steal = rules.find(rule => rule.id === 'steal')?.state;
  // The heat map's cells need fewer moments than a line does.
  const cells = coreCells(host, useMoments(25));
  const modes = cpuRows(host, moments);
  const loads = loadRows(host, moments);
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        host.silentFor === undefined && (
          <>
            <Span>Busy {Math.round(cpuBusy(host)(at))}%</Span>
            <Span>Steal {cpuModes(host).steal(at).toFixed(1)}%</Span>
            <Span>Load {loadAverages(host).one(at).toFixed(2)}</Span>
          </>
        )
      }
    >
      <DashLine id="cpu-line" sizes={[58, 42]}>
        <HostPanel
          id="cpu-modes"
          title="CPU by mode"
          info="Where the processors' time goes. Time the hypervisor steals went to another machine on the same hardware."
          status={steal === 'firing' || steal === 'pending' ? steal : undefined}
          hasLegend
          data={seriesData(modes, MODES)}
        >
          <TimeSeries
            label="CPU by mode"
            data={modes}
            series={MODES}
            unit="%"
            marks={eventMarks(moments)}
          />
        </HostPanel>
        <HostPanel
          id="cpu-cores"
          title="CPU per core"
          info="A row per core, darker where it was busier."
          hasLegend
        >
          <HeatGrid
            label="CPU per core"
            data={cells}
            columns={[...new Set(cells.map(cell => cell.x))]}
            rows={[...new Set(cells.map(cell => cell.y))]}
            color="link"
            unit="%"
            domain={[0, 100]}
            height={300}
          />
        </HostPanel>
      </DashLine>
      <DashLine id="load-line">
        <HostPanel
          id="load-average"
          title="Load average"
          info="How many programs were running or waiting to. Above the line there are more than the cores can take at once."
          hasLegend
          data={seriesData(loads, LOADS)}
        >
          <TimeSeries
            label="Load average"
            data={loads}
            series={LOADS}
            format={value => value.toFixed(2)}
            domain={[
              0,
              Math.ceil(
                Math.max(host.cores, ...loads.map(row => Number(row.one)))
              ),
            ]}
            threshold={{
              value: host.cores,
              label: `${host.cores} cores`,
              tone: 'warning',
            }}
            height={170}
          />
        </HostPanel>
      </DashLine>
    </DashRow>
  );
}
