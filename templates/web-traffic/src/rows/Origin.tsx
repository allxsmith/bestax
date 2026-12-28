import { Span } from '@allxsmith/bestax-bulma';
import {
  AlertList,
  TimeSeries,
  firingIn,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import {
  contentOf,
  formatMs,
  formatRate,
  originRows,
  originTimeRows,
  purgeMark,
} from '../data/traffic.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useTraffic } from '../useTraffic.tsx';
import { CONTENT_COLORS } from './colors.ts';

const TIMES: TimeSeriesLine[] = [
  { name: 'half', label: 'p50', color: 'link' },
  { name: 'most', label: 'p95', color: 'primary' },
];

export function Origin({ id }: { id: RowId }) {
  const { shown, rules, moments, samples } = useTraffic();
  const requests = originRows(shown, samples, moments);
  const times = originTimeRows(samples, moments);
  const lines = stacked(
    'content',
    contentOf(shown).map(kind => ({
      name: kind.id,
      label: kind.label,
      color: CONTENT_COLORS[kind.id],
    }))
  );
  const firing = rules.filter(rule => rule.state === 'firing').length;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={<Span>p95 {formatMs(times[times.length - 1].most)}</Span>}
    >
      <DashLine id="origin-line" sizes={[36, 34, 30]}>
        <DashPanel
          id="origin-requests"
          title="Requests that reach the origin"
          info="Requests a second that the cache doesn't answer."
          hasLegend
          data={seriesData(requests, lines)}
        >
          <TimeSeries
            label="Requests a second that reach the origin"
            data={requests}
            series={lines}
            format={formatRate}
            marks={purgeMark(shown, moments)}
          />
        </DashPanel>
        <DashPanel
          id="origin-time"
          title="How long it takes"
          info="What half and 95% of the origin's answers take at most."
          hasLegend
          data={seriesData(times, TIMES)}
        >
          <TimeSeries
            label="How long the origin takes to answer"
            data={times}
            series={TIMES}
            format={formatMs}
          />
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
