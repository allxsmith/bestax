import { BarChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const sales = [
  ['Jan', 1200, 900, 400],
  ['Feb', 1900, 1200, 500],
  ['Mar', 1500, 1000, 700],
  ['Apr', 1000, 1300, 900],
  ['May', 1800, 1400, 600],
  ['Jun', 2100, 1600, 1000],
].map(([month, online, retail, wholesale]) => ({
  month,
  online,
  retail,
  wholesale,
}));
const budget = [
  { item: 'Opening', amount: 1000, standalone: true },
  { item: 'Sales', amount: 600 },
  { item: 'Services', amount: 250 },
  { item: 'Payroll', amount: -700, color: 'danger' },
  { item: 'Rent', amount: -200, color: 'danger' },
  { item: 'Closing', amount: 950, standalone: true, color: 'success' },
];
const answers = [
  ['Setup', 6, 12, 18, 40, 24],
  ['Price', 14, 26, 22, 26, 12],
  ['Speed', 8, 14, 20, 34, 24],
  ['Support', 10, 16, 30, 28, 16],
].map(([topic, a, b, c, d, e]) => ({ topic, a, b, c, d, e }));
const counts = [
  ['Design', 2, 5, 8, 14, 6],
  ['Sales', 4, 6, 3, 9, 8],
  ['Support', 9, 18, 15, 30, 12],
].map(([team, a, b, c, d, e]) => ({ team, a, b, c, d, e }));
const scale = [
  { name: 'a', label: 'Very poor', color: 'danger' },
  { name: 'b', label: 'Poor', color: 'warning' },
  { name: 'c', label: 'Neutral', color: 'grey' },
  { name: 'd', label: 'Good', color: 'info' },
  { name: 'e', label: 'Very good', color: 'success' },
];
const base = {
  label: 'Sales by channel',
  showLabel: true,
  data: sales,
  dataKey: 'month',
  series: [
    { name: 'online', label: 'Online' },
    { name: 'retail', label: 'Retail' },
    { name: 'wholesale', label: 'Wholesale' },
  ],
  hasLegend: true,
  height: H,
};
const kinds: Record<string, object> = {
  waterfall: {
    label: 'Cash flow',
    data: budget,
    dataKey: 'item',
    series: [{ name: 'amount', label: 'Amount', color: 'info' }],
  },
  diverging: {
    label: 'How people rated the product',
    data: answers,
    dataKey: 'topic',
    series: scale,
    unit: '%',
  },
  'diverging-percent': {
    label: 'Ratings by team, as shares',
    data: counts,
    dataKey: 'team',
    series: scale,
  },
};
const sideways = { grid: 'vertical' as const, yAxisProps: { interval: 0 } };
const turn = (o: string) => ({
  orientation: o as 'vertical',
  ...(o === 'vertical' ? sideways : {}),
});
const one = { series: base.series.slice(0, 1) };
const FEATURES: Record<string, object> = {
  singleSeries: one,
  showLabels: { ...one, showLabels: true },
  showLabelsInside: { type: 'stacked', showLabels: true },
  referenceLines: {
    ...one,
    referenceLines: [
      {
        y: 1600,
        label: 'Goal',
        color: 'danger',
        labelPosition: 'insideTopLeft',
      },
    ],
  },
  hasRightYAxis: {
    label: 'Sales and returns rate',
    data: sales.map((d, i) => ({
      ...d,
      rate: [2.1, 2.6, 2.4, 1.8, 3.1, 3.4][i],
    })),
    series: [
      base.series[0],
      { name: 'rate', label: 'Returns', color: 'warning', yAxisId: 'right' },
    ],
    hasRightYAxis: true,
    rightUnit: '%',
  },
  noAxes: { ...one, hasXAxis: false, hasYAxis: false, grid: 'none' },
};
export default kit({
  name: 'BarChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/BarChart',
      of: BarChart,
      ...chart,
      when: same(sales),
      axes: {
        type: ['default', 'stacked', 'percent'],
        orientation: ['horizontal', 'vertical'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        type: p.type ?? 'default',
        orientation: p.orientation ?? 'horizontal',
        ...hovered(p),
      }),
      render: v => (
        <BarChart
          {...base}
          type={v.type as 'stacked'}
          {...turn(v.orientation)}
          {...open(v.state === 'hovered')}
        />
      ),
    },
    {
      name: 'Charts/BarChart/FromZero',
      of: BarChart,
      ...chart,
      when: same(budget, answers, counts),
      description:
        'Bars that run both ways. `waterfall` shows how one total becomes another. `diverging` splits answers around the middle of a scale.',
      axes: {
        type: ['waterfall', 'diverging', 'diverging-percent'],
        orientation: ['horizontal', 'vertical'],
      },
      toVariant: p => ({
        type: p.type,
        orientation: p.orientation ?? 'horizontal',
      }),
      render: v => (
        <BarChart
          {...base}
          {...kinds[v.type]}
          type={v.type as 'waterfall'}
          {...turn(v.orientation)}
        />
      ),
    },
    {
      name: 'Charts/BarChart/Features',
      ...chart,
      description:
        'The optional parts of a bar chart, each named by the prop that adds it. `showLabelsInside` is `showLabels` on stacked bars. `noAxes` has no axes and no grid.',
      axes: { feature: Object.keys(FEATURES) },
      render: v => <BarChart {...base} {...FEATURES[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Stacked bars compare the totals and what they are made of.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Sales this half
            </Title>
            <BarChart {...base} type="stacked" showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'A ranking',
      note: 'Vertical orientation gives long names room. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <BarChart
            label="Most visited pages"
            showLabel
            hasLegend
            showLabels
            height={240}
            orientation="vertical"
            grid="none"
            hasXAxis={false}
            data={[
              ['Pricing', 4200],
              ['Guides', 3600],
              ['Blog', 2900],
              ['Careers', 1400],
              ['Press', 800],
            ].map(([page, views]) => ({ page, views }))}
            dataKey="page"
            series={[{ name: 'views', label: 'Views', color: 'link' }]}
            yAxisProps={{ interval: 0 }}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Compares amounts between categories. The longer the bar, the bigger the value.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['bars', 'One rectangle for each value, in a layer for each series.'],
      [
        'ticks',
        'The values and categories on the axes, each an AxisTick part.',
      ],
      [
        'legend',
        'A LegendItem for each series, in the `legend` slot. Turn `hasLegend` off when there is one series.',
      ],
      [
        'tooltip',
        'Shown in the hovered variant, over a tinted band that marks the category.',
      ],
    ],
    usage: [
      '`default` puts the series side by side, to compare them within a category.',
      '`stacked` piles them up, to compare totals. `percent` compares shares.',
      '`waterfall` shows what added to a total and what took from it. A standalone bar starts from zero.',
      '`diverging` suits survey answers on a scale, with the neutral answers across the middle.',
      'Use the vertical orientation for long names or a ranking.',
    ],
    dos: [
      'Sort the bars by value unless the categories have an order of their own.',
      'Start the value axis at zero. A cut axis makes small gaps look large.',
    ],
    donts: [
      "Don't put more than three or four series side by side.",
      "Don't color each bar differently when color means nothing.",
    ],
    states: [
      'hovered shows the tooltip and a tinted band behind the category. The arrow keys show the same.',
      'A hidden series has `isHidden` on its legend item, and its bars are gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers. A waterfall’s table adds the running total.',
      'The drawing is one tab stop. The left and right arrow keys move through the categories.',
      'Bars are told apart by color alone. When that matters, turn on `showLabels`.',
    ],
    props: ['series', 'type', 'hasRightYAxis', 'showLabels', 'labels'],
  },
});
