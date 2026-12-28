import { useMemo } from 'react';
import { Paragraph, Span, Tag } from '@allxsmith/bestax-bulma';
import {
  PanelEmpty,
  TimeSeries,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import {
  DashLine,
  DashPanel,
  DashRow,
  useWide,
} from '../blocks/dashboard-shell';
import {
  PAGE_AT,
  burnRate,
  burnRows,
  fastest,
  formatBurn,
} from '../data/uptime.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useUptime } from '../useUptime.tsx';

const LINES: TimeSeriesLine[] = [
  { name: 'hour', label: 'Over 1 hour', color: 'danger' },
  { name: 'six', label: 'Over 6 hours', color: 'warning' },
];

export function Burn({ id }: { id: RowId }) {
  const { shown, moments, at } = useUptime();
  // A phone's title bar has no room for the objective's name.
  const wide = useWide('tablet');
  const objective = fastest(shown, at);
  const rows = useMemo(
    () => (objective ? burnRows(shown, objective, moments) : []),
    [shown, objective, moments]
  );
  return (
    <DashRow
      {...rowProps(id, shown)}
      summary={
        objective && (
          <Span>
            {objective.name} at {formatBurn(burnRate(shown, objective, 1)(at))}
          </Span>
        )
      }
    >
      <DashLine id="burn-line">
        <DashPanel
          id="fastest"
          title="The budget going fastest"
          info="At 1× a budget lasts exactly its window. At 6× a 30-day one is gone in five days. Each point is the most it reached since the one before."
          extra={wide && objective && <Tag>{objective.name}</Tag>}
          hasLegend={objective !== undefined}
          data={objective && seriesData(rows, LINES)}
        >
          {!wide && objective && (
            <Paragraph textSize="7" textColor="grey" mb="2">
              {objective.name}
            </Paragraph>
          )}
          {objective ? (
            <TimeSeries
              label={`How fast "${objective.name}" spends its budget`}
              data={rows}
              series={LINES}
              format={formatBurn}
              threshold={{
                value: PAGE_AT,
                label: `Page at ${PAGE_AT}×`,
                labelAt: 'start',
              }}
              height={170}
            />
          ) : (
            <PanelEmpty title="This team has no objective yet." />
          )}
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
