import {
  BarGauge,
  GaugeBody,
  StatBody,
  TimeSeries,
  seriesData,
  stacked,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  STATUSES,
  bandwidth,
  cachedContentOf,
  cachedIn,
  failedIn,
  firstByte,
  formatCount,
  formatRate,
  hourly,
  regionRows,
  requestsIn,
  sentIn,
  statusRows,
  type PathSample,
} from '../data/traffic.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useTraffic } from '../useTraffic.tsx';

const WEEK = 7 * 24 * 3_600_000;

const COLORS = {
  ok: 'success',
  redirected: 'info',
  mistaken: 'warning',
  failed: 'danger',
} as const;

const KINDS = stacked(
  'status',
  STATUSES.map(({ name, label }) => ({ name, label, color: COLORS[name] })),
  'bar'
);

export function Traffic({ id }: { id: RowId }) {
  const { shown, moments, samples, sampleAt, visitorsAt, at } = useTraffic();
  const now = samples[samples.length - 1];
  // Every third moment is enough for a tile's trend.
  const trend = (
    figure: (samples: readonly PathSample[], time: number) => number
  ) =>
    samples
      .map((sample, k) => ({ sample, time: moments.times[k] }))
      .filter((_, k) => (samples.length - 1 - k) % 3 === 0)
      .map(({ sample, time }) => figure(sample, time));
  const sent = samples.map(sentIn);
  const [rate, unit] = bandwidth(sentIn(now));
  const top = Math.max(...sent);
  const peak = `${bandwidth(top).join(' ')} at ${moments.labels[sent.indexOf(top)]}`;
  const requested = (time: number) =>
    hourly(sampleAt, time).reduce((total, path) => total + path, 0);
  const change = Math.round((requested(at) / requested(at - WEEK) - 1) * 100);
  const statuses = statusRows(samples, moments);
  const regions = regionRows(shown, at);

  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="traffic-figures" tiles>
        <DashPanel id="requests" title="Requests" compact>
          <StatBody
            value={formatCount(Math.round(requested(at)))}
            unit="/h"
            delta={`${change < 0 ? '−' : '+'}${Math.abs(change)}%`}
            note="on last week"
            trend={trend(requestsIn)}
            trendLabel="Requests over the range"
          />
        </DashPanel>
        <DashPanel id="bandwidth" title="Bandwidth" compact>
          <StatBody
            value={rate}
            unit={unit}
            note={`Peak ${peak}`}
            trend={trend(sentIn)}
            trendLabel="Bandwidth over the range"
          />
        </DashPanel>
        <DashPanel id="from-cache" title="From cache" compact>
          {cachedContentOf(shown).length > 0 ? (
            <GaugeBody
              value={cachedIn(now)}
              display={`${Math.round(cachedIn(now))}%`}
              label="Requests answered from the cache"
              thresholds={{ warning: 85, danger: 50, below: true }}
              note="of requests"
            />
          ) : (
            <StatBody value="None" note="the API is never cached" />
          )}
        </DashPanel>
        <DashPanel id="visitors" title="Visitors now" compact>
          <StatBody
            value={formatCount(Math.round(visitorsAt(at)))}
            note="in the last 5 minutes"
            trend={trend((_, time) => visitorsAt(time))}
            trendLabel="Visitors over the range"
          />
        </DashPanel>
        <DashPanel id="first-byte" title="First byte" compact>
          <StatBody
            value={firstByte(shown, now, at, 0.75)}
            unit="ms"
            note="p75 at the edge"
            trend={trend((samples, time) =>
              firstByte(shown, samples, time, 0.75)
            )}
            trendLabel="First byte over the range"
          />
        </DashPanel>
        <DashPanel id="origin-errors" title="Origin errors" compact>
          <StatBody
            value={(Math.round(failedIn(now) * 100) / 100).toFixed(2)}
            unit="%"
            note="5xx from the origin"
            trend={trend(failedIn)}
            trendLabel="Origin errors over the range"
          />
        </DashPanel>
      </DashLine>
      <DashLine id="traffic-line" sizes={[66, 34]}>
        <DashPanel
          id="statuses"
          title="Requests by status"
          info="Requests a second, by what they were answered with."
          hasLegend
          data={seriesData(statuses, KINDS)}
        >
          <TimeSeries
            label="Requests a second by status"
            data={statuses}
            series={KINDS}
            format={formatRate}
          />
        </DashPanel>
        <DashPanel
          id="regions"
          title="Traffic by edge region"
          info="Each region's share of the requests right now, which follows its daytime."
          data={{
            columns: [
              { key: 'name', label: 'Region' },
              { key: 'edges', label: 'Edge sites' },
              { key: 'percent', label: 'Requests (%)' },
            ],
            rows: regions.map(({ name, edges, percent }) => ({
              name,
              edges,
              percent,
            })),
          }}
        >
          <BarGauge
            color="link"
            rows={regions.map(({ name, edges, percent, ofMost }) => ({
              label: name,
              value: ofMost,
              max: 100,
              display: `${percent}%`,
              note: `${edges} edge sites`,
            }))}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
