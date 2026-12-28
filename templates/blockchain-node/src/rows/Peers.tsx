import { useMemo } from 'react';
import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import {
  TimeSeries,
  firingIn,
  seriesData,
  stacked,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { peerRows, peersOf, restartMark, type Peer } from '../data/chain.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useNode } from '../useNode.tsx';

const LINES = stacked('peers', [
  { name: 'inbound', label: 'Called this node', color: 'primary' },
  { name: 'outbound', label: 'Called by it', color: 'info' },
]);

const COLUMNS: DataTableColumn<Peer>[] = [
  {
    id: 'id',
    header: 'Peer',
    isRowHeader: true,
    cell: row => <Span fontFamily="monospace">{row.id}</Span>,
  },
  { id: 'region', header: 'Region', sortable: true },
  { id: 'version', header: 'Version', sortable: true },
  {
    id: 'ping',
    header: 'There and back',
    align: 'right',
    sortable: true,
    format: value => `${value}\u00a0ms`,
  },
];

export function Peers({ id }: { id: RowId }) {
  const { node, rules, moments, at } = useNode();
  const rows = useMemo(() => peerRows(node, moments), [node, moments]);
  const now = peersOf(node)(at);
  const nearest = [...now].sort((a, b) => a.ping - b.ping).slice(0, 8);
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={<Span>{now.length} connected</Span>}
    >
      <DashLine id="peers-line">
        <DashPanel
          id="peer-count"
          title="Who called whom"
          hasLegend
          data={seriesData(rows, LINES)}
        >
          <TimeSeries
            label="Peers by who called whom"
            data={rows}
            series={LINES}
            marks={restartMark(node, moments)}
          />
        </DashPanel>
        <DashPanel
          id="nearest"
          title="Nearest peers"
          flush
          data={{
            columns: [
              { key: 'id', label: 'Peer' },
              { key: 'region', label: 'Region' },
              { key: 'version', label: 'Version' },
              { key: 'ping', label: 'There and back (ms)' },
            ],
            rows: now.map(({ isInbound: _, ...peer }) => ({ ...peer })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Nearest peers"
              columns={COLUMNS}
              data={nearest}
              getRowId={row => row.id}
              defaultSort={[{ id: 'ping', direction: 'ascending' }]}
              empty="No peers yet."
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
