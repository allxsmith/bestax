import { AreaChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const traffic = [
  ['Jan', 1200, 820, 340],
  ['Feb', 1480, 900, 420],
  ['Mar', 1390, 1040, 510],
  ['Apr', 1720, 1120, 480],
  ['May', 1860, 1310, 620],
  ['Jun', 2080, 1420, 760],
].map(([month, search, direct, social]) => ({ month, search, direct, social }));
const cash = [
  ['Jan', 1200],
  ['Feb', 800],
  ['Mar', -400],
  ['Apr', -900],
  ['May', 300],
  ['Jun', 1500],
].map(([month, net]) => ({ month, net }));
const high = [
  ['Jan', 6, 2, 10],
  ['Mar', 11, 6, 16],
  ['May', 19, 14, 24],
  ['Jul', 26, 21, 31],
  ['Sep', 21, 16, 26],
  ['Nov', 10, 5, 15],
].map(([month, day, low, top]) => ({ month, day, low, top }));
const base = {
  label: 'Visits by source',
  showLabel: true,
  data: traffic,
  dataKey: 'month',
  series: [
    { name: 'search', label: 'Search' },
    { name: 'direct', label: 'Direct' },
    { name: 'social', label: 'Social' },
  ],
  hasLegend: true,
  height: H,
};
const two = { data: traffic.slice(), series: base.series.slice(0, 2) };
const typed = (type: string) =>
  type === 'split'
    ? {
        ...base,
        label: 'Net cash flow',
        type: 'split' as const,
        data: cash,
        series: [{ name: 'net', label: 'Net' }],
      }
    : { ...base, type: type as 'stacked' };
const sideways = { grid: 'vertical' as const, yAxisProps: { interval: 0 } };
const FEATURES: Record<string, object> = {
  hasDots: { ...two, hasDots: true },
  hasGradient: { ...two, hasGradient: false },
  bands: {
    label: 'Daily high through the year',
    unit: '°',
    data: high,
    series: [{ name: 'day', label: 'Daily high', color: 'warning' }],
    bands: [{ series: 'day', lower: 'low', upper: 'top', label: 'Most days' }],
  },
  referenceLines: {
    ...two,
    referenceLines: [
      {
        y: 1500,
        label: 'Goal',
        color: 'danger',
        labelPosition: 'insideBottomLeft',
      },
    ],
  },
  showLabels: {
    series: base.series.slice(0, 1),
    showLabels: true,
    yAxisProps: { domain: [0, 2800] },
    xAxisProps: { padding: { left: 20, right: 20 } },
  },
  noAxes: {
    series: base.series.slice(0, 1),
    hasXAxis: false,
    hasYAxis: false,
    grid: 'none',
  },
};
export default kit({
  name: 'AreaChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/AreaChart',
      of: AreaChart,
      ...chart,
      when: same(traffic, cash),
      axes: {
        type: ['default', 'stacked', 'percent', 'split'],
        orientation: ['horizontal', 'vertical'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        type: p.type ?? 'default',
        orientation: p.orientation ?? 'horizontal',
        ...hovered(p),
      }),
      render: v => (
        <AreaChart
          {...typed(v.type)}
          orientation={v.orientation as 'vertical'}
          {...(v.orientation === 'vertical' ? sideways : {})}
          {...open(v.state === 'hovered')}
        />
      ),
    },
    {
      name: 'Charts/AreaChart/Curves',
      ...chart,
      description: 'How an area’s edge runs between its points: `curveType`.',
      axes: {
        curveType: [
          'linear',
          'monotone',
          'natural',
          'step',
          'stepBefore',
          'stepAfter',
          'bump',
        ],
      },
      render: v => (
        <AreaChart {...base} {...two} curveType={v.curveType as 'step'} />
      ),
    },
    {
      name: 'Charts/AreaChart/Features',
      ...chart,
      description:
        'The optional parts of an area chart, each named by the prop that adds it. `hasGradient` is the look with the fade turned off. `noAxes` is a sparkline: no axes and no grid.',
      axes: { feature: Object.keys(FEATURES) },
      render: v => <AreaChart {...base} {...FEATURES[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Stacked, so the top edge reads as the total. The card’s title names the chart, so `showLabel` is off.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Visits this half
            </Title>
            <AreaChart {...typed('stacked')} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'One series with its numbers',
      note: 'The Frame part with a chart of your own, and its data table on screen.',
      render: () => (
        <div style={{ width: W }}>
          <AreaChart
            label="Storage used"
            showLabel
            showTable
            hasLegend
            unit=" GB"
            height={220}
            data={[
              ['Week 1', 42],
              ['Week 2', 51],
              ['Week 3', 58],
              ['Week 4', 73],
            ].map(([Week, used]) => ({ Week, used }))}
            dataKey="Week"
            series={[{ name: 'used', label: 'Used', color: 'success' }]}
            xAxisProps={{ padding: { left: 16, right: 16 } }}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows how much, over time. The filled area makes the amount stand out more than a line does.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['edge', 'A line along the top of each area. It carries the values.'],
      [
        'fill',
        'A faint tint under the edge. It fades out toward the axis unless `hasGradient` is off.',
      ],
      [
        'ticks',
        'The values and categories on the axes, each an AxisTick part.',
      ],
      ['legend', 'A LegendItem for each series, in the `legend` slot.'],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      '`default` lays the areas over each other. Use it for one or two series.',
      '`stacked` adds them up, so the top edge is the total.',
      '`percent` shows each share of the whole, always up to 100%.',
      '`split` colors one series by sign, above and below zero.',
    ],
    dos: [
      'Stack the steadiest series at the bottom, so the ones above it are easy to read.',
      'Start the value axis at zero. The area stands for the amount.',
    ],
    donts: [
      "Don't lay more than two or three areas over each other. Stack them or use lines.",
      "Don't stack values that don't add up to something real.",
    ],
    states: [
      'hovered shows the tooltip, the cursor line and a dot on each edge. The arrow keys show the same.',
      'A hidden series has `isHidden` on its legend item, and its area is gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers. `showTable` shows it on screen too.',
      'The drawing is one tab stop. The left and right arrow keys move through the categories.',
      'Areas are told apart by color alone. When that matters, dash an edge with `strokeDasharray`, turn on `showLabels` or keep the series few.',
    ],
    props: [
      'series',
      'type',
      'splitColors',
      'curveType',
      'hasDots',
      'hasGradient',
      'fillOpacity',
      'strokeWidth',
      'bands',
      'connectNulls',
    ],
  },
});
