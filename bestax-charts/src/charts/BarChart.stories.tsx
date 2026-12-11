import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ReferenceArea } from 'recharts';
import {
  Button,
  Buttons,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { BarChart } from './BarChart';

const sales = [
  { month: 'Jan', online: 1200, retail: 900, wholesale: 400 },
  { month: 'Feb', online: 1900, retail: 1200, wholesale: 500 },
  { month: 'Mar', online: 400, retail: 1000, wholesale: 700 },
  { month: 'Apr', online: 1000, retail: 200, wholesale: 900 },
  { month: 'May', online: 800, retail: 1400, wholesale: 600 },
  { month: 'Jun', online: 750, retail: 600, wholesale: 1000 },
];

const series = [
  { name: 'online', label: 'Online', color: 'primary' },
  { name: 'retail', label: 'Retail', color: 'info' },
  { name: 'wholesale', label: 'Wholesale', color: 'warning' },
];

const budget = [
  { item: 'Opening', amount: 1000, standalone: true },
  { item: 'Sales', amount: 600 },
  { item: 'Services', amount: 250 },
  { item: 'Payroll', amount: -700, color: 'danger' },
  { item: 'Rent', amount: -200, color: 'danger' },
  { item: 'Closing', amount: 950, standalone: true, color: 'success' },
];

// Survey answers, in percent, in the scale's order.
const answers = [
  { statement: 'Easy to use', sd: 6, d: 12, n: 18, a: 40, sa: 24 },
  { statement: 'Worth the price', sd: 14, d: 26, n: 22, a: 26, sa: 12 },
  { statement: 'Would recommend', sd: 8, d: 14, n: 20, a: 34, sa: 24 },
  { statement: 'Support was helpful', sd: 10, d: 16, n: 30, a: 28, sa: 16 },
];

// The same five answers as counts, a different number of people per team.
const answerCounts = [
  { team: 'Design', sd: 2, d: 5, n: 8, a: 14, sa: 6 },
  { team: 'Engineering', sd: 9, d: 18, n: 15, a: 30, sa: 12 },
  { team: 'Sales', sd: 4, d: 6, n: 3, a: 9, sa: 8 },
];

const likertScale = [
  { name: 'sd', label: 'Strongly disagree', color: 'danger-50' },
  { name: 'd', label: 'Disagree', color: 'danger-75' },
  { name: 'n', label: 'Neutral', color: 'grey-lighter' },
  { name: 'a', label: 'Agree', color: 'success-75' },
  { name: 'sa', label: 'Strongly agree', color: 'success-50' },
];

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const meta: Meta<typeof BarChart> = {
  title: 'Charts/BarChart',
  component: BarChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Values drawn as bars, one group per category: side by side, stacked, as shares of a whole, as a waterfall or diverging from zero. A figure named by its label, with a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Monthly sales',
    data: sales,
    dataKey: 'month',
    series,
    hasLegend: true,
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
      description: 'The rows to draw: one per category, a key per series',
    },
    dataKey: {
      control: 'text',
      description: 'The key of data that holds each row’s category',
    },
    series: {
      control: false,
      description: 'The series to draw, each with a name, label and color',
    },
    type: {
      control: 'inline-radio',
      options: [
        'default',
        'stacked',
        'percent',
        'waterfall',
        'diverging',
        'diverging-percent',
      ],
      description: 'How the series share a category',
    },
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
      description: 'Which way the chart runs',
    },
    grid: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical', 'both', 'none'],
      description: 'Which grid lines to draw',
    },
    hasXAxis: { control: 'boolean', description: 'Draws the x axis' },
    hasYAxis: { control: 'boolean', description: 'Draws the y axis' },
    xAxisLabel: { control: 'text', description: 'A title for the x axis' },
    yAxisLabel: { control: 'text', description: 'A title for the y axis' },
    hasRightYAxis: {
      control: 'boolean',
      description: 'Draws a right axis for series with yAxisId right',
    },
    rightYAxisLabel: {
      control: 'text',
      description: 'A title for the right axis',
    },
    rightValueFormatter: {
      control: false,
      description: 'Writes the right axis’ values, and its series’',
    },
    rightUnit: {
      control: 'text',
      description: 'Written after every value of the right axis',
    },
    referenceLines: {
      control: false,
      description: 'Lines across the chart at given values',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each value beside its bar, where it has room',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the values under the pointer or keyboard focus',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows a legend whose entries hide and show series',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    hiddenSeries: {
      control: false,
      description: 'The hidden series’ names, when you hold that state',
    },
    defaultHiddenSeries: {
      control: false,
      description: 'The series hidden to begin with',
    },
    onHiddenSeriesChange: {
      control: false,
      description: 'Called with the hidden series’ names when they change',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value on the axes, tooltip, labels and table',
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
    barProps: {
      control: false,
      description: 'Props passed to every Recharts Bar',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ BarChart',
    },
    xAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ XAxis',
    },
    yAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ YAxis',
    },
    rightYAxisProps: {
      control: false,
      description: 'Props passed to the right YAxis',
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
type Story = StoryObj<typeof BarChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Monthly sales' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Monthly sales' });
    await expect(within(table).getAllByRole('row')).toHaveLength(7);
    const online = canvas.getByRole('button', { name: 'Online' });
    await userEvent.click(online);
    await expect(online).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(online);
    await expect(online).toHaveAttribute('aria-pressed', 'true');
  },
};

