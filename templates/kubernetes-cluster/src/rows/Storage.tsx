import { useMemo } from 'react';
import { Span } from '@allxsmith/bestax-bulma';
import {
  BarGauge,
  PanelEmpty,
  TimeSeries,
  firingIn,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  volumePercent,
  volumeRows,
  volumeUsed,
  volumesOf,
} from '../data/cluster.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useCluster } from '../useCluster.tsx';

const FLOWS: TimeSeriesLine[] = [
  { name: 'read', label: 'Read', color: 'link', type: 'area' },
  {
    name: 'written',
    label: 'Written, below the line',
    color: 'info',
    type: 'area',
    mirrored: true,
  },
];

export function Storage({ id }: { id: RowId }) {
  const { shown, rules, moments, at } = useCluster();
  const volumes = volumesOf(shown);
  const flows = useMemo(() => volumeRows(shown, moments), [shown, moments]);
  const none = (
    <PanelEmpty
      title="No volumes"
      description={`Nothing in ${shown.namespace} keeps data on a volume.`}
    />
  );
  const fullest = Math.max(
    0,
    ...volumes.map(volume => Math.round(volumePercent(volume)(at)))
  );
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        <>
          <Span>
            {volumes.length} {volumes.length === 1 ? 'volume' : 'volumes'}
          </Span>
          {volumes.length > 0 && <Span>Fullest at {fullest}%</Span>}
        </>
      }
    >
      <DashLine id="storage-line" sizes={[42, 58]}>
        <DashPanel
          id="volumes"
          title="Space by volume"
          data={{
            columns: [
              { key: 'volume', label: 'Volume' },
              { key: 'namespace', label: 'Namespace' },
              { key: 'used', label: 'Used (GB)' },
              { key: 'size', label: 'Size (GB)' },
            ],
            rows: volumes.map(volume => ({
              volume: volume.name,
              namespace: volume.namespace,
              used: Math.round(volumeUsed(volume)(at)),
              size: volume.size,
            })),
          }}
        >
          {volumes.length === 0 ? (
            none
          ) : (
            <BarGauge
              thresholds={{ warning: 80, danger: 90 }}
              rows={volumes.map(volume => ({
                label: `${volume.namespace}/${volume.name}`,
                value: volumePercent(volume)(at),
                display: `${Math.round(volumePercent(volume)(at))}%`,
                note: `${Math.round(volumeUsed(volume)(at))} of ${volume.size} GB`,
              }))}
            />
          )}
        </DashPanel>
        <DashPanel
          id="volume-rates"
          title="Volume reads and writes"
          info="Every volume of the namespace on show, together."
          hasLegend={volumes.length > 0}
          data={volumes.length > 0 ? seriesData(flows, FLOWS) : undefined}
        >
          {volumes.length === 0 ? (
            none
          ) : (
            <TimeSeries
              label="Volume reads and writes"
              data={flows}
              series={FLOWS}
              unit="MB/s"
            />
          )}
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
