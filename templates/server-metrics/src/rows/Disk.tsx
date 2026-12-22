import { Span } from '@allxsmith/bestax-bulma';
import {
  BarGauge,
  StatBody,
  TimeSeries,
  firingIn,
  seriesData,
  toneOf,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashRow } from '../blocks/dashboard-shell';
import { HostPanel } from '../composites/HostPanel.tsx';
import {
  daysLeft,
  diskRows,
  formatSize,
  mountPercent,
  spaceRows,
} from '../data/metrics.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

const FLOWS: TimeSeriesLine[] = [
  { name: 'read', label: 'Read', color: 'link', type: 'area' },
  {
    name: 'write',
    label: 'Written, below the line',
    color: 'info',
    type: 'area',
    mirrored: true,
  },
];

const SPACE: TimeSeriesLine[] = [
  { name: 'used', label: 'Used', color: 'primary', type: 'area' },
  {
    name: 'forecast',
    label: 'At this pace',
    color: 'warning',
    strokeDasharray: '5 5',
  },
];

const SPACE_LIMITS = { warning: 80, danger: 90 };

export function Disk({ id }: { id: RowId }) {
  const { host, rules, mount, moments, at } = useHost();
  const reporting = host.silentFor === undefined;
  const firing = firingIn(rules, 'disk');
  const flows = diskRows(host, mount, moments);
  const space = spaceRows(mount, at);
  const days = daysLeft(mount);
  const pace = toneOf(days, { warning: 14, danger: 3, below: true });
  const until = days > 365 ? 'over a year' : `${days} days`;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firing}
      summary={
        reporting && (
          <>
            <Span>
              {mount.path} at {Math.round(mountPercent(mount))}%
            </Span>
            <Span>Full in {until}</Span>
          </>
        )
      }
    >
      <DashLine id="disk-line" sizes={[36, 43, 21]}>
        <HostPanel
          id="space"
          title="Space by mount"
          status={firing > 0 ? 'firing' : undefined}
          data={{
            columns: [
              { key: 'path', label: 'Mount' },
              { key: 'used', label: 'Used (GB)' },
              { key: 'size', label: 'Size (GB)' },
              { key: 'percent', label: 'Used (%)' },
            ],
            rows: host.mounts.map(other => ({
              path: other.path,
              used: other.used,
              size: other.size,
              percent: mountPercent(other),
            })),
          }}
        >
          <BarGauge
            thresholds={SPACE_LIMITS}
            rows={host.mounts.map(other => ({
              label: other.path,
              value: mountPercent(other),
              display: `${Math.round(mountPercent(other))}%`,
              note: `${formatSize(other.used)} of ${formatSize(other.size)}`,
            }))}
          />
        </HostPanel>
        <HostPanel
          id="disk-rates"
          title="Disk reads and writes"
          info={`What ${mount.path} reads and writes. Pick another mount in the bar.`}
          hasLegend
          data={seriesData(flows, FLOWS)}
        >
          <TimeSeries
            label="Disk reads and writes"
            data={flows}
            series={FLOWS}
            unit="MB/s"
            height={180}
          />
        </HostPanel>
        <HostPanel
          id="days-left"
          title={`Until ${mount.path} is full`}
          compact
          tone={pace === 'success' ? undefined : pace}
        >
          <StatBody
            value={days > 365 ? '365+' : days}
            unit="days"
            note={`at ${formatSize(mount.perDay)} a day, this week's pace`}
            trend={space
              .filter(row => 'used' in row)
              .map(row => Number(row.used))}
            trendLabel={`Space used on ${mount.path} over the last two weeks, in GB`}
          />
        </HostPanel>
      </DashLine>
      <DashLine id="forecast-line">
        <HostPanel
          id="space-forecast"
          title={`Space used on ${mount.path}, and where it is heading`}
          info="The last two weeks, then a week more at the same pace."
          hasLegend
          data={seriesData(space, SPACE, 'Day')}
        >
          <TimeSeries
            label={`Space used on ${mount.path}`}
            data={space}
            series={SPACE}
            format={formatSize}
            domain={[0, mount.size]}
            threshold={{
              value: mount.size,
              label: `Full at ${formatSize(mount.size)}`,
            }}
            height={170}
          />
        </HostPanel>
      </DashLine>
    </DashRow>
  );
}
