import { Heatmap } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import {
  scaled,
  focus,
  hovered,
  open,
  prep,
  same,
  H,
  W,
} from '../specs/_charts';
// made-up visits and correlations
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  HOURS = ['8', '10', '12', '14', '16', '18'],
  SEEN = [
    [12, 48, 76, 64, 52, 30],
    [18, 55, 88, 71, 60, 34],
    [15, 62, 95, 80, 66, 41],
    [20, 58, 84, 77, 57, 38],
    [10, 44, 70, 52, 35, 22],
  ];
const visits = DAYS.flatMap((day, i) =>
  HOURS.map((hour, k) => ({ Day: day, Hour: hour, value: SEEN[i][k] }))
);
const KINDS = ['Stocks', 'Bonds', 'Gold', 'Cash'],
  R = [
    [1, -0.3, 0.1, 0],
    [-0.3, 1, 0.4, 0.2],
    [0.1, 0.4, 1, -0.6],
    [0, 0.2, -0.6, 1],
  ];
const pairs = KINDS.flatMap((row, i) =>
  KINDS.map((column, k) => ({ Asset: row, With: column, r: R[i][k] }))
);
const base = {
  label: 'Visits by day and hour',
  showLabel: true,
  data: visits,
  dataKey: { x: 'Hour', y: 'Day', value: 'value' },
  valueLabel: 'Visits',
  height: H,
};
const corr = {
  label: 'How the prices move together',
  showLabel: true,
  data: pairs,
  dataKey: { x: 'With', y: 'Asset', value: 'r' },
  colorScale: 'diverging' as const,
  domain: [-1, 1] as [number, number],
  valueLabel: 'Correlation',
  height: H,
};
const LOOKS: Record<string, object> = {
  highColor: { highColor: 'success' },
  withoutAxes: { hasXAxis: false, hasYAxis: false },
  noData: {
    xCategories: HOURS,
    data: visits.filter((_, i) => ![3, 9, 16, 22].includes(i)),
  },
  axisLabels: { xAxisLabel: 'Hour', yAxisLabel: 'Day' },
};
export default kit({
  name: 'Heatmap',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/Heatmap',
      of: Heatmap,
      ...scaled,
      when: p =>
        same(visits, pairs)(p) &&
        !p.highColor &&
        p.hasXAxis !== false &&
        !p.xAxisLabel,
      axes: {
        colorScale: ['sequential', 'diverging'],
        showLabels: ['false', 'true'],
        state: ['default', 'hovered', 'focused'],
      },
      toVariant: p => ({
        colorScale: p.colorScale ?? 'sequential',
        showLabels: String(!!p.showLabels),
        ...hovered(p),
      }),
      render: v => (
        <Heatmap
          {...(v.colorScale === 'diverging' ? corr : base)}
          showLabels={v.showLabels === 'true'}
          {...open(v.state === 'hovered', v.colorScale === 'diverging' ? 5 : 8)}
        />
      ),
      act: async (h, v) => {
        if (v.state === 'focused')
          await focus(
            h,
            '.chart-plot svg.recharts-surface',
            0,
            'ArrowRight',
            'ArrowDown'
          );
        prep(h);
      },
    },
    {
      name: 'Charts/Heatmap/Features',
      ...scaled,
      description:
        'Other looks. `noData` leaves some cells without a value: they are hatched, and the legend says what that means. `axisLabels` names both axes.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <Heatmap {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'The darkest cells are the busy hours.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              When people visit
            </Title>
            <Heatmap {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'Deploys by week',
      note: 'Another color for the high end. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <Heatmap
            label="Deploys by week"
            showLabel
            height={180}
            highColor="link"
            valueLabel="Deploys"
            dataKey={{ x: 'month', y: 'week', value: 'n' }}
            data={[
              'Jan',
              'Feb',
              'Mar',
              'Apr',
              'May',
              'Jun',
              'Jul',
              'Aug',
            ].flatMap((month, i) =>
              [1, 2, 3, 4].map(k => ({
                month,
                week: `Week ${k}`,
                n: (i * 5 + k * 7 + ((i * k) % 4) * 3) % 19,
              }))
            )}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows a value for every pair of two categories, as the color of a cell.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['cell', 'One for each pair. A cell with no value is hatched.'],
      ['ticks', 'The categories on both axes, each an AxisTick part.'],
      ['value labels', 'In the cells, with `showLabels`.'],
      [
        'legend',
        'A ScaleLegend part that says what the colors mean, in the `legend` slot.',
      ],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      'Use it to find patterns in a grid, such as busy hours or things that move together.',
      'Use the sequential scale for amounts that start at zero or a low end.',
      'Use the diverging scale when the middle means something, such as no change.',
    ],
    dos: [
      'Keep the categories in an order people know, such as days of the week.',
      'Turn on `showLabels` when people need the numbers and the grid is small.',
    ],
    donts: [
      "Don't hide the legend unless the values are written in the cells.",
      "Don't use a diverging scale when there is no real middle.",
    ],
    states: [
      'hovered shows the tooltip for one cell.',
      'focused is the chart used with the keyboard: the cell has a ring in two colors, so it shows on any cell, and the tooltip is open.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with the value of each cell.',
      'The drawing is one tab stop. The arrow keys move a cell the way they point, and Escape hides the tooltip.',
      'The legend is only a key to the colors, so screen readers skip it.',
    ],
    props: [
      'data',
      'dataKey',
      'xCategories',
      'yCategories',
      'colorScale',
      'highColor',
      'lowColor',
      'domain',
      'showLabels',
      'hasLegend',
      'hasXAxis',
      'hasYAxis',
      'xAxisLabel',
      'yAxisLabel',
      'valueLabel',
    ],
  },
});