export const SingleSeries: Story = {
  args: {
    series: [{ name: 'online', label: 'Online', color: 'primary' }],
    hasLegend: false,
  },
};

export const Stacked: Story = { args: { type: 'stacked' } };

export const Percent: Story = { args: { type: 'percent' } };

export const MixedStacks: Story = {
  args: {
    series: [
      { name: 'online', label: 'Online', color: 'primary', stackId: 'shop' },
      { name: 'retail', label: 'Retail', color: 'info', stackId: 'shop' },
      { name: 'wholesale', label: 'Wholesale', color: 'warning' },
    ],
  },
};

export const Waterfall: Story = {
  args: {
    label: 'Cash flow',
    type: 'waterfall',
    data: budget,
    dataKey: 'item',
    series: [{ name: 'amount', label: 'Amount', color: 'info' }],
    hasLegend: false,
    showLabels: true,
  },
};

export const Diverging: Story = {
  args: {
    label: 'How people rated the product',
    type: 'diverging',
    orientation: 'vertical',
    grid: 'vertical',
    data: answers,
    dataKey: 'statement',
    series: likertScale,
    unit: '%',
    showLabels: true,
    yAxisProps: { width: 140 },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole('table', {
      name: 'How people rated the product',
    });
    await expect(
      within(table)
        .getAllByRole('columnheader')
        .map(cell => cell.textContent)
    ).toEqual([
      'statement',
      'Strongly disagree',
      'Disagree',
      'Neutral',
      'Agree',
      'Strongly agree',
    ]);
  },
};

export const DivergingPercent: Story = {
  args: {
    label: 'Answers by team, as shares',
    type: 'diverging-percent',
    orientation: 'vertical',
    grid: 'vertical',
    data: answerCounts,
    dataKey: 'team',
    series: likertScale,
    showLabels: true,
    yAxisProps: { width: 100 },
  },
};

export const DivergingColumns: Story = {
  args: {
    label: 'Money in and out',
    type: 'diverging',
    series: [
      { name: 'retail', label: 'Spent', color: 'danger' },
      { name: 'online', label: 'Earned', color: 'success' },
    ],
  },
};

export const Vertical: Story = { args: { orientation: 'vertical' } };

export const VerticalStacked: Story = {
  args: { orientation: 'vertical', type: 'stacked', grid: 'vertical' },
};

export const WithLabels: Story = { args: { showLabels: true } };

export const StackedWithLabels: Story = {
  args: { type: 'stacked', showLabels: true },
};

