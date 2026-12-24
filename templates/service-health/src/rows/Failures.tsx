import { useMemo } from 'react';
import {
  TimeSeries,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  STATUSES,
  errorRows,
  failureRows,
  releaseMark,
} from '../data/health.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHealth } from '../useHealth.tsx';

/** A color for each service that stays its own whichever are on show. */
const COLORS: Record<string, TimeSeriesLine['color']> = {
  'checkout-api': 'danger',
  accounts: 'warning',
  storefront: 'link',
  search: 'info',
  catalog: 'success',
  payments: 'primary',
  images: 'grey',
};

const KINDS = stacked(
  'status',
  STATUSES.map(({ name, label }, k) => ({
    name,
    label,
    color: (['danger', 'warning', 'info', 'primary'] as const)[k],
  })),
  'bar'
);

export function Failures({ id }: { id: RowId }) {
  const { shown, moments } = useHealth();
  const rates = useMemo(() => errorRows(shown, moments), [shown, moments]);
  const failures = useMemo(() => failureRows(shown, moments), [shown, moments]);
  const lines = shown.services.map(({ name }) => ({
    name,
    label: name,
    color: COLORS[name],
  }));
  const marks = releaseMark(shown, moments);
  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="failures-line" sizes={[56, 44]}>
        <DashPanel
          id="error-rate"
          title="Error rate by service"
          info="The share of each service's requests that fail."
          hasLegend
          data={seriesData(rates, lines)}
        >
          <TimeSeries
            label="Error rate by service"
            data={rates}
            series={lines}
            format={value => `${Math.round(value * 100) / 100}%`}
            threshold={{ value: 1, label: 'Alert at 1%' }}
            marks={marks}
          />
        </DashPanel>
        <DashPanel
          id="statuses"
          title="Failed requests by status"
          info="How many failed in a minute, by what they were answered with."
          hasLegend
          data={seriesData(failures, KINDS)}
        >
          <TimeSeries
            label="Failed requests a minute by status"
            data={failures}
            series={KINDS}
            format={value =>
              value.toLocaleString(
                'en-US',
                value < 10
                  ? { maximumSignificantDigits: 2 }
                  : { maximumFractionDigits: 0 }
              )
            }
            marks={marks}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
