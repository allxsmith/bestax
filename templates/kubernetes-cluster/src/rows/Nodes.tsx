import { useMemo } from 'react';
import { Span } from '@allxsmith/bestax-bulma';
import {
  BarGauge,
  HeatGrid,
  TimeSeries,
  firingIn,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import {
  DashLine,
  DashPanel,
  DashRow,
  useMoments,
} from '../blocks/dashboard-shell';
import { NoPods } from '../composites/NoPods.tsx';
import { capacity, cpuRows, nodeCells, nodeMemory } from '../data/cluster.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useCluster } from '../useCluster.tsx';

const LINES: TimeSeriesLine[] = [
  { name: 'used', label: 'Used', color: 'link', type: 'area' },
  {
    name: 'asked',
    label: 'Requested',
    color: 'primary',
    strokeDasharray: '5 5',
  },
];

export function Nodes({ id }: { id: RowId }) {
  const { shown, rules, moments, at } = useCluster();
  const { nodes, pods } = shown;
  const empty = pods.length === 0;
  const room = capacity(shown);
  // The heat map's cells need fewer moments than a line does.
  const fewer = useMoments(25);
  const cells = useMemo(() => nodeCells(shown, fewer), [shown, fewer]);
  const rows = useMemo(
    () =>
      cpuRows(pods, moments).map(({ time, used }) => ({
        time,
        used,
        asked: room.askedCores,
      })),
    [pods, moments, room.askedCores]
  );
  const memory = nodes.map(node => ({
    node,
    percent: nodeMemory(pods, node)(at),
  }));
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        <>
          <Span>{nodes.length} ready</Span>
          <Span>
            {rows[rows.length - 1].used} of {room.cores} cores in use
          </Span>
        </>
      }
    >
      <DashLine id="nodes-line" sizes={[60, 40]}>
        <DashPanel
          id="nodes-cpu"
          title="CPU by node"
          info="A row per node, darker where the pods on show kept it busier."
          data={
            empty
              ? undefined
              : {
                  columns: [
                    { key: 'time', label: 'Time (UTC)' },
                    { key: 'node', label: 'Node' },
                    { key: 'busy', label: 'Busy (%)' },
                  ],
                  rows: cells.map(({ x, y, value }) => ({
                    time: x,
                    node: y,
                    busy: value,
                  })),
                }
          }
        >
          {empty ? (
            <NoPods />
          ) : (
            <HeatGrid
              label="CPU by node"
              data={cells}
              columns={fewer.labels}
              rows={nodes.map(node => node.name)}
              color="link"
              unit="%"
              domain={[0, 100]}
              height={90 + nodes.length * 28}
            />
          )}
        </DashPanel>
        <DashPanel
          id="nodes-memory"
          title="Memory by node"
          info="What the pods on show hold of each node's memory."
          data={
            empty
              ? undefined
              : {
                  columns: [
                    { key: 'node', label: 'Node' },
                    { key: 'memory', label: 'Memory (GB)' },
                    { key: 'percent', label: 'Held (%)' },
                  ],
                  rows: memory.map(({ node, percent }) => ({
                    node: node.name,
                    memory: node.memory,
                    percent,
                  })),
                }
          }
        >
          {empty ? (
            <NoPods />
          ) : (
            <BarGauge
              thresholds={{ warning: 70, danger: 80 }}
              rows={memory.map(({ node, percent }) => ({
                label: node.name,
                value: percent,
                display: `${Math.round(percent)}%`,
              }))}
            />
          )}
        </DashPanel>
      </DashLine>
      <DashLine id="nodes-asked">
        <DashPanel
          id="asked-used"
          title="Cores requested and used"
          info="The gap between the two is room that pods hold and don't use."
          hasLegend={!empty}
          data={empty ? undefined : seriesData(rows, LINES)}
        >
          {empty ? (
            <NoPods />
          ) : (
            <TimeSeries
              label="Cores requested and used"
              data={rows}
              series={LINES}
              unit="cores"
              domain={[0, room.cores]}
              threshold={{
                value: room.cores,
                label: `${room.cores} cores in all`,
                tone: 'warning',
              }}
              height={170}
            />
          )}
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
