import { useMemo } from 'react';
import { Span } from '@allxsmith/bestax-bulma';
import {
  PanelEmpty,
  TimeSeries,
  seriesData,
  stacked,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { KEPT_DAYS, barsOf, levelRows } from '../data/lines.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useLogs } from '../useLogs.tsx';

const LINES = stacked('levels', [
  { name: 'error', label: 'Error', color: 'danger' },
  { name: 'warn', label: 'Warn', color: 'warning' },
  { name: 'info', label: 'Info', color: 'info' },
  { name: 'debug', label: 'Debug', color: 'primary' },
]).map(line => ({ ...line, type: 'bar' as const }));

export function Volume({ id }: { id: RowId }) {
  const { lines, matches, moments } = useLogs();
  const rows = useMemo(() => {
    const { times, labels } = barsOf(moments);
    return levelRows(matches, times, labels);
  }, [matches, moments]);
  const count = `${matches.length.toLocaleString('en-US')} of ${lines.length.toLocaleString('en-US')} lines match`;
  const none = matches.length === 0;
  return (
    <DashRow {...rowProps(id)} summary={<Span>{count}</Span>}>
      <DashLine id="volume-line">
        <DashPanel
          id="levels"
          title="Lines by level"
          info={`The lines the query matches. They're kept for ${KEPT_DAYS} days.`}
          hasLegend={!none}
          extra={
            <Span textSize="7" textColor="grey">
              {count}
            </Span>
          }
          data={none ? undefined : seriesData(rows, LINES)}
        >
          {none ? (
            <PanelEmpty
              title="No lines match"
              description="Try fewer words, or a longer range."
            />
          ) : (
            <TimeSeries
              label="Lines by level"
              data={rows}
              series={LINES}
              height={150}
            />
          )}
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
