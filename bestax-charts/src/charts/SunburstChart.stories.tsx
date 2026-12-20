import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { SunburstChart } from './SunburstChart';
import type { ChartNode } from './Treemap';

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
  { name: 'Savings', value: 600 },
];

const regions: ChartNode[] = [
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
];

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const meta: Meta<typeof SunburstChart> = {
  title: 'Charts/SunburstChart',
  component: SunburstChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A tree of values drawn as rings, each node a sector sized by its share of the whole, around its parent. A figure named by its label, with names written in a color readable on each sector, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Monthly budget',
    data: budget,
    height: 360,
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
    innerRadius: {
      control: 'number',
      description: 'The radius of the hole in the middle, in pixels',
    },
    outerRadius: {
      control: 'number',
      description: 'The radius of the outer edge, in pixels',
    },
    startAngle: {
      control: 'number',
      description: 'Where the rings start, in degrees',
    },
    endAngle: {
      control: 'number',
      description: 'Where the rings end, in degrees',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each node’s name on its sector where it fits',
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
      description: 'Props passed to Recharts’ SunburstChart',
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
type Story = StoryObj<typeof SunburstChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Monthly budget' })
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('img', { name: 'Monthly budget' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Monthly budget' });
    await expect(within(table).getAllByRole('row')).toHaveLength(12);
    // Sectors draw depth first, once the chart has measured its container:
    // Housing, then Rent outside it.
    const rent = await waitFor(() => {
      const sector = canvasElement.querySelectorAll('.recharts-sector')[1];
      expect(sector).toBeDefined();
      return sector;
    });
    await userEvent.hover(rent);
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        'Housing / Rent'
      )
    );
  },
};

export const ThreeLevels: Story = {
  args: { label: 'Sales by region', data: regions, height: 420 },
};

export const FullPie: Story = { args: { innerRadius: 0 } };

export const WideHole: Story = { args: { innerRadius: 100 } };

export const OuterRadius: Story = { args: { outerRadius: 120 } };

export const HalfCircle: Story = {
  args: { startAngle: 180, endAngle: 0, height: 240 },
};

export const WithoutLabels: Story = { args: { showLabels: false } };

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
      <SunburstChart {...args} />
    </LocaleProvider>
  ),
  args: {
    label: 'Haushalt',
    data: [
      {
        name: 'Wohnen',
        children: [
          { name: 'Miete', value: 1250.5 },
          { name: 'Strom', value: 95.25 },
        ],
      },
      { name: 'Essen', value: 480.25 },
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
    description: 'Housing takes almost half the budget, nearly all of it rent.',
  },
};

export const BulmaShades: Story = {
  args: {
    data: [
      {
        name: 'Housing',
        color: 'link-30',
        children: [
          { name: 'Rent', value: 1400, color: 'link-45' },
          { name: 'Utilities', value: 180, color: 'link-60' },
        ],
      },
      {
        name: 'Food',
        color: 'info-30',
        children: [
          { name: 'Groceries', value: 520, color: 'info-45' },
          { name: 'Dining out', value: 240, color: 'info-60' },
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
  args: { chartProps: { ringPadding: 6, padding: 4 } },
};

export const WithChildren: Story = {
  args: {
    width: 360,
    height: 360,
    children: (
      <text
        x={180}
        y={180}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--bulma-text)"
        fontWeight={600}
      >
        $3,400
      </text>
    ),
  },
};

export const FixedSize: Story = { args: { width: 320, height: 320 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <SunburstChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
