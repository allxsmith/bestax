import { FunnelChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const signups = [
  { name: 'Visited', value: 4800 },
  { name: 'Signed up', value: 2600 },
  { name: 'Confirmed', value: 1900 },
  { name: 'Subscribed', value: 900 },
];
const base = {
  label: 'From visit to subscription',
  showLabel: true,
  data: signups,
  hasLegend: true,
  height: H,
};
const LOOKS: Record<string, object> = {
  withoutLabels: { showLabels: false },
  lastShapeType: { funnelProps: { lastShapeType: 'rectangle' } },
};
export default kit({
  name: 'FunnelChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/FunnelChart',
      of: FunnelChart,
      ...chart,
      when: p => same(signups)(p) && p.showLabels !== false && !p.funnelProps,
      axes: {
        labelsPosition: ['inside', 'right', 'left'],
        isReversed: ['false', 'true'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        labelsPosition: p.labelsPosition ?? 'inside',
        isReversed: String(!!p.isReversed),
        ...hovered(p),
      }),
      render: v => (
        <FunnelChart
          {...base}
          labelsPosition={v.labelsPosition as 'left'}
          isReversed={v.isReversed === 'true'}
          {...open(v.state === 'hovered', 1)}
        />
      ),
    },
    {
      name: 'Charts/FunnelChart/Features',
      ...chart,
      description:
        'Other looks. `withoutLabels` is `showLabels` off. `lastShapeType` draws the last stage as a rectangle, through `funnelProps`.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <FunnelChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'The legend names the stages in order, from the top.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Sign-ups this month
            </Title>
            <FunnelChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'With its numbers',
      note: 'The data table names each stage and its share of the first. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <FunnelChart
            label="Job applications"
            showLabel
            showTable
            height={200}
            data={[
              { name: 'Applied', value: 240 },
              { name: 'Screened', value: 120 },
              { name: 'Interviewed', value: 45 },
              { name: 'Hired', value: 20 },
            ]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary: 'Shows how many are left after each step of a process.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'stage',
        'One shape for each step, as wide as its value at the top edge.',
      ],
      ['value labels', 'On each stage, or to its left or right.'],
      [
        'legend',
        'A LegendItem for each stage, in the `legend` slot. It is off unless you ask for it, and the drawing does not name the stages.',
      ],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      'Use it when every step is a part of the one before.',
      'Turn the legend on, or show the data table. Without them nothing names the stages.',
      'Put the labels on the side when the last stages are too narrow for them.',
    ],
    dos: [
      'Keep to three to six stages.',
      'Name each stage for what people did.',
    ],
    donts: [
      "Don't use it for steps people can skip or repeat.",
      "Don't reverse it unless the process builds up.",
    ],
    states: [
      'hovered shows the tooltip for one stage. The arrow keys show the same.',
      'A hidden stage has `isHidden` on its legend item, and it is gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with each value and its share of the first stage.',
      'The drawing does not name the stages. They are told apart by order and color, and the legend lists them.',
    ],
    props: ['data', 'showLabels', 'labelsPosition', 'isReversed'],
  },
});
