import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Treemap, type ChartNode } from './Treemap';

const budget: ChartNode[] = [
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
  {
    name: 'Leisure',
    children: [
      { name: 'Gym', value: 45 },
      { name: 'Streaming', value: 35 },
      { name: 'Books', value: 30 },
    ],
  },
  { name: 'Savings', value: 600 },
];

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const meta: Meta<typeof Treemap> = {
  title: 'Charts/Treemap',
  component: Treemap,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A tree of values drawn as nested tiles, each sized by its share of the whole, flat or one level at a time. A figure named by its label, with names written in a color readable on each tile, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Monthly budget',
    data: budget,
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
      description: 'The nodes: each a name, a value or children, and a color',
    },
    type: {
      control: 'inline-radio',
      options: ['flat', 'nest'],
      description: 'Every node at once, or one level at a time',
    },
    tileAspectRatio: {
      control: 'number',
      description: 'The width to height ratio the tiles keep near',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each node’s name on its tile where it fits',
    },
    labels: {
      control: false,
      description: 'The table’s and tooltip’s header text, to translate',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the path, value and share under the pointer',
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
      description: 'Props passed to Recharts’ Treemap',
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
type Story = StoryObj<typeof Treemap>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Monthly budget' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Monthly budget' });
    await expect(within(table).getAllByRole('row')).toHaveLength(16);
    // Tiles draw depth first, once the chart has measured its container:
    // Housing, then Rent over it.
    const rent = await waitFor(() => {
      const tile = canvasElement.querySelectorAll(
        'svg.recharts-surface rect'
      )[1];
      expect(tile).toBeDefined();
      return tile;
    });
    await userEvent.hover(rent);
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        'Housing / Rent'
      )
    );
  },
};

export const Nest: Story = {
  args: { type: 'nest' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Housing' })
    );
    await expect(
      canvas.getByText('Housing', { selector: 'span' })
    ).toHaveAttribute('aria-current', 'location');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Monthly budget' })
    );
    await expect(canvas.getByRole('button', { name: 'Housing' })).toBeVisible();
  },
};

export const WithoutLabels: Story = { args: { showLabels: false } };

export const SquareTiles: Story = { args: { tileAspectRatio: 1 } };

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const CurrencyFormat: Story = {
  args: {
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    showTable: true,
  },
};

export const Unit: Story = { args: { unit: ' €', showTable: true } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <Treemap {...args} />
    </LocaleProvider>
  ),
  args: {
    label: 'Haushalt',
    data: [
      { name: 'Miete', value: 1250.5 },
      { name: 'Lebensmittel', value: 480.25 },
      { name: 'Verkehr', value: 210.75 },
    ],
    labels: { name: 'Posten', value: 'Betrag', share: 'Anteil' },
    unit: ' €',
    showTable: true,
  },
};

export const TranslatedLabels: Story = {
  args: {
    labels: { name: 'Category', value: 'Amount', share: 'Part of total' },
    showTable: true,
  },
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Rent is the largest cost by far, more than food and transport together.',
  },
};

export const BulmaShades: Story = {
  args: {
    data: [
      {
        name: 'Housing',
        color: 'primary-30',
        children: [
          { name: 'Rent', value: 1400 },
          { name: 'Utilities', value: 180, color: 'primary-45' },
        ],
      },
      {
        name: 'Food',
        color: 'primary-60',
        children: [
          { name: 'Groceries', value: 520 },
          { name: 'Dining out', value: 240, color: 'primary-75' },
        ],
      },
    ],
  },
};

export const CssColors: Story = {
  args: {
    data: [
      { name: 'Teal', value: 500, color: '#2a9d8f' },
      { name: 'Coral', value: 300, color: 'hsl(12, 76%, 61%)' },
      { name: 'Grey', value: 200, color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    data: Array.from({ length: 9 }, (_, index) => ({
      name: `Item ${index + 1}`,
      value: 900 - index * 80,
    })),
  },
};

export const EveryBulmaColor: Story = {
  args: {
    data: COLORS.map((color, index) => ({
      name: color,
      value: 600 - index * 60,
      color,
    })),
  },
};

export const ChartProps: Story = {
  args: { chartProps: { nodeGap: 4 } },
};

export const PatternFill: Story = {
  args: {
    data: [
      { name: 'Planned', value: 700, color: 'info' },
      { name: 'Unplanned', value: 300, color: 'url(#bestax-treemap-stripes)' },
    ],
    children: (
      <defs>
        <pattern
          id="bestax-treemap-stripes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="var(--bulma-warning)" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="8"
            stroke="var(--bulma-scheme-main)"
            strokeWidth="4"
          />
        </pattern>
      </defs>
    ),
  },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <Treemap {...args} />
    </ConfigProvider>
  ),
  args: { type: 'nest' },
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
