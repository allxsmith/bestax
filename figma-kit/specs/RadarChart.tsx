import { RadarChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
const skills = [
  ['Design', 80, 55],
  ['Research', 65, 70],
  ['Writing', 50, 85],
  ['Code', 70, 45],
  ['Testing', 60, 75],
  ['Planning', 85, 60],
].map(([skill, ana, ben]) => ({ skill, ana, ben }));
const base = {
  label: 'Skills by team',
  showLabel: true,
  data: skills,
  dataKey: 'skill',
  series: [
    { name: 'ana', label: 'Web team' },
    { name: 'ben', label: 'App team' },
  ],
  hasLegend: true,
  height: H,
};
const LOOKS: Record<string, object> = {
  fillOpacity: { fillOpacity: 0 },
  strokeDasharray: {
    fillOpacity: 0,
    series: [base.series[0], { ...base.series[1], strokeDasharray: '6 4' }],
  },
  hasRadiusAxis: { hasRadiusAxis: true },
  showLabels: { series: base.series.slice(0, 1), showLabels: true },
};
export default kit({
  name: 'RadarChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/RadarChart',
      of: RadarChart,
      ...chart,
      when: same(skills),
      axes: {
        grid: ['polygon', 'circle', 'none'],
        hasDots: ['false', 'true'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        grid: p.grid ?? 'polygon',
        hasDots: String(!!p.hasDots),
        ...hovered(p),
      }),
      render: v => (
        <RadarChart
          {...base}
          grid={v.grid as 'circle'}
          hasDots={v.hasDots === 'true'}
          {...open(v.state === 'hovered', 1)}
        />
      ),
    },
    {
      name: 'Charts/RadarChart/Features',
      ...chart,
      description:
        'Other looks, each named by the prop that makes it. `fillOpacity` is 0 here, which leaves the outlines.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <RadarChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Two shapes over each other show where the teams differ.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Skills by team
            </Title>
            <RadarChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'One profile',
      note: 'With one series the legend can go. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <RadarChart
            label="Coffee tasting notes"
            showLabel
            hasDots
            grid="circle"
            height={260}
            dataKey="note"
            data={[
              ['Sweet', 7],
              ['Acid', 5],
              ['Body', 8],
              ['Bitter', 3],
              ['Aroma', 9],
            ].map(([note, score]) => ({ note, score }))}
            series={[{ name: 'score', label: 'Score', color: 'warning' }]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Compares a few things across several measures at once. Each one is a shape around a center.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['grid', 'Rings and spokes. The rings are polygons, circles or nothing.'],
      ['shape', 'One for each series: an outline and a tint.'],
      ['categories', 'Text around the grid, one for each spoke.'],
      ['legend', 'A LegendItem for each series, in the `legend` slot.'],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      'Use it for a profile: five to eight measures on the same scale.',
      'It shows shape and balance well, and exact values badly.',
    ],
    dos: [
      'Give every spoke the same scale.',
      'Keep the order of the spokes the same between charts.',
    ],
    donts: [
      "Don't draw more than three shapes. They cover each other.",
      "Don't read the size of the area as a total. It changes with the order of the spokes.",
    ],
    states: [
      'hovered shows the tooltip for one category and a dot on each shape. The arrow keys show the same.',
      'A hidden series has `isHidden` on its legend item, and its shape is gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers. `showTable` shows it on screen too.',
      'The drawing is one tab stop. The left and right arrow keys move around the categories.',
      'Shapes are told apart by color alone. When that matters, dash one and say so in its label.',
    ],
    props: [
      'data',
      'dataKey',
      'series',
      'grid',
      'hasAngleAxis',
      'hasRadiusAxis',
      'hasDots',
      'fillOpacity',
      'showLabels',
    ],
  },
});
