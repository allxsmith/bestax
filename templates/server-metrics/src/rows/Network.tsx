import { Span } from '@allxsmith/bestax-bulma';
import {
  TimeSeries,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashRow } from '../blocks/dashboard-shell';
import { HostPanel } from '../composites/HostPanel.tsx';
import { connectionRows, networkRates, networkRows } from '../data/metrics.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

const TRAFFIC: TimeSeriesLine[] = [
  { name: 'inbound', label: 'In', color: 'link', type: 'area' },
  {
    name: 'outbound',
    label: 'Out, below the line',
    color: 'info',
    type: 'area',
    mirrored: true,
  },
];

const LOST: TimeSeriesLine[] = stacked(
  'lost',
  [
    { name: 'errors', label: 'Errors', color: 'danger' },
    { name: 'dropped', label: 'Dropped', color: 'warning' },
  ],
  'bar'
);

const CONNECTIONS: TimeSeriesLine[] = stacked('connections', [
  { name: 'open', label: 'Open', color: 'primary' },
  { name: 'closing', label: 'Closing', color: 'info' },
]);

export function Network({ id }: { id: RowId }) {
  const { host, card, moments, at } = useHost();
  const rates = networkRates(host, card);
  const traffic = networkRows(host, card, moments);
  const connections = connectionRows(host, moments);
  const whole = (value: number) => Math.round(value).toLocaleString('en-US');
  return (
    <DashRow
      {...rowProps(id)}
      defaultOpen={false}
      summary={
        host.silentFor === undefined && (
          <>
            <Span>In {whole(rates.inbound(at))} Mb/s</Span>
            <Span>Out {whole(rates.outbound(at))} Mb/s</Span>
            <Span>Errors {whole(rates.errors(at))}/min</Span>
          </>
        )
      }
    >
      <DashLine id="network-line" sizes={[44, 28, 28]}>
        <HostPanel
          id="traffic"
          title={`Traffic on ${card}`}
          hasLegend
          data={seriesData(traffic, TRAFFIC)}
        >
          <TimeSeries
            label={`Traffic on ${card}`}
            data={traffic}
            series={TRAFFIC}
            unit="Mb/s"
          />
        </HostPanel>
        <HostPanel
          id="lost-packets"
          title="Lost packets"
          info={`Packets a minute that ${card} got wrong or let go.`}
          hasLegend
          data={seriesData(traffic, LOST)}
        >
          <TimeSeries
            label="Lost packets a minute"
            data={traffic}
            series={LOST}
            format={whole}
          />
        </HostPanel>
        <HostPanel
          id="connections"
          title="Connections"
          hasLegend
          data={seriesData(connections, CONNECTIONS)}
        >
          <TimeSeries
            label="Connections by state"
            data={connections}
            series={CONNECTIONS}
            format={whole}
          />
        </HostPanel>
      </DashLine>
    </DashRow>
  );
}
