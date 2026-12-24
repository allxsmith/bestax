import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import {
  TimeSeries,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { formatAgo, latestBlocks, type Block as Mined } from '../data/chain.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useNode } from '../useNode.tsx';

interface BlockRow extends Mined {
  ago: string;
}

const COLUMNS: DataTableColumn<BlockRow>[] = [
  {
    id: 'height',
    header: 'Height',
    isRowHeader: true,
    cell: row => (
      <Span fontFamily="monospace">{row.height.toLocaleString('en-US')}</Span>
    ),
  },
  {
    id: 'hash',
    header: 'Hash',
    cell: row => (
      <Span
        fontFamily="monospace"
        textColor="grey"
        style={{ whiteSpace: 'nowrap' }}
      >
        {row.hash}
      </Span>
    ),
  },
  { id: 'transactions', header: 'Transactions', align: 'right' },
  {
    id: 'size',
    header: 'Size',
    align: 'right',
    format: value => `${value}\u00a0KB`,
  },
  {
    id: 'took',
    header: 'Took\u00a0to\u00a0import',
    align: 'right',
    format: value => `${value}\u00a0ms`,
  },
  {
    id: 'ago',
    header: 'Arrived',
    align: 'right',
    // On one line, so a phone scrolls the table rather than folding it.
    format: value => String(value).replaceAll(' ', '\u00a0'),
  },
];

const FILLED: TimeSeriesLine[] = [
  {
    name: 'transactions',
    label: 'Transactions',
    color: 'primary',
    type: 'bar',
  },
];

export function Blocks({ id }: { id: RowId }) {
  const { node, at } = useNode();
  const blocks = latestBlocks(node, at, 30);
  const rows = blocks
    .slice(0, 8)
    .map(block => ({ ...block, ago: formatAgo(block.arrived, at) }));
  // Oldest first, as the chart reads.
  const filled = [...blocks].reverse().map(({ height, transactions }) => ({
    time: height.toLocaleString('en-US'),
    transactions,
  }));
  return (
    <DashRow
      {...rowProps(id)}
      summary={
        <Span>
          {rows.length > 0 ? `The last one ${rows[0].ago}` : 'None yet'}
        </Span>
      }
    >
      <DashLine id="blocks-line" sizes={[60, 40]}>
        <DashPanel
          id="latest"
          title="Latest blocks"
          flush
          data={{
            columns: [
              { key: 'height', label: 'Height' },
              { key: 'hash', label: 'Hash' },
              { key: 'transactions', label: 'Transactions' },
              { key: 'size', label: 'Size (KB)' },
              { key: 'took', label: 'Took to import (ms)' },
            ],
            rows: blocks.map(({ height, hash, transactions, size, took }) => ({
              height,
              hash,
              transactions,
              size,
              took,
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Latest blocks"
              columns={COLUMNS}
              data={rows}
              getRowId={row => String(row.height)}
              empty="No blocks yet."
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
        <DashPanel
          id="filled"
          title="Transactions by block"
          info="The last 30 blocks this node has, oldest first."
          hasLegend
          data={seriesData(filled, FILLED, 'Height')}
        >
          <TimeSeries
            label="Transactions in each of the last 30 blocks"
            data={filled}
            series={FILLED}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
