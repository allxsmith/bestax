import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { AlertList, CellBar, firingIn } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { workloads, type Workload } from '../data/cluster.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useCluster } from '../useCluster.tsx';

const LIMITS = { warning: 85, danger: 100 };

const COLUMNS: DataTableColumn<Workload>[] = [
  {
    id: 'name',
    header: 'Deployment',
    isRowHeader: true,
    sortable: true,
    cell: row => <Span fontFamily="monospace">{row.name}</Span>,
  },
  { id: 'namespace', header: 'Namespace', sortable: true },
  {
    id: 'ready',
    header: 'Ready',
    cell: row => (
      <PaleTag color={row.ready < row.pods ? 'danger' : 'success'} isRounded>
        {row.ready}/{row.pods}
      </PaleTag>
    ),
  },
  {
    id: 'restarts',
    header: 'Restarts, 1 h',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
  },
  {
    id: 'cpu',
    header: 'CPU of request',
    sortable: true,
    sortDescFirst: true,
    width: '9rem',
    cell: row => (
      <CellBar
        value={row.cpu}
        label={`CPU ${row.name} uses of its request`}
        thresholds={LIMITS}
      />
    ),
  },
  {
    id: 'memory',
    header: 'Memory of request',
    sortable: true,
    sortDescFirst: true,
    width: '9rem',
    cell: row => (
      <CellBar
        value={row.memory}
        label={`Memory ${row.name} uses of its request`}
        thresholds={{ warning: 90, danger: 97 }}
      />
    ),
  },
];

export function Workloads({ id }: { id: RowId }) {
  const { shown, rules, at } = useCluster();
  const rows = workloads(shown, at);
  const firing = rules.filter(rule => rule.state === 'firing').length;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={<Span>{rows.length} deployments</Span>}
    >
      <DashLine id="workloads-line" sizes={[66, 34]}>
        <DashPanel
          id="deployments"
          title="Deployments"
          flush
          data={{
            columns: [
              { key: 'name', label: 'Deployment' },
              { key: 'namespace', label: 'Namespace' },
              { key: 'ready', label: 'Ready' },
              { key: 'pods', label: 'Pods' },
              { key: 'restarts', label: 'Restarts, 1 h' },
              { key: 'cpu', label: 'CPU of request (%)' },
              { key: 'memory', label: 'Memory of request (%)' },
            ],
            rows: rows.map(row => ({ ...row })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Deployments"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.name}
              defaultSort={[{ id: 'restarts', direction: 'descending' }]}
              empty="No pods match the namespace and node."
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
        <DashPanel
          id="alerts"
          title="Alerts"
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
