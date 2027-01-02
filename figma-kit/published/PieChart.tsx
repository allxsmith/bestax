import { PieChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const visits = [
  { name: 'Search', value: 4200 },
  { name: 'Direct', value: 2600 },
  { name: 'Social', value: 1900 },
  { name: 'Email', value: 1300 },
];
const base = {
  label: 'Visits by source',
  showLabel: true,
  data: visits,
  hasLegend: true,
  height: H,
};
const labels = {
  none: {},
  outside: { showLabels: true },
  inside: { showLabels: true, labelsPosition: 'inside' as const },
} as Record<string, object>;
const LOOKS: Record<string, object> = {
  centerLabel: { isDonut: true, centerLabel: '10,000' },
  thickness: { isDonut: true, thickness: 16 },
  paddingAngle: { isDonut: true, paddingAngle: 4, strokeWidth: 0 },
  percent: {
    showLabels: true,
    labelsType: 'percent',
    labelsPosition: 'inside',
  },
  halfPie: { startAngle: 180, endAngle: 0 },
  halfDonut: { isDonut: true, startAngle: 180, endAngle: 0 },
};
export default kit({
  name: 'PieChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/PieChart',
      of: PieChart,
      ...chart,
      when: p =>
        same(visits)(p) && !p.centerLabel && (p.startAngle ?? 90) === 90,
      axes: {
        isDonut: ['false', 'true'],
        labels: ['none', 'outside', 'inside'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        isDonut: String(!!p.isDonut),
        labels: p.showLabels ? (p.labelsPosition ?? 'outside') : 'none',
        ...hovered(p),
      }),
      render: v => (
        <PieChart
          {...base}
          isDonut={v.isDonut === 'true'}
          {...labels[v.labels]}
          {...open(v.state === 'hovered', 0)}
        />
      ),
    },
    {
      name: 'Charts/PieChart/CenterLabel',
      of: PieChart,
      ...chart,
      when: p => same(visits)(p) && !!p.isDonut && !!p.centerLabel,
      description:
        'A donut with a short text in the middle, such as the total: `centerLabel`.',
      text: { ...chart.text, centerLabel: '.center-label' },
      render: () => <PieChart {...base} {...LOOKS.centerLabel} />,
    },
    {
      name: 'Charts/PieChart/Features',
      ...chart,
      description:
        'Other looks. `percent` is `labelsType="percent"`. `halfPie` and `halfDonut` set `startAngle` to 180 and `endAngle` to 0.',
      axes: { feature: Object.keys(LOOKS).slice(1) },
      render: v => <PieChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'The total in the middle, with the parts around it.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Visits by source
            </Title>
            <PieChart {...base} {...LOOKS.centerLabel} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'Two parts',
      note: 'The Frame part with a chart of your own, and its data table on screen.',
      render: () => (
        <div style={{ width: W }}>
          <PieChart
            label="Plan limits used"
            showLabel
            showTable
            hasLegend
            isDonut
            height={220}
            unit=" GB"
            centerLabel="62%"
            data={[
              { name: 'Used', value: 310, color: 'link' },
              { name: 'Free', value: 190, color: 'grey-lighter' },
            ]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary: 'Shows the parts of one whole, as slices of a pie or a ring.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'slices',
        'One shape for each part, clockwise from the top. A thin line in the page color keeps them apart.',
      ],
      ['centerLabel', 'A short text in the middle of a donut.'],
      ['value labels', 'On the slices or beside them, with `showLabels`.'],
      ['legend', 'A LegendItem for each slice, in the `legend` slot.'],
      [
        'tooltip',
        'Shown in the hovered variant, with the value and its share.',
      ],
    ],
    usage: [
      'Use it when the parts add up to a whole that means something.',
      'A donut leaves room for the total in the middle.',
      'Half a pie suits a small space or a gauge with two parts.',
    ],
    dos: [
      'Keep to about five slices. Group the small ones as Other.',
      'Order the slices from largest to smallest.',
    ],
    donts: [
      "Don't compare two pies side by side. Use bars.",
      "Don't use it for parts that overlap or don't add up.",
    ],
    states: [
      'hovered shows the tooltip for one slice. The arrow keys show the same.',
      'A hidden slice has `isHidden` on its legend item. The others grow to fill the circle.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with each value and its share.',
      'Slices are told apart by color alone. When that matters, turn on `showLabels`.',
      '`centerLabel` is not read by screen readers. Put what it says in `description`.',
    ],
    props: [
      'data',
      'isDonut',
      'thickness',
      'centerLabel',
      'paddingAngle',
      'startAngle',
      'endAngle',
      'showLabels',
      'labelsType',
      'labelsPosition',
      'strokeWidth',
    ],
  },
});
