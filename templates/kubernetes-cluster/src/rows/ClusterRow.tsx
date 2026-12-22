import { useMemo } from 'react';
import {
  BarGauge,
  GaugeBody,
  StatBody,
  TimeSeries,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  capacity,
  cpuRows,
  namespacesOf,
  podsOn,
  restartsInHour,
  waitingPods,
} from '../data/cluster.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useCluster } from '../useCluster.tsx';

const COLORS = {
  shop: 'link',
  payments: 'primary',
  search: 'info',
  platform: 'success',
  batch: 'warning',
} as const;

const HOUR = 3_600_000;
const percent = (part: number, whole: number) =>
  Math.round((part / whole) * 100);

export function ClusterRow({ id }: { id: RowId }) {
  const { shown, rules, moments, at } = useCluster();
  const { nodes, pods } = shown;
  const room = capacity(shown);
  const cpu = useMemo(() => cpuRows(pods, moments), [pods, moments]);
  const lines: TimeSeriesLine[] = stacked(
    'cpu',
    namespacesOf(pods).map(name => ({ name, label: name, color: COLORS[name] }))
  );
  const waiting = waitingPods(shown);
  const restarted = restartsInHour(pods);
  // Every third moment is enough for a tile's trend.
  const trend = (figure: (time: number) => number) =>
    moments.times
      .filter((_, k) => (moments.times.length - 1 - k) % 3 === 0)
      .map(figure);
  const crashing = rules.find(rule => rule.id === 'restarts')?.state;
  const change = restarted(at) - restarted(at - HOUR);
  const pools = new Set(nodes.map(node => node.pool)).size;
  const busiest = Math.max(...nodes.map(node => podsOn(pods, node)));

  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="cluster-figures" tiles>
        <DashPanel id="nodes-ready" title="Nodes ready" compact tone="success">
          <StatBody
            value={nodes.length}
            unit={`/ ${nodes.length}`}
            note={`in ${pools} ${pools === 1 ? 'pool' : 'pools'}`}
          />
        </DashPanel>
        <DashPanel id="pods-running" title="Pods running" compact>
          <StatBody
            value={pods.length}
            note={`on ${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'}`}
          />
        </DashPanel>
        <DashPanel id="pods-waiting" title="Pods waiting" compact>
          <StatBody
            value={waiting(at)}
            note="for a node with room"
            trend={trend(waiting)}
            trendLabel="Pods waiting over the range"
          />
        </DashPanel>
        <DashPanel
          id="restarts"
          title="Restarts, 1 h"
          compact
          status={
            crashing === 'firing' || crashing === 'pending'
              ? crashing
              : undefined
          }
        >
          <StatBody
            value={restarted(at)}
            delta={`${change < 0 ? '−' : '+'}${Math.abs(change)}`}
            note="on the hour before"
            trend={trend(restarted)}
            trendLabel="Restarts an hour over the range"
          />
        </DashPanel>
        <DashPanel id="cpu-asked" title="CPU requested" compact>
          <GaugeBody
            value={percent(room.askedCores, room.cores)}
            label="CPU requested"
            thresholds={{ warning: 80, danger: 95 }}
            note={`${room.askedCores} of ${room.cores} cores`}
          />
        </DashPanel>
        <DashPanel id="memory-asked" title="Memory requested" compact>
          <GaugeBody
            value={percent(room.askedMemory, room.memory)}
            label="Memory requested"
            thresholds={{ warning: 80, danger: 95 }}
            note={`${room.askedMemory} of ${room.memory} GB`}
          />
        </DashPanel>
      </DashLine>
      <DashLine id="cluster-line" sizes={[66, 34]}>
        <DashPanel
          id="cpu-namespaces"
          title="CPU used by namespace"
          info="Cores in use, a layer for each namespace."
          hasLegend
          data={seriesData(cpu, lines)}
        >
          <TimeSeries
            label="CPU used by namespace"
            data={cpu}
            series={lines}
            unit="cores"
            domain={[0, room.cores]}
            threshold={{
              value: room.cores,
              label: `${room.cores} cores in all`,
              tone: 'warning',
            }}
          />
        </DashPanel>
        <DashPanel
          id="pods-nodes"
          title="Pods by node"
          data={{
            columns: [
              { key: 'node', label: 'Node' },
              { key: 'pool', label: 'Pool' },
              { key: 'pods', label: 'Pods' },
            ],
            rows: nodes.map(node => ({
              node: node.name,
              pool: node.pool,
              pods: podsOn(pods, node),
            })),
          }}
        >
          <BarGauge
            color="link"
            rows={nodes.map(node => ({
              label: node.name,
              value: podsOn(pods, node),
              max: Math.max(1, busiest),
              display: String(podsOn(pods, node)),
            }))}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
