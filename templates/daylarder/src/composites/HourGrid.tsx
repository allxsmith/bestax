import { usePlotArea } from 'recharts';
import { Heatmap } from '@allxsmith/bestax-charts';
import { hourClock, shortDay } from '../data/building';
import { CIRCUIT_DAYS, type HourRow } from '../data/figures';
import { tenths } from '../data/write';
import { useIsPhone } from './hooks';
import { COLORS } from './sources';

const DAYS = Array.from(
  { length: CIRCUIT_DAYS },
  (_, index) => index + 1 - CIRCUIT_DAYS
);
const HOURS = Array.from({ length: 24 }, (_, hour) => hourClock(hour));

/**
 * A band over each day of the grid, which opens the day it lies on. The
 * grid's cells take no press of their own, and still show their tooltips
 * under it. The list of days above the hours is the keyboard's way to one.
 */
function DayBands({
  picked,
  onPick,
}: {
  picked: number;
  onPick: (day: number) => void;
}) {
  const plot = usePlotArea();
  if (!plot) return null;
  const height = plot.height / DAYS.length;
  // The picked day comes last, so its outline is drawn over its neighbors'.
  return [...DAYS.filter(day => day !== picked), picked].map(day => (
    <rect
      key={day}
      className={day === picked ? 'day-row is-picked' : 'day-row'}
      x={plot.x}
      y={plot.y + (day + CIRCUIT_DAYS - 1) * height}
      width={plot.width}
      height={height}
      rx={3}
      fill="transparent"
      stroke="transparent"
      strokeWidth={2}
      onClick={() => onPick(day)}
    />
  ));
}

/** Two weeks of a circuit's hours, a row to a day. */
export function HourGrid({
  rows,
  day,
  onPick,
}: {
  rows: HourRow[];
  day: number;
  onPick: (day: number) => void;
}) {
  const isPhone = useIsPhone();
  const most = Math.max(0.1, ...rows.map(row => row.use));
  return (
    <Heatmap
      label="Power in every hour for two weeks"
      data={rows
        .filter(row => row.isWhole)
        .map(row => ({
          day: shortDay(row.day),
          hour: hourClock(row.hour),
          use: row.use,
        }))}
      dataKey={{ x: 'hour', y: 'day', value: 'use' }}
      xCategories={HOURS}
      yCategories={DAYS.map(shortDay)}
      valueLabel="Used"
      labels={{ empty: 'Not over yet' }}
      highColor={COLORS.battery}
      lowColor="var(--daylarder-empty)"
      domain={[0, most]}
      valueFormatter={tenths}
      unit=" kWh"
      height={isPhone ? 420 : 470}
      xAxisProps={{
        ticks: HOURS.filter((_, hour) => hour % (isPhone ? 6 : 3) === 0),
        interval: 0,
      }}
      yAxisProps={{
        interval: 0,
        width: isPhone ? 60 : 98,
        // `Tue 16` on a phone, where the month would break the line.
        tickFormatter: (name: string) =>
          isPhone ? name.replace(/, \w+/, '') : name,
      }}
      chartProps={{ margin: { top: 4, right: 4, bottom: 0, left: 0 } }}
    >
      <DayBands picked={day} onPick={onPick} />
    </Heatmap>
  );
}
