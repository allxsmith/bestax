import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import type { NoteChart } from '../data/research';

/** A note's chart, with its series named under it at every size. */
export function NoteFigure({
  chart: { title, note, label, type, dataKey, data, series, unit },
  height = 260,
}: {
  chart: NoteChart;
  height?: number;
}) {
  const Chart = type === 'bar' ? BarChart : LineChart;
  return (
    <ChartPanel icon="chart-column" title={title} note={note}>
      <Chart
        label={label}
        data={data}
        dataKey={dataKey}
        series={series}
        height={height}
        grid="horizontal"
        hasLegend
        valueFormatter={value => `${value}${unit}`}
        yAxisProps={{ width: 56 }}
      />
    </ChartPanel>
  );
}
