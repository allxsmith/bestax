import { Sankey } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { bare, point, prep, same, H, W } from '../specs/_charts';
const energy = {
  nodes: [
    { name: 'Solar', color: 'warning' },
    { name: 'Wind', color: 'info' },
    { name: 'Gas', color: 'danger' },
    { name: 'Grid', color: 'link' },
    { name: 'Homes', color: 'success' },
    { name: 'Industry', color: 'primary' },
    { name: 'Losses', color: 'grey' },
  ],
  links: [
    [0, 3, 120],
    [1, 3, 180],
    [2, 3, 260],
    [3, 4, 230],
    [3, 5, 270],
    [3, 6, 60],
  ].map(([source, target, value]) => ({ source, target, value })),
};
const base = {
  label: 'Electricity, from source to use',
  showLabel: true,
  data: energy,
  unit: ' TWh',
  height: H,
};
const LOOKS: Record<string, object> = {
  nodeWidth: { nodeWidth: 24, nodePadding: 24 },
  linkCurvature: { linkCurvature: 0 },
  linkOpacity: { linkOpacity: 0.8 },
};
export default kit({
  name: 'Sankey',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/Sankey',
      of: Sankey,
      ...bare,
      when: p =>
        same(energy)(p) &&
        !p.nodeWidth &&
        p.linkCurvature === undefined &&
        p.linkOpacity === undefined,
      axes: { showLabels: ['true', 'false'], state: ['default', 'hovered'] },
      toVariant: p => ({
        showLabels: String(p.showLabels ?? true),
        state: 'default',
      }),
      render: v => <Sankey {...base} showLabels={v.showLabels === 'true'} />,
      act: async (h, v) => {
        if (v.state === 'hovered') await point(h, '.recharts-sankey-link', 1);
        prep(h);
      },
    },
    {
      name: 'Charts/Sankey/Features',
      ...bare,
      description:
        'Other looks, each named by the prop that makes it. `linkCurvature` is 0 here, which makes the links straight.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <Sankey {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'Follow a color from left to right to see where it goes.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Electricity, from source to use
            </Title>
            <Sankey {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'A path through a site',
      note: 'Four steps in one chart. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <Sankey
            label="Visits, from source to sign-up"
            showLabel
            height={240}
            data={{
              nodes: [
                'Search',
                'Social',
                'Home',
                'Pricing',
                'Docs',
                'Sign-up',
                'Left',
              ].map(name => ({ name })),
              links: [
                [0, 2, 5400],
                [1, 2, 2100],
                [2, 3, 3200],
                [2, 4, 2800],
                [2, 6, 1500],
                [3, 5, 900],
                [3, 6, 2300],
                [4, 5, 600],
                [4, 6, 2200],
              ].map(([source, target, value]) => ({ source, target, value })),
            }}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows how an amount splits and joins as it flows from one place to the next.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'node',
        'A bar for each place, as tall as the amount that runs through it.',
      ],
      [
        'link',
        'A band between two nodes, as wide as its amount, in the color of the node it leaves.',
      ],
      [
        'names',
        'Beside the nodes, over a halo of the page color, so they read on top of a link.',
      ],
      ['tooltip', 'Shown in the hovered variant.'],
    ],
    usage: [
      'Use it for money, energy or people that move between steps.',
      'The flow reads from left to right.',
    ],
    dos: [
      'Keep to about ten nodes.',
      'Give the nodes colors that mean something, since their links take them.',
    ],
    donts: [
      "Don't use it for flows that go back to an earlier step.",
      "Don't turn the names off unless the names are close by.",
    ],
    states: [
      'hovered shows the tooltip for one link. It follows the pointer only.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with a row for each flow.',
      'The drawing is not a tab stop. The data table holds every number the link tooltips show.',
    ],
    props: [
      'data',
      'nodeWidth',
      'nodePadding',
      'linkCurvature',
      'linkOpacity',
      'showLabels',
    ],
  },
});
