import { ScatterChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, H, W } from '../specs/_charts';
const pts = (rows: [string, number, number][]) =>
  rows.map(([who, Hours, Score]) => ({ who, Hours, Score }));
const morning = pts([
    ['A1', 2, 58],
    ['A2', 4, 66],
    ['A3', 5, 71],
    ['A4', 7, 80],
    ['A5', 9, 88],
    ['A6', 11, 91],
  ]),
  evening = pts([
    ['B1', 1, 49],
    ['B2', 3, 61],
    ['B3', 6, 70],
    ['B4', 8, 76],
    ['B5', 10, 83],
  ]),
  online = pts([
    ['C1', 2, 64],
    ['C2', 5, 68],
    ['C3', 6, 79],
    ['C4', 9, 85],
  ]);
const products = [
  ['Lamp', 35, 4.1, 1200],
  ['Desk', 240, 4.6, 310],
  ['Chair', 160, 3.8, 540],
  ['Shelf', 90, 4.3, 860],
  ['Rug', 120, 3.5, 220],
  ['Clock', 25, 4.4, 1500],
].map(([product, Price, Rating, Sold]) => ({ product, Price, Rating, Sold }));
const base = {
  label: 'Hours studied and test score',
  showLabel: true,
  dataKey: { x: 'Hours', y: 'Score' },
  nameKey: 'who',
  series: [
    { name: 'am', label: 'Morning', data: morning },
    { name: 'pm', label: 'Evening', color: 'info', data: evening },
    { name: 'web', label: 'Online', color: 'warning', data: online },
  ],
  hasLegend: true,
  height: H,
};
const bubble = {
  label: 'Price, rating and units sold',
  series: [
    { name: 'products', label: 'Products', color: 'link', data: products },
  ],
  dataKey: { x: 'Price', y: 'Rating', z: 'Sold' },
  nameKey: 'product',
  pointSizeRange: [80, 1200] as [number, number],
  xValueFormatter: (v: unknown) => `$${v}`,
  yAxisProps: { domain: [3, 5] as [number, number] },
  scatterProps: { fillOpacity: 0.7 },
};
const shapes = (['circle', 'triangle', 'square'] as const).map((shape, i) => ({
  ...base.series[i],
  shape,
}));
const mine = (p: any) =>
  p.series?.length === 3 && p.series[0].data?.[0]?.who === 'A1';
const LOOKS: Record<string, object> = {
  zAxis: bubble,
  referenceLines: {
    referenceLines: [
      {
        y: 75,
        label: 'Pass',
        color: 'danger',
        labelPosition: 'insideBottomLeft',
      },
    ],
  },
  axisLabels: { xAxisLabel: 'Hours', yAxisLabel: 'Score' },
};
export default kit({
  name: 'ScatterChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/ScatterChart',
      of: ScatterChart,
      ...chart,
      when: mine,
      axes: {
        grid: ['both', 'horizontal', 'none'],
        shape: ['circle', 'mixed'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        grid: p.grid ?? 'both',
        shape: p.series.some((s: any) => s.shape && s.shape !== 'circle')
          ? 'mixed'
          : 'circle',
        ...hovered(p),
      }),
      render: v => (
        <ScatterChart
          {...base}
          series={v.shape === 'mixed' ? shapes : base.series}
          grid={v.grid as 'both'}
          {...open(v.state === 'hovered', 2)}
        />
      ),
    },
    {
      name: 'Charts/ScatterChart/Features',
      ...chart,
      description:
        'Other looks. `zAxis` is a bubble chart: a third value, `dataKey.z`, sizes each point. `axisLabels` names both axes.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <ScatterChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Different shapes tell the groups apart without color.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Study time and results
            </Title>
            <ScatterChart {...base} series={shapes} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'A bubble chart',
      note: 'The size of a point is a third value. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <ScatterChart {...base} {...bubble} height={240} />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows whether two values move together. Each point is one thing, placed by both.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['points', 'One for each row of data, in a layer for each series.'],
      [
        'ticks',
        'The values on both axes, each an AxisTick part. Name both axes.',
      ],
      [
        'legend',
        'A LegendItem for each series, in the `legend` slot. With shapes it is the LegendItem/Shape part.',
      ],
      [
        'tooltip',
        'Shown in the hovered variant, with a dashed crosshair on the point.',
      ],
    ],
    usage: [
      'Use it to look for a pattern, a cluster or an outlier.',
      'Give each series its own `shape` when there are two or more.',
      'Add a third value as the size of the points for a bubble chart.',
    ],
    dos: [
      'Name both axes, with their units.',
      'Make the points see-through when many overlap.',
    ],
    donts: [
      "Don't claim that one value causes the other just because they move together.",
      "Don't use size for a value people need to read exactly.",
    ],
    states: [
      'hovered shows the tooltip and a dashed crosshair for one point. The arrow keys step through the points.',
      'A hidden series has `isHidden` on its legend item, and its points are gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with a row for each point.',
      'The drawing is one tab stop. The left and right arrow keys step through the points one at a time.',
      'Groups are told apart by color alone unless you give them shapes. The legend draws the shapes too.',
    ],
    props: [
      'series',
      'dataKey',
      'nameKey',
      'pointSizeRange',
      'grid',
      'xAxisLabel',
      'yAxisLabel',
      'zAxisLabel',
      'referenceLines',
    ],
  },
});
