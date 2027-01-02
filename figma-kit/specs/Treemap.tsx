import { Treemap } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { bare, focus, point, prep, same, H, W } from '../specs/_charts';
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
  height: H,
};
const LOOKS: Record<string, object> = {
  withoutLabels: { showLabels: false },
  tileAspectRatio: { tileAspectRatio: 1 },
  openGroup: { type: 'nest' },
};
const TILES = '.recharts-surface rect[data-recharts-item-index]';
export default kit({
  name: 'Treemap',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/Treemap',
      of: Treemap,
      ...bare,
      when: p =>
        same(budget)(p) &&
        p.type !== 'nest' &&
        p.showLabels !== false &&
        !p.tileAspectRatio,
      axes: { state: ['default', 'hovered'] },
      toVariant: () => ({ state: 'default' }),
      render: () => <Treemap {...base} />,
      act: async (h, v) => {
        if (v.state === 'hovered') await point(h, TILES, 1);
        prep(h);
      },
    },
    {
      name: 'Charts/Treemap/Nest',
      of: Treemap,
      ...bare,
      when: p => same(budget)(p) && p.type === 'nest',
      description:
        'A treemap that shows one level at a time: `type="nest"`. A breadcrumb above the tiles says which group is open and goes back.',
      axes: { state: ['default', 'hovered', 'focused', 'open'] },
      toVariant: () => ({ state: 'default' }),
      render: () => <Treemap {...base} type="nest" />,
      act: async (h, v) => {
        if (v.state === 'hovered') await point(h, TILES, 0);
        if (v.state === 'focused') await focus(h, '.chart-plot g[role=button]');
        if (v.state === 'open') {
          h.querySelector('.chart-plot g[role=button]')!.dispatchEvent(
            new MouseEvent('click', { bubbles: true })
          );
          await new Promise(f => setTimeout(f, 1500));
        }
        prep(h);
      },
    },
    {
      name: 'Charts/Treemap/Features',
      ...bare,
      description:
        'Other looks. `withoutLabels` is `showLabels` off. `tileAspectRatio` is 1 here, which keeps the tiles near square.',
      axes: { feature: ['withoutLabels', 'tileAspectRatio'] },
      render: v => <Treemap {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Tiles of one group share a color and sit together.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Monthly budget
            </Title>
            <Treemap {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'What fills a disk',
      note: 'One level, with a tile for each kind of file. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <Treemap
            label="Storage by file type"
            showLabel
            showTable
            unit=" GB"
            height={200}
            data={[
              { name: 'Video', value: 210, color: 'link' },
              { name: 'Photos', value: 96, color: 'info' },
              { name: 'Apps', value: 64, color: 'success' },
              { name: 'Documents', value: 22, color: 'warning' },
              { name: 'Other', value: 12, color: 'grey-light' },
            ]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows the parts of a whole as tiles. Groups of parts sit together in one color.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      ['tile', 'One for each part, as large as its share.'],
      ['names', 'In the tiles, where they fit.'],
      [
        'breadcrumb',
        'In a nest treemap, above the tiles. It says which group is open and goes back.',
      ],
      [
        'tooltip',
        'Shown in the hovered variant, with the path, the value and its share.',
      ],
    ],
    usage: [
      'Use it when there are too many parts for a pie, or when parts have parts.',
      'A flat treemap shows the whole tree at once. A nest treemap shows one level, and a group opens when it is pressed.',
    ],
    dos: [
      'Keep the tree to two or three levels.',
      'Show the data table nearby when people need the names of small tiles.',
    ],
    donts: [
      "Don't use it to compare sizes that are close. Use bars.",
      "Don't use it for values below zero.",
    ],
    states: [
      'hovered shows the tooltip for one tile. It follows the pointer only.',
      'focused is a group in a nest treemap reached with the keyboard. It has a ring inside its tile.',
      'open is a nest treemap inside one of its groups.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with the path, value and share of each part.',
      'A flat treemap is not a tab stop. In a nest treemap each group is a button, and the breadcrumb takes the focus when one opens.',
      'A name that does not fit its tile is left off. The data table names every part.',
    ],
    props: ['data', 'type', 'tileAspectRatio', 'showLabels'],
  },
});
