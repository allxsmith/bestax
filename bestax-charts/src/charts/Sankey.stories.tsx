import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Sankey, type SankeyChartData } from './Sankey';

const energy: SankeyChartData = {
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
    { source: 0, target: 3, value: 120 },
    { source: 1, target: 3, value: 180 },
    { source: 2, target: 3, value: 260 },
    { source: 3, target: 4, value: 230 },
    { source: 3, target: 5, value: 270 },
    { source: 3, target: 6, value: 60 },
  ],
};

const visits: SankeyChartData = {
  nodes: [
    { name: 'Search' },
    { name: 'Social' },
    { name: 'Home' },
    { name: 'Pricing' },
    { name: 'Docs' },
    { name: 'Sign-up' },
    { name: 'Left' },
  ],
  links: [
    { source: 0, target: 2, value: 5400 },
    { source: 1, target: 2, value: 2100 },
    { source: 2, target: 3, value: 3200 },
    { source: 2, target: 4, value: 2800 },
    { source: 2, target: 6, value: 1500 },
    { source: 3, target: 5, value: 900 },
    { source: 3, target: 6, value: 2300 },
    { source: 4, target: 5, value: 600 },
    { source: 4, target: 6, value: 2200 },
  ],
};

const meta: Meta<typeof Sankey> = {
  title: 'Charts/Sankey',
  component: Sankey,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Flows between nodes, each link as wide as the amount that runs along it. A figure named by its label, with links in the colors of the nodes they leave, node names beside the nodes, a tooltip in a Bulma box and a data table of every flow screen readers read.',
      },
    },
  },
  args: {
    label: 'Electricity, from source to use',
    data: energy,
    unit: ' TWh',
  },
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
    data: {
      control: false,
      description: 'The nodes, and the links between them by node index',
    },
    nodeWidth: {
      control: 'number',
      description: 'How wide each node’s bar is, in pixels',
    },
    nodePadding: {
      control: 'number',
      description: 'The gap between the nodes of one column, in pixels',
    },
    linkCurvature: {
      control: { type: 'range', min: 0, max: 1, step: 0.1 },
      description: 'How much the links curve, from 0 to 1',
    },
    linkOpacity: {
      control: { type: 'range', min: 0, max: 1, step: 0.1 },
      description: 'How opaque the links are, from 0 to 1',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each node’s name beside it',
    },
    labels: {
      control: false,
      description: 'The table’s and tooltip’s header text, to translate',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows a link’s or node’s values under the pointer',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value in the tooltip and table',
    },
    unit: { control: 'text', description: 'Written after every value' },
    width: {
      control: 'text',
      description: 'Width in pixels, or a percentage of the container',
    },
    height: {
      control: 'number',
      description: 'Height in pixels, or a percentage of the container',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ Sankey',
    },
    tooltipProps: {
      control: false,
      description: 'Props passed to Recharts’ Tooltip',
    },
    children: {
      control: false,
      description: 'More Recharts elements to draw inside the chart',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes to apply',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Sankey>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Electricity, from source to use' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', {
      name: 'Electricity, from source to use',
    });
    await expect(within(table).getAllByRole('row')).toHaveLength(7);
    // Links draw once the chart has measured its container.
    const solar = await waitFor(() => {
      const link = canvasElement.querySelector('.recharts-sankey-link');
      expect(link).not.toBeNull();
      return link!;
    });
    await userEvent.hover(solar);
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        'FromSolarToGridValue120 TWh'
      )
    );
  },
};

export const FourStages: Story = {
  args: {
    label: 'Where visitors go',
    data: visits,
    unit: undefined,
    height: 360,
  },
};

export const DefaultPalette: Story = {
  args: { label: 'Where visitors go', data: visits, unit: undefined },
};

export const CssColors: Story = {
  args: {
    data: {
      nodes: [
        { name: 'Budget', color: '#264653' },
        { name: 'Staff', color: '#2a9d8f' },
        { name: 'Tools', color: 'hsl(12, 76%, 61%)' },
        { name: 'Travel', color: 'grey-dark' },
      ],
      links: [
        { source: 0, target: 1, value: 600 },
        { source: 0, target: 2, value: 250 },
        { source: 0, target: 3, value: 150 },
      ],
    },
    label: 'Budget',
    unit: undefined,
  },
};

export const WideNodes: Story = { args: { nodeWidth: 24, nodePadding: 24 } };

export const StraightLinks: Story = { args: { linkCurvature: 0 } };

export const SolidLinks: Story = { args: { linkOpacity: 0.8 } };

export const WithoutLabels: Story = { args: { showLabels: false } };

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const CurrencyFormat: Story = {
  args: {
    label: 'Where the money goes',
    data: {
      nodes: [
        { name: 'Revenue', color: 'success' },
        { name: 'Salaries' },
        { name: 'Hosting' },
        { name: 'Profit', color: 'primary' },
      ],
      links: [
        { source: 0, target: 1, value: 420000 },
        { source: 0, target: 2, value: 90000 },
        { source: 0, target: 3, value: 150000 },
      ],
    },
    unit: undefined,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    showTable: true,
  },
};

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <Sankey {...args} />
    </LocaleProvider>
  ),
  args: {
    label: 'Strom, von der Quelle zur Nutzung',
    data: {
      nodes: [
        { name: 'Sonne', color: 'warning' },
        { name: 'Wind', color: 'info' },
        { name: 'Netz', color: 'link' },
        { name: 'Haushalte', color: 'success' },
      ],
      links: [
        { source: 0, target: 2, value: 120.5 },
        { source: 1, target: 2, value: 180.25 },
        { source: 2, target: 3, value: 300.75 },
      ],
    },
    labels: { source: 'Von', target: 'Nach', value: 'Menge', total: 'Summe' },
    showTable: true,
  },
};

export const TranslatedLabels: Story = {
  args: {
    labels: {
      source: 'Source',
      target: 'Destination',
      value: 'Energy',
      total: 'Through it',
    },
    showTable: true,
  },
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Gas is the largest source, and industry uses more than homes.',
  },
};

export const ChartProps: Story = {
  args: { chartProps: { iterations: 0, sort: false } },
};

export const WithChildren: Story = {
  args: {
    width: 600,
    height: 300,
    children: (
      <text
        x={300}
        y={16}
        textAnchor="middle"
        fill="var(--bulma-text-weak)"
        fontSize={12}
      >
        2026
      </text>
    ),
  },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <Sankey {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