export const GridBoth: Story = { args: { grid: 'both' } };

export const GridVertical: Story = { args: { grid: 'vertical' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const AxisLabels: Story = {
  args: { xAxisLabel: 'Month', yAxisLabel: 'Units sold' },
};

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false, grid: 'none' },
};

export const RightYAxis: Story = {
  args: {
    series: [
      { name: 'online', label: 'Online', color: 'primary' },
      {
        name: 'wholesale',
        label: 'Wholesale',
        color: 'warning',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    yAxisLabel: 'Online',
    rightYAxisLabel: 'Wholesale',
  },
};

export const RightYAxisFormat: Story = {
  args: {
    label: 'Orders and revenue',
    data: [
      { month: 'Jan', orders: 120, revenue: 9800 },
      { month: 'Feb', orders: 150, revenue: 12500 },
      { month: 'Mar', orders: 90, revenue: 7100 },
    ],
    series: [
      { name: 'orders', label: 'Orders', color: 'primary' },
      {
        name: 'revenue',
        label: 'Revenue',
        color: 'warning',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    yAxisLabel: 'Orders',
    rightYAxisLabel: 'Revenue',
    rightValueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    showTable: true,
  },
};

export const ReferenceLines: Story = {
  args: {
    referenceLines: [
      { y: 1500, label: 'Target', color: 'danger' },
      { x: 'Apr', label: 'Launch' },
    ],
  },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['wholesale'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['retail']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button
            size="small"
            onClick={() => setHidden(['online', 'retail', 'wholesale'])}
          >
            Hide all
          </Button>
        </Buttons>
        <BarChart
          {...args}
          hiddenSeries={hidden}
          onHiddenSeriesChange={setHidden}
        />
      </>
    );
  },
};

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const CurrencyFormat: Story = {
  args: {
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    showLabels: true,
    type: 'stacked',
  },
};

export const Unit: Story = { args: { unit: ' units' } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <BarChart
        {...args}
        data={sales.map(row => ({ ...row, online: row.online + 0.5 }))}
      />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Online sales peaked in February, and wholesale grew every month from March.',
  },
};

export const BulmaShades: Story = {
  args: {
    series: [
      { name: 'online', label: 'Online', color: 'primary-30' },
      { name: 'retail', label: 'Retail', color: 'primary-50' },
      { name: 'wholesale', label: 'Wholesale', color: 'primary-70' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    series: [
      { name: 'online', label: 'Online', color: '#2a9d8f' },
      { name: 'retail', label: 'Retail', color: 'hsl(12, 76%, 61%)' },
      { name: 'wholesale', label: 'Wholesale', color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    data: sales.map(row => ({ ...row, a: 300, b: 500, c: 700, d: 400 })),
    series: [
      { name: 'online' },
      { name: 'retail' },
      { name: 'wholesale' },
      { name: 'a' },
      { name: 'b' },
      { name: 'c' },
      { name: 'd' },
    ],
  },
};

export const EveryBulmaColor: Story = {
  args: {
    data: sales.map(row =>
      Object.fromEntries([
        ['month', row.month],
        ...COLORS.map((color, index) => [color, 200 + index * 150]),
      ])
    ),
    series: COLORS.map(color => ({ name: color, color })),
  },
};

export const RoundedBars: Story = {
  args: { barProps: { radius: [4, 4, 0, 0] } },
};

export const PatternFill: Story = {
  args: {
    series: [
      { name: 'online', label: 'Online', color: 'url(#bestax-stripes)' },
      { name: 'retail', label: 'Retail', color: 'info' },
    ],
    children: (
      <defs>
        <pattern
          id="bestax-stripes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="var(--bulma-primary)" />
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

export const WithChildren: Story = {
  args: {
    children: (
      <ReferenceArea
        x1="Feb"
        x2="Apr"
        fill="var(--bulma-warning)"
        fillOpacity={0.15}
      />
    ),
  },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <BarChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
