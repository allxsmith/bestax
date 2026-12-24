import {
  Block,
  DataTable,
  Paragraph,
  Span,
  Strong,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import {
  DashLine,
  DashPanel,
  DashRow,
  formatAge,
  formatMoment,
} from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { incidentRows, type IncidentRow } from '../data/uptime.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useUptime } from '../useUptime.tsx';

const COLUMNS: DataTableColumn<IncidentRow>[] = [
  {
    id: 'title',
    header: 'Incident',
    isRowHeader: true,
    cell: row => (
      <Block mb="0" style={{ minWidth: '12rem' }}>
        <Strong>{row.title}</Strong>
        <Paragraph
          textSize="7"
          textColor="grey"
          textWeight="normal"
          fontFamily="monospace"
          mb="0"
        >
          {row.id}
        </Paragraph>
      </Block>
    ),
  },
  { id: 'check', header: 'Check', sortable: true },
  {
    id: 'began',
    header: 'Began',
    sortable: true,
    sortDescFirst: true,
    cell: row => (
      <Span style={{ whiteSpace: 'nowrap' }}>
        {formatMoment(new Date(row.began))}
      </Span>
    ),
  },
  {
    id: 'minutes',
    header: 'Lasted',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    cell: row =>
      row.isOn ? (
        <PaleTag color="danger" isRounded>
          On for {formatAge(row.minutes)}
        </PaleTag>
      ) : (
        formatAge(row.minutes)
      ),
  },
  {
    id: 'broken',
    header: 'Minutes failed',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => `${value}\u00a0min`,
  },
];

export function Incidents({ id }: { id: RowId }) {
  const { shown, at } = useUptime();
  const rows = incidentRows(shown, at);
  const on = rows.filter(row => row.isOn).length;
  return (
    <DashRow
      {...rowProps(id, shown)}
      summary={
        <Span>
          {on} on now, {rows.length} in 90 days
        </Span>
      }
    >
      <DashLine id="incidents-line">
        <DashPanel
          id="what-happened"
          title="What happened"
          info="The minutes an incident failed for are how long it lasted, by the share of requests it broke. They count against the check's objective, if it has one, along with small failures no incident covers."
          flush
          data={{
            columns: [
              { key: 'id', label: 'Incident' },
              { key: 'title', label: 'What happened' },
              { key: 'check', label: 'Check' },
              { key: 'began', label: 'Began (UTC)' },
              { key: 'minutes', label: 'Lasted (min)' },
              { key: 'broken', label: 'Minutes failed' },
            ],
            rows: rows.map(({ isOn: _, ...row }) => ({
              ...row,
              began: new Date(row.began).toISOString().slice(0, 16),
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="What happened"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.id}
              defaultSort={[{ id: 'began', direction: 'descending' }]}
              empty="No incidents in 90 days."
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
