import { RadialBarChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const goals = [
  { name: 'Stand', value: 9 * 8 },
  { name: 'Exercise', value: 58 },
  { name: 'Move', value: 86 },
];
const base = {
  label: 'Goals reached today',
  showLabel: true,
  data: goals,
  max: 100,
  unit: '%',
  hasLegend: true,
  height: H,
};
const LOOKS: Record<string, object> = {
  barSize: { barSize: 12 },
  halfCircle: { startAngle: 180, endAngle: 0 },
  cornerRadius: { radialBarProps: { cornerRadius: 8 } },
};
export default kit({
  name: 'RadialBarChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/RadialBarChart',
      of: RadialBarChart,
      ...chart,
      when: p =>
        same(goals)(p) &&
        (p.startAngle ?? 90) === 90 &&
        !p.barSize &&
        !p.radialBarProps,
      axes: {
        hasBackground: ['true', 'false'],
        showLabels: ['false', 'true'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        hasBackground: String(p.hasBackground ?? true),
        showLabels: String(!!p.showLabels),
        ...hovered(p),
      }),
      render: v => (
        <RadialBarChart
          {...base}
          hasBackground={v.hasBackground === 'true'}
          showLabels={v.showLabels === 'true'}
          {...open(v.state === 'hovered', 1)}
        />
      ),
    },
    {
      name: 'Charts/RadialBarChart/Features',
      ...chart,
      description:
        'Other looks. `halfCircle` sets `startAngle` to 180 and `endAngle` to 0. `cornerRadius` rounds the ends through `radialBarProps`.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <RadialBarChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Each ring is one goal. The track shows what is left.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Today
            </Title>
            <RadialBarChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'A gauge',
      note: 'One ring over half a circle, with your own number in the middle. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W, position: 'relative' }}>
          <RadialBarChart
            label="Disk space used"
            showLabel
            hasLegend
            height={150}
            max={100}
            unit="%"
            startAngle={180}
            endAngle={0}
            barSize={24}
            chartProps={{ cy: '95%', innerRadius: '140%', outerRadius: '180%' }}
            data={[{ name: 'Used', value: 72, color: 'success' }]}
          />
          <div
            data-kit-name="number"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 44,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <Title size="3" mb="0">
              72%
            </Title>
          </div>
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows how far a few values are toward a goal. Each one fills a ring.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['ring', 'One for each value, from the inside out.'],
      ['track', 'The full ring behind it. It stands for `max`.'],
      ['value labels', 'At the start of each ring, with `showLabels`.'],
      [
        'legend',
        'A LegendItem for each ring, in the `legend` slot, from the innermost out.',
      ],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      'Use it for progress toward a goal, with two to five values.',
      'Set `max` to what a full ring means. Left out, the largest value fills its ring.',
      'For one value with a number in the middle, RingProgress is simpler.',
    ],
    dos: [
      'Keep the track on, so people see what is left.',
      'Say what a full ring means.',
    ],
    donts: [
      "Don't compare the lengths of rings. An outer ring is longer for the same value. Use bars for that.",
    ],
    states: [
      'hovered shows the tooltip for one ring. The arrow keys show the same.',
      'A hidden ring has `isHidden` on its legend item, and it is gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with each value and how much of `max` it fills.',
      'The drawing does not name the rings. They are told apart by order and color, and the legend lists them.',
    ],
    props: [
      'data',
      'max',
      'barSize',
      'startAngle',
      'endAngle',
      'hasBackground',
      'showLabels',
    ],
  },
});
