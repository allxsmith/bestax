import { ComposedChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const sales = [
  ['Jan', 1200, 1100, 1900, 140],
  ['Feb', 1700, 1300, 2100, 210],
  ['Mar', 1400, 1500, 2200, 160],
  ['Apr', 1600, 1600, 2300, 190],
  ['May', 2100, 1800, 2500, 230],
  ['Jun', 1800, 1900, 2700, 170],
].map(([month, sold, target, stock, returned]) => ({
  month,
  sold,
  target,
  stock,
  returned,
}));
const base = {
  label: 'Sales, stock and target',
  showLabel: true,
  data: sales,
  dataKey: 'month',
  series: [
    { name: 'stock', label: 'In stock', color: 'info', type: 'area' as const },
    { name: 'sold', label: 'Sold', type: 'bar' as const },
    { name: 'target', label: 'Target', color: 'danger', type: 'line' as const },
  ],
  hasLegend: true,
  height: H,
};
const turn = (o: string) => ({
  orientation: o as 'vertical',
  ...(o === 'vertical'
    ? { grid: 'vertical' as const, yAxisProps: { interval: 0 } }
    : {}),
});
const shop = [
  ['Jan', 320, 2.1],
  ['Feb', 410, 2.6],
  ['Mar', 380, 2.4],
  ['Apr', 290, 1.8],
  ['May', 460, 3.1],
  ['Jun', 520, 3.4],
].map(([month, orders, rate]) => ({ month, orders, rate }));
const FEATURES: Record<string, object> = {
  hasRightYAxis: {
    label: 'Orders and conversion',
    data: shop,
    series: [
      { name: 'orders', label: 'Orders', type: 'bar' },
      {
        name: 'rate',
        label: 'Conversion',
        color: 'success',
        type: 'line',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    rightUnit: '%',
  },
  stackId: {
    label: 'Sold and returned',
    series: [
      { name: 'sold', label: 'Sold', type: 'bar', stackId: 'a' },
      {
        name: 'returned',
        label: 'Returned',
        color: 'warning',
        type: 'bar',
        stackId: 'a',
      },
      { name: 'target', label: 'Target', color: 'danger', type: 'line' },
    ],
  },
  strokeDasharray: {
    series: [base.series[1], { ...base.series[2], strokeDasharray: '6 4' }],
    hasDots: false,
  },
  lineOverArea: {
    series: [
      { name: 'sold', label: 'Sold', type: 'area' },
      { ...base.series[2], strokeDasharray: '6 4' },
    ],
    hasDots: false,
  },
};
export default kit({
  name: 'ComposedChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/ComposedChart',
      of: ComposedChart,
      ...chart,
      when: same(sales),
      axes: {
        orientation: ['horizontal', 'vertical'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        orientation: p.orientation ?? 'horizontal',
        ...hovered(p),
      }),
      render: v => (
        <ComposedChart
          {...base}
          {...turn(v.orientation)}
          {...open(v.state === 'hovered')}
        />
      ),
    },
    {
      name: 'Charts/ComposedChart/Features',
      ...chart,
      description:
        'Common mixes, most named by the prop that makes them. `lineOverArea` is a line series over an area series.',
      axes: { feature: Object.keys(FEATURES) },
      render: v => <ComposedChart {...base} {...FEATURES[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Bars for what happened, a line for what was planned, and an area for what was possible.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Sales against target
            </Title>
            <ComposedChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'Two units',
      note: 'The right axis belongs to the line. Name both units.',
      render: () => (
        <div style={{ width: W }}>
          <ComposedChart
            label="Rain and temperature"
            showLabel
            hasLegend
            hasRightYAxis
            unit=" mm"
            rightUnit="°"
            height={240}
            data={[
              ['Mar', 62, 9],
              ['Apr', 54, 13],
              ['May', 48, 17],
              ['Jun', 35, 21],
              ['Jul', 28, 24],
            ].map(([month, rain, temp]) => ({ month, rain, temp }))}
            dataKey="month"
            series={[
              { name: 'rain', label: 'Rain', color: 'info', type: 'bar' },
              {
                name: 'temp',
                label: 'Temperature',
                color: 'danger',
                type: 'line',
                yAxisId: 'right',
              },
            ]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Draws bars, lines and areas on the same axes, to show two kinds of values together.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'bars, line, area',
        'One layer for each series. Its `type` says how it is drawn.',
      ],
      [
        'ticks',
        'The values and categories on the axes, each an AxisTick part. `hasRightYAxis` adds a second value axis.',
      ],
      ['legend', 'A LegendItem for each series, in the `legend` slot.'],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      'Use bars for the main values and a line for what they are compared with, such as a target.',
      'Use the right axis when the two series have different units.',
      'If every series is drawn the same way, use the chart of that kind.',
    ],
    dos: [
      'Keep to two or three series.',
      'Give each axis its unit when there are two.',
    ],
    donts: [
      "Don't suggest a link between two series just by drawing them together.",
      "Don't put a third unit on the chart.",
    ],
    states: [
      'hovered shows the tooltip, the cursor line and a larger dot on each line. The arrow keys show the same.',
      'A hidden series has `isHidden` on its legend item, and it is gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers. `showTable` shows it on screen too.',
      'The drawing is one tab stop. The left and right arrow keys move through the categories.',
      'Different types are told apart by shape as well as color. Two series of the same type differ only by color, so dash one or write its values.',
    ],
    props: [
      'series',
      'curveType',
      'hasDots',
      'strokeWidth',
      'fillOpacity',
      'showLabels',
      'connectNulls',
    ],
  },
});
