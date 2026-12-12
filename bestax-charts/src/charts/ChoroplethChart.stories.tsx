import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { ChoroplethChart, type GeoFeatureCollection } from './ChoroplethChart';
import type { ChartSize } from '../types';
// Natural Earth's state and country outlines, in the public domain
// (naturalearthdata.com), cut down to an id and a name each. The docs site
// serves the same files.
import usStates from '../../../docs/static/geo/us-states.json';
import world from '../../../docs/static/geo/world.json';

/** A few lines of seeded noise, so the made-up data is the same each time. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// Made-up signups for each state, in thousands, with three states unreported.
const random = seeded(11);
const UNREPORTED = new Set(['AK', 'ND', 'VT']);
const signups = usStates.features
  .filter(state => !UNREPORTED.has(state.id))
  .map(state => ({ state: state.id, signups: Math.round(random() * 90 + 5) }));

// Made-up change in signups from last year, in percent, from -30 to 30.
const change = usStates.features.map(state => ({
  state: state.id,
  change: Math.round(random() * 60 - 30),
}));

// Made-up internet use in each country, as a share of its people.
const internet = world.features.map(country => ({
  country: country.id,
  share: Math.round(random() * 70 + 25),
}));

// Five made-up districts of a made-up town, laid out on a flat grid.
const district = (id: string, x: number, y: number, w: number, h: number) => ({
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
/**
 * The width as the chart takes it. The width control is a text box, so a
 * width typed in pixels comes as text, such as `'480'`, which CSS takes as
 * no width at all: it's passed on as the number it says, and a percentage
 * as it's written.
 */
const widthOf = (width: ChartSize | undefined) =>
  typeof width === 'string' && !width.endsWith('%') ? Number(width) : width;

const town: GeoFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    district('Harbor', 0, 0, 3, 2),
    district('Old Town', 3, 0, 2, 2),
    district('Hillside', 0, 2, 2, 2),
    district('Market', 2, 2, 3, 1),
    district('Parkview', 2, 3, 3, 1),
  ],
};

const meta: Meta<typeof ChoroplethChart> = {
  title: 'Charts/ChoroplethChart',
  component: ChoroplethChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A map whose regions are colored by value, from the GeoJSON shapes your app passes in, on a sequential or diverging scale mixed from Bulma colors. A figure named by its label, with a legend of the scale, a tooltip in a Bulma box, each region named by its name and value, arrow keys that move from region to region, and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Signups by state',
    shapes: usStates,
    shapeKey: { name: 'properties.name' },
    projection: 'albersUsa',
    data: signups,
    dataKey: { region: 'state', value: 'signups' },
    regionLabel: 'State',
    valueLabel: 'Signups',
    unit: 'k',
    height: 360,
  },
  render: ({ width, ...args }) => (
    <ChoroplethChart {...args} width={widthOf(width)} />
  ),
  argTypes: {
    label: {
      control: 'text',
      description: 'What the chart shows; names it and captions its table',
    },
    description: {
      control: 'text',
      description: 'A sentence on what the chart says, read with its name',
    },
    showLabel: {
      control: 'boolean',
      description: 'Shows the label above the chart',
    },
    showTable: {
      control: 'boolean',
      description: 'Shows the data table below the chart',
    },
    shapes: {
      control: false,
      description: 'The map’s shapes, as a GeoJSON FeatureCollection',
    },
    data: {
      control: false,
      description: 'The values: one row per region, with its region and value',
    },
    dataKey: {
      control: false,
      description: 'The keys of each row that hold its region and value',
    },
    shapeKey: {
      control: false,
      description: 'The keys of each shape that hold its region and name',
    },
    projection: {
      control: 'select',
      options: [
        'equalEarth',
        'naturalEarth',
        'mercator',
        'equirectangular',
        'albersUsa',
        'identity',
      ],
      description: 'How the round earth is laid flat',
    },
    colorScale: {
      control: 'inline-radio',
      options: ['sequential', 'diverging'],
      description: 'Colors that run one way, or out from a middle',
    },
    highColor: {
      control: 'text',
      description: 'The color of the scale’s high end',
    },
    lowColor: {
      control: 'text',
      description: 'The color of the scale’s low end',
    },
    domain: {
      control: false,
      description: 'The values at the scale’s ends, and its middle',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows the legend of the color scale',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    regionLabel: {
      control: 'text',
      description: 'What the regions are: heads the table’s first column',
    },
    valueLabel: {
      control: 'text',
      description: 'What the values are: titles the legend, heads the tooltip',
    },
    labels: {
      control: false,
      description: 'The text the chart writes itself, to translate',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the region’s name and value under the pointer',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value in the tooltip, table, legend and names',
    },
    unit: { control: 'text', description: 'Written after every value' },
    width: {
      control: 'text',
      description: 'Width in pixels, or a percentage of the container',
    },
    height: {
      control: 'number',
      description: 'The most height the map takes, in pixels',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes to apply',
    },
  },
};

