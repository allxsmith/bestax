import { ChoroplethChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
// Natural Earth's outlines, in the public domain; the docs site serves the same files
import usStates from '../../docs/static/geo/us-states.json';
import world from '../../docs/static/geo/world.json';
import { scaled, point, prep, same, H, W } from '../specs/_charts';
// made-up numbers, the same each time
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const a = seeded(11),
  b = seeded(5),
  c = seeded(3);
const signups = usStates.features
  .filter(s => !['AK', 'ND', 'VT'].includes(s.id))
  .map(s => ({ state: s.id, value: Math.round(a() * 90 + 5) }));
const change = usStates.features.map(s => ({
  state: s.id,
  value: Math.round(b() * 60 - 30),
}));
const online = world.features
  .filter(f => f.id !== 'ATA')
  .map(s => ({ state: s.id, value: Math.round(c() * 70 + 25) }));
const base = {
  label: 'Sign-ups by state',
  showLabel: true,
  shapes: usStates,
  data: signups,
  dataKey: { region: 'state', value: 'value' },
  shapeKey: { name: 'properties.name' },
  projection: 'albersUsa' as const,
  regionLabel: 'State',
  valueLabel: 'Sign-ups',
  height: H,
};
const diverging = {
  label: 'Change in sign-ups',
  data: change,
  colorScale: 'diverging' as const,
  domain: [-30, 30] as [number, number],
  valueLabel: 'Change',
  unit: '%',
};
const lands = {
  ...world,
  features: world.features.filter(f => f.id !== 'ATA'),
}; // no one lives in Antarctica
const maps = {
  label: 'People online by country',
  shapes: lands,
  data: online,
  regionLabel: 'Country',
  valueLabel: 'Online',
  unit: '%',
  domain: [0, 100] as [number, number],
};
const tile = (id: string, x: number, y: number, w: number, h: number) => ({
  type: 'Feature',
  id,
  properties: { name: id },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [x, y],
        [x, y + h],
        [x + w, y + h],
        [x + w, y],
        [x, y],
      ],
    ],
  },
});
const town = {
  type: 'FeatureCollection',
  features: [
    tile('Harbor', 0, 0, 3, 2),
    tile('Old Town', 3, 0, 2, 2),
    tile('Hillside', 0, 2, 2, 2),
    tile('Market', 2, 2, 3, 1),
    tile('Parkview', 2, 3, 3, 1),
  ],
};
const LOOKS: Record<string, object> = {
  equalEarth: { ...maps, projection: 'equalEarth' },
  mercator: { ...maps, projection: 'mercator' },
  highColor: { highColor: 'link' },
};
export default kit({
  name: 'ChoroplethChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/ChoroplethChart',
      of: ChoroplethChart,
      ...scaled,
      when: p => same(signups, change)(p) && !p.highColor,
      axes: {
        colorScale: ['sequential', 'diverging'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        colorScale: p.colorScale ?? 'sequential',
        state: 'default',
      }),
      render: v => (
        <ChoroplethChart
          {...base}
          {...(v.colorScale === 'diverging' ? diverging : {})}
        />
      ),
      act: async (h, v) => {
        if (v.state === 'hovered')
          await point(h, '.chart-region[aria-label^="Colorado"]');
        prep(h);
      },
    },
    {
      name: 'Charts/ChoroplethChart/Features',
      ...scaled,
      description:
        'Other maps. `equalEarth` and `mercator` are values of `projection`, on a world map.',
      axes: { feature: Object.keys(LOOKS) },
      render: v => <ChoroplethChart {...base} {...LOOKS[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'States with no number are grey, and the legend says so.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Sign-ups by state
            </Title>
            <ChoroplethChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'A map of your own',
      note: 'The shapes can be a floor plan or the districts of a town. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <ChoroplethChart
            label="Bikes in each district"
            showLabel
            showTable
            shapes={town}
            projection="identity"
            highColor="success"
            height={220}
            dataKey={{ region: 'area', value: 'bikes' }}
            regionLabel="District"
            valueLabel="Bikes"
            data={[
              ['Harbor', 42],
              ['Old Town', 65],
              ['Hillside', 18],
              ['Market', 51],
              ['Parkview', 27],
            ].map(([area, bikes]) => ({ area, bikes }))}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary: 'A map that colors each region by its value.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'region',
        'One shape for each place, in a layer with its name. A region with no value is grey.',
      ],
      [
        'legend',
        'A ScaleLegend part that says what the colors mean, in the `legend` slot.',
      ],
      [
        'tooltip',
        'Shown in the hovered variant, next to a ring around the region.',
      ],
    ],
    usage: [
      'Use it when where something happens matters.',
      'Color rates or shares, not totals. A big place has a big total.',
      'Any shapes work: countries, states, districts or a floor plan.',
    ],
    dos: [
      'Say what grey means in the legend.',
      'Use `equalEarth` for the world, so areas compare fairly.',
    ],
    donts: [
      "Don't use a map when place has nothing to do with the story. Use bars.",
      "Don't use `mercator` to compare areas. It stretches the far north and south.",
    ],
    states: [
      'hovered shows the tooltip and a ring around one region. The keyboard shows the same.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Each region is read with its name and value, such as "Ohio: 12", or "Utah: No data".',
      'Every chart carries a data table for screen readers, with the value of each region.',
      'The map is one tab stop. The arrow keys move through the regions in the order of the table, and Escape hides the tooltip.',
    ],
    props: [
      'shapes',
      'data',
      'dataKey',
      'shapeKey',
      'projection',
      'colorScale',
      'highColor',
      'lowColor',
      'domain',
      'hasLegend',
      'regionLabel',
      'valueLabel',
    ],
  },
});
