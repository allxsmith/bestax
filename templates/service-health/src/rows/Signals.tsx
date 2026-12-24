import { useMemo } from 'react';
import { StatBody } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  formatMs,
  AVAILABILITY_GOAL,
  availability,
  errorShare,
  formatRate,
  p95,
  requests,
} from '../data/health.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHealth } from '../useHealth.tsx';

const HOUR = 3_600_000;
const signed = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value)}`;
const two = (value: number) => Math.round(value * 100) / 100;

export function Signals({ id }: { id: RowId }) {
  const { shown, rules, moments, at } = useHealth();
  const rate = requests(shown);
  const errors = errorShare(shown);
  const slowest = p95(shown, shown.services);
  const trends = useMemo(() => {
    // Every third moment is enough for a tile's trend.
    const times = moments.times.filter(
      (_, k) => (moments.times.length - 1 - k) % 3 === 0
    );
    return {
      rate: times.map(requests(shown)),
      errors: times.map(errorShare(shown)),
      latency: times.map(p95(shown, shown.services)),
    };
  }, [shown, moments]);
  const failing = rules.find(
    rule => rule.id.endsWith('-errors') && rule.state !== 'ok'
  );
  const change = Math.round((rate(at) / rate(at - HOUR) - 1) * 100);
  const reached = availability(shown, at);
  const spent = Math.round(((100 - reached) / (100 - AVAILABILITY_GOAL)) * 100);
  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="signals-line" tiles>
        <DashPanel id="requests" title="Requests" compact>
          <StatBody
            value={formatRate(rate(at))}
            unit="/s"
            delta={`${signed(change)}%`}
            note="on an hour ago"
            trend={trends.rate}
            trendLabel="Requests over the range"
          />
        </DashPanel>
        <DashPanel
          id="errors"
          title="Errors"
          compact
          status={
            failing?.state === 'firing' || failing?.state === 'pending'
              ? failing.state
              : undefined
          }
        >
          <StatBody
            value={two(errors(at))}
            unit="%"
            delta={`${signed(two(errors(at) - errors(at - HOUR)))} pts`}
            note="on an hour ago"
            trend={trends.errors}
            trendLabel="Errors over the range"
          />
        </DashPanel>
        <DashPanel id="latency" title="p95 latency" compact>
          <StatBody
            value={formatMs(slowest(at))}
            unit="ms"
            delta={`${signed(slowest(at) - slowest(at - HOUR))} ms`}
            note="on an hour ago"
            trend={trends.latency}
            trendLabel="p95 latency over the range"
          />
        </DashPanel>
        <DashPanel
          id="availability"
          title="Availability"
          compact
          tone={reached >= AVAILABILITY_GOAL ? 'success' : 'danger'}
        >
          <StatBody
            value={reached.toFixed(2)}
            unit="%"
            note={`Over 30 days, with ${spent}% of the failures a ${AVAILABILITY_GOAL}% goal allows`}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
