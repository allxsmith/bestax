import { useState } from 'react';
import {
  Block,
  DataTable,
  Span,
  Tag,
  ToggleButton,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { CellBar, LogList } from '../blocks/dashboard-panels';
import { DashLine, DashRow, formatAge } from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { HostPanel } from '../composites/HostPanel.tsx';
import {
  formatSize,
  logLines,
  processes,
  type Process,
} from '../data/metrics.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

const COLUMNS: DataTableColumn<Process>[] = [
  { id: 'pid', header: 'PID' },
  {
    id: 'name',
    header: 'Process',
    isRowHeader: true,
    sortable: true,
    cell: row => <Span fontFamily="monospace">{row.name}</Span>,
  },
  { id: 'user', header: 'User', sortable: true },
  {
    id: 'cpu',
    header: 'CPU',
    sortable: true,
    sortDescFirst: true,
    width: '7rem',
    cell: row => (
      <CellBar
        value={row.cpu}
        label={`CPU ${row.name} uses`}
        thresholds={{ warning: 60, danger: 85 }}
      />
    ),
  },
  {
    id: 'memory',
    header: 'Memory',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => formatSize(value as number),
  },
  {
    id: 'state',
    header: 'State',
    sortable: true,
    cell: row =>
      row.state === 'Running' ? (
        <PaleTag color="success" isRounded>
          {row.state}
        </PaleTag>
      ) : (
        <Tag isRounded>{row.state}</Tag>
      ),
  },
  {
    id: 'age',
    header: 'Up',
    align: 'right',
    sortable: true,
    format: value => formatAge(value as number),
  },
];

const LINES = 8;

export function Processes({ id }: { id: RowId }) {
  const { host, at } = useHost();
  const [troubleOnly, setTroubleOnly] = useState(false);
  const rows = processes(host, at);
  // Warnings are a few lines in ten, so a filtered log reads further back.
  const lines = logLines(host, at, troubleOnly ? 80 : LINES)
    .filter(
      line => !troubleOnly || line.level === 'warn' || line.level === 'error'
    )
    .slice(0, LINES);
  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="processes-line" sizes={[52, 48]}>
        <HostPanel
          id="busiest"
          title="Busiest processes"
          flush
          data={{
            columns: [
              { key: 'pid', label: 'PID' },
              { key: 'name', label: 'Process' },
              { key: 'user', label: 'User' },
              { key: 'cpu', label: 'CPU (%)' },
              { key: 'memory', label: 'Memory (GB)' },
              { key: 'state', label: 'State' },
              { key: 'age', label: 'Up (minutes)' },
            ],
            rows: rows.map(row => ({ ...row })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Busiest processes"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.name}
              defaultSort={[{ id: 'cpu', direction: 'descending' }]}
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </HostPanel>
        <HostPanel
          id="log"
          title="System log"
          flush
          extra={
            <ToggleButton
              size="small"
              isRounded
              color="link"
              pressed={troubleOnly}
              onPressedChange={setTroubleOnly}
            >
              Warnings and errors
            </ToggleButton>
          }
          data={{
            columns: [
              { key: 'time', label: 'Time (UTC)' },
              { key: 'level', label: 'Level' },
              { key: 'source', label: 'Source' },
              { key: 'message', label: 'Message' },
            ],
            rows: lines.map(({ time, level, source = '', message }) => ({
              time,
              level,
              source,
              message,
            })),
          }}
        >
          <LogList lines={lines} />
        </HostPanel>
      </DashLine>
    </DashRow>
  );
}