export default meta;
type Story = StoryObj<typeof ChoroplethChart>;

/** The regions drawn, in the keyboard's order. */
const drawnRegions = (canvasElement: HTMLElement) =>
  canvasElement.querySelectorAll<SVGPathElement>('path.chart-region');

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Signups by state' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Signups by state' });
    // A row per state and the District of Columbia, and the heading row.
    await expect(within(table).getAllByRole('row')).toHaveLength(52);
    const regions = drawnRegions(canvasElement);
    await expect(regions).toHaveLength(51);
    await expect(
      canvas.getByRole('img', { name: 'Alaska: No data' })
    ).toBeInTheDocument();
    const ohio = canvas.getByRole('img', { name: /^Ohio: \d+k$/ });
    await userEvent.hover(ohio);
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        /^OhioSignups\d+k$/
      )
    );
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const regions = drawnRegions(canvasElement);
    await userEvent.tab();
    await expect(regions[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(regions[1]).toHaveFocus();
    // The data's order: Alabama, then Arizona, since Alaska is unreported.
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        /^ArizonaSignups\d+k$/
      )
    );
    await userEvent.keyboard('{End}');
    await expect(regions[regions.length - 1]).toHaveFocus();
  },
};

export const World: Story = {
  args: {
    label: 'Internet use by country',
    shapes: world,
    projection: 'equalEarth',
    data: internet,
    dataKey: { region: 'country', value: 'share' },
    regionLabel: 'Country',
    valueLabel: 'People online',
    unit: '%',
    domain: [0, 100],
    height: 400,
  },
};

export const Diverging: Story = {
  args: {
    label: 'Change in signups from last year',
    data: change,
    dataKey: { region: 'state', value: 'change' },
    colorScale: 'diverging',
    valueLabel: 'Change',
    unit: '%',
  },
};

export const DivergingCustomColors: Story = {
  args: {
    ...Diverging.args,
    lowColor: 'warning',
    highColor: 'link',
    domain: [-40, 0, 20],
  },
};

export const Mercator: Story = {
  args: { ...World.args, projection: 'mercator' },
};

export const NaturalEarth: Story = {
  args: { ...World.args, projection: 'naturalEarth' },
};

export const FlatShapes: Story = {
  args: {
    label: 'Calls by district',
    shapes: town,
    shapeKey: undefined,
    projection: 'identity',
    data: [
      { district: 'Harbor', calls: 42 },
      { district: 'Old Town', calls: 87 },
      { district: 'Hillside', calls: 15 },
      { district: 'Market', calls: 64 },
    ],
    dataKey: { region: 'district', value: 'calls' },
    regionLabel: 'District',
    valueLabel: 'Calls',
    unit: undefined,
    height: 300,
  },
};

export const BulmaColors: Story = {
  args: { highColor: 'danger', lowColor: 'warning' },
};

export const DomainSet: Story = { args: { domain: [0, 50] } };

export const LegendOnTop: Story = { args: { legendPosition: 'top' } };

export const WithoutLegend: Story = { args: { hasLegend: false } };

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const WithTable: Story = { args: { showTable: true, showLabel: true } };

export const FixedSize: Story = {
  // The width as its control sends one typed in: pixels, as text.
  args: { width: '480' as unknown as ChartSize, height: 300 },
  play: async ({ canvasElement }) => {
    const map = canvasElement.querySelector<HTMLElement>('.chart-map')!;
    await expect(map.style.width).toBe('480px');
  },
};

export const Formatted: Story = {
  args: {
    label: 'Anmeldungen nach Bundesstaat',
    regionLabel: 'Bundesstaat',
    valueLabel: 'Anmeldungen',
    unit: ' Tsd.',
    labels: { empty: 'Keine Daten' },
  },
  render: ({ width, ...args }) => (
    <LocaleProvider locale="de-DE">
      <ChoroplethChart {...args} width={widthOf(width)} />
    </LocaleProvider>
  ),
};

export const ClassPrefix: Story = {
  render: ({ width, ...args }) => (
    <ConfigProvider classPrefix="bestax-">
      <ChoroplethChart {...args} width={widthOf(width)} />
    </ConfigProvider>
  ),
};
