import { Span } from '@allxsmith/bestax-bulma';
import {
  PanelEmpty,
  TimeSeries,
  firingIn,
  seriesData,
  stacked,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  ANSWERS,
  answerRows,
  cachedContentOf,
  cacheRows,
  cachedIn,
  formatRate,
  purgeMark,
} from '../data/traffic.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useTraffic } from '../useTraffic.tsx';
import { CONTENT_COLORS } from './colors.ts';

const KINDS = stacked(
  'answer',
  ANSWERS.map(({ name, label }, k) => ({
    name,
    label,
    color: (['success', 'warning', 'info'] as const)[k],
  }))
);

export function Cache({ id }: { id: RowId }) {
  const { shown, rules, moments, samples } = useTraffic();
  const shares = cacheRows(shown, samples, moments);
  const answers = answerRows(samples, moments);
  const lines = cachedContentOf(shown).map(kind => ({
    name: kind.id,
    label: kind.label,
    color: CONTENT_COLORS[kind.id],
  }));
  const marks = purgeMark(shown, moments);
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        <Span>
          {lines.length > 0
            ? `${Math.round(cachedIn(samples[samples.length - 1]))}% from cache`
            : 'Never cached'}
        </Span>
      }
    >
      <DashLine id="cache-line">
        <DashPanel
          id="cache-share"
          title="Answered from cache"
          info="The share of requests the edge answers itself. The API is never cached."
          hasLegend={lines.length > 0}
          data={lines.length > 0 ? seriesData(shares, lines) : undefined}
        >
          {lines.length > 0 ? (
            <TimeSeries
              label="Requests answered from the cache"
              data={shares}
              series={lines}
              unit="%"
              domain={[0, 100]}
              marks={marks}
            />
          ) : (
            <PanelEmpty title="The API is never cached." />
          )}
        </DashPanel>
        <DashPanel
          id="cache-answers"
          title="What the cache did"
          info="Requests a second: answered from the cache, fetched from the origin to keep, or passed on to it every time."
          hasLegend
          data={seriesData(answers, KINDS)}
        >
          <TimeSeries
            label="Requests a second by what the cache did"
            data={answers}
            series={KINDS}
            format={formatRate}
            marks={marks}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
