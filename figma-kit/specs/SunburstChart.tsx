import { SunburstChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { bare, point, prep, same, W } from '../specs/_charts';
const budget = [
  {
    name: 'Housing',
    children: [
      { name: 'Rent', value: 1400 },
      { name: 'Utilities', value: 180 },
      { name: 'Insurance', value: 60 },
    ],
  },
  {
    name: 'Food',
    children: [
      { name: 'Groceries', value: 520 },
      { name: 'Dining out', value: 240 },
    ],
  },
  {
    name: 'Transport',
    children: [
      { name: 'Car', value: 310 },
      { name: 'Transit', value: 90 },
    ],
  },
  { name: 'Savings', value: 600 },
];
const base = {
  label: 'Monthly budget',
  showLabel: true,
  data: budget,
  height: 320,
};
const LOOKS: Record<string, object> = {
  innerRadius: { innerRadius: 0 },
  halfCircle: { startAngle: 180, endAngle: 0 },
  threeLevels: {
    label: 'Sales by region',
    data: [
      {
        name: 'Americas',
        children: [
          {
            name: 'North',
            children: [
              { name: 'US', value: 420 },
              { name: 'Canada', value: 90 },
            ],
          },
          { name: 'South', children: [{ name: 'Brazil', value: 140 }] },
        ],
      },
      {
        name: 'Europe',
        children: [
          { name: 'West', children: [{ name: 'France', value: 160 }] },
          { name: 'North', children: [{ name: 'Sweden', value: 70 }] },
        ],
      },
      { name: 'Asia', children: [{ name: 'Japan', value: 210 }] },
    ],
  },
};
export default kit({
  name: 'SunburstChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/SunburstChart',
      of: SunburstChart,
      ...bare,
      when: p =>
        same(budget)(p) &&
        p.innerRadius === undefined &&
        (p.startAngle ?? 90) === 90,
      axes: { showLabels: ['true', 'false'], state: ['default', 'hovered'] },
      toVariant: p => ({
        showLabels: String(p.showLabels ?? true),
        state: 'default',
      }),
      render: v => (
        <SunburstChart {...base} showLabels={v.showLabels === 'true'} />
      ),
      act: async (h, v) => {
        if (v.state === 'hovered') await point(h, '.recharts-sector', 1);
        prep(h);
      },
    },
    {
      name: 'Charts/SunburstChart/Features',
      ...bare,
      description:
        'Other looks. `innerRadius` is 0 here, which closes the hole. `halfCircle` sets `startAngle` to 180 and `endAngle` to 0.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <SunburstChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'The inner ring is the groups. The outer ring is what they are made of.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Monthly budget
            </Title>
            <SunburstChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'With its numbers',
      note: 'The data table names every part, also the ones too small for a name. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <SunburstChart
            label="Hours by project"
            showLabel
            showTable
            unit=" h"
            height={280}
            data={[
              {
                name: 'Website',
                color: 'link',
                children: [
                  { name: 'Design', value: 34 },
                  { name: 'Build', value: 52 },
                ],
              },
              {
                name: 'App',
                color: 'success',
                children: [
                  { name: 'Build', value: 61 },
                  { name: 'Tests', value: 23 },
                ],
              },
              { name: 'Support', color: 'warning', value: 30 },
            ]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows the parts of a whole and the parts of those parts, as rings around a center.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['inner ring', 'The top level, one color for each group.'],
      ['outer rings', 'The parts of each group, next to it.'],
      ['names', 'On the sectors, where they fit.'],
      [
        'tooltip',
        'Shown in the hovered variant, with the path, the value and its share.',
      ],
    ],
    usage: [
      'Use it for a small tree where the levels matter.',
      'A Treemap uses the space better when there are many parts.',
    ],
    dos: [
      'Keep to two or three levels.',
      'Show the data table nearby, since small sectors have no name.',
    ],
    donts: [
      "Don't compare sectors in different rings. An outer one is larger for the same share.",
      "Don't use it for one level. That is a PieChart.",
    ],
    states: [
      'hovered shows the tooltip for one sector. It follows the pointer only.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with the path, value and share of each part.',
      'The chart is not a tab stop. The data table holds every number the tooltips show.',
      'A name that does not fit its sector is left off. The data table names every part.',
    ],
    props: [
      'data',
      'innerRadius',
      'outerRadius',
      'startAngle',
      'endAngle',
      'showLabels',
    ],
  },
});
