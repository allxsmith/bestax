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
import { ComposedChart } from './ComposedChart';

const sales = [
  { month: 'Jan', sales: 1200, returns: 140, target: 1100, average: 1050 },
  { month: 'Feb', sales: 1900, returns: 210, target: 1300, average: 1380 },
  { month: 'Mar', sales: 1400, returns: 160, target: 1500, average: 1500 },
  { month: 'Apr', sales: 1700, returns: 190, target: 1600, average: 1670 },
  { month: 'May', sales: 2100, returns: 230, target: 1800, average: 1730 },
  { month: 'Jun', sales: 1800, returns: 170, target: 1900, average: 1870 },
];

const series = [
  { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' as const },
  {
    name: 'returns',
    label: 'Returns',
    color: 'warning',
    type: 'area' as const,
  },
  {
    name: 'target',
    label: 'Target',
    color: 'danger',
    type: 'line' as const,
    strokeDasharray: '6 4',
  },
];

const shop = [
  { month: 'Jan', orders: 320, conversion: 2.1 },
  { month: 'Feb', orders: 410, conversion: 2.6 },
  { month: 'Mar', orders: 380, conversion: 2.4 },
  { month: 'Apr', orders: 290, conversion: 1.8 },
  { month: 'May', orders: 460, conversion: 3.1 },
  { month: 'Jun', orders: 520, conversion: 3.4 },
];

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const meta: Meta<typeof ComposedChart> = {
  title: 'Charts/ComposedChart',
  component: ComposedChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Several series against the same categories, each drawn as bars, a line or an area, such as sales as bars with their target as a line. A figure named by its label, with a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Sales against target',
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
      description:
        'The series to draw, each with a name, label, color and type (bar, line or area)',
    },
    curveType: {
      control: 'select',
      options: [
        'linear',
        'monotone',
        'natural',
        'step',
        'stepBefore',
        'stepAfter',
        'bump',
      ],
      description: 'How the lines and areas’ edges run between their points',
    },
    hasDots: {
      control: 'boolean',
      description: 'Draws a dot on each point of the lines',
    },
    connectNulls: {
      control: 'boolean',
      description: 'Draws the lines and areas across a gap in the data',
    },
    strokeWidth: {
      control: 'number',
      description: 'How thick each line and area’s edge is, in pixels',
    },
    fillOpacity: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      description: 'How opaque each area’s fill is, from 0 to 1',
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
      description: 'Writes each value beside its bar or point',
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
    lineProps: {
      control: false,
      description: 'Props passed to every Recharts Line',
    },
    areaProps: {
      control: false,
      description: 'Props passed to every Recharts Area',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ ComposedChart',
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
type Story = StoryObj<typeof ComposedChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Sales against target' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Sales against target' });
    await expect(within(table).getAllByRole('row')).toHaveLength(7);
    const target = canvas.getByRole('button', { name: 'Target' });
    await userEvent.click(target);
    await expect(target).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(target);
    await expect(target).toHaveAttribute('aria-pressed', 'true');
  },
};

export const BarsAndLine: Story = {
  args: {
    series: [
      { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' },
      { name: 'average', label: 'Moving average', color: 'link' },
    ],
  },
};

export const BarsAndArea: Story = {
  args: {
    series: [
      { name: 'target', label: 'Target', color: 'success', type: 'area' },
      { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' },
    ],
  },
};

export const LinesAndArea: Story = {
  args: {
    series: [
      { name: 'sales', label: 'Sales', color: 'info', type: 'area' },
      { name: 'target', label: 'Target', color: 'danger' },
      { name: 'average', label: 'Moving average', color: 'link' },
    ],
  },
};

export const StackedBars: Story = {
  args: {
    series: [
      {
        name: 'sales',
        label: 'Sales',
        color: 'primary',
        type: 'bar',
        stackId: 'orders',
      },
      {
        name: 'returns',
        label: 'Returns',
        color: 'warning',
        type: 'bar',
        stackId: 'orders',
      },
      { name: 'target', label: 'Target', color: 'danger' },
    ],
  },
};

export const StackedAreas: Story = {
  args: {
    series: [
      {
        name: 'sales',
        label: 'Sales',
        color: 'primary',
        type: 'area',
        stackId: 'orders',
      },
      {
        name: 'returns',
        label: 'Returns',
        color: 'warning',
        type: 'area',
        stackId: 'orders',
      },
      { name: 'target', label: 'Target', color: 'danger' },
    ],
  },
};

export const RightYAxis: Story = {
  args: {
    label: 'Orders and conversion',
    data: shop,
    series: [
      { name: 'orders', label: 'Orders', color: 'primary', type: 'bar' },
      {
        name: 'conversion',
        label: 'Conversion',
        color: 'success',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    yAxisLabel: 'Orders',
    rightYAxisLabel: 'Conversion (%)',
  },
};

export const RightYAxisFormat: Story = {
  args: {
    ...RightYAxis.args,
    rightYAxisLabel: 'Conversion',
    rightValueFormatter: value => value.toFixed(1),
    rightUnit: '%',
    showTable: true,
  },
};

export const RightYAxisReferenceLine: Story = {
  args: {
    ...RightYAxis.args,
    referenceLines: [
      { y: 300, label: 'Order target', color: 'danger' },
      { y: 3, label: 'Conversion goal', color: 'success', yAxisId: 'right' },
    ],
  },
};

export const Vertical: Story = {
  args: { orientation: 'vertical', grid: 'vertical' },
};

export const WithLabels: Story = {
  args: {
    series: [
      { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' },
      { name: 'target', label: 'Target', color: 'danger' },
    ],
    showLabels: true,
  },
};

export const StackedWithLabels: Story = {
  args: { ...StackedBars.args, showLabels: true },
};

export const Linear: Story = { args: { curveType: 'linear' } };

export const Step: Story = {
  args: {
    series: [
      { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' },
      {
        name: 'target',
        label: 'Target',
        color: 'danger',
        curveType: 'step',
      },
    ],
  },
};

export const WithoutDots: Story = { args: { hasDots: false } };

export const ThickStrokes: Story = {
  args: { strokeWidth: 4, fillOpacity: 0.4 },
};

export const BrokenAtGap: Story = {
  args: {
    data: sales.map(row =>
      row.month === 'Mar' ? { ...row, target: null, returns: null } : row
    ),
    connectNulls: false,
  },
};

export const GridBoth: Story = { args: { grid: 'both' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const AxisLabels: Story = {
  args: { xAxisLabel: 'Month', yAxisLabel: 'Units' },
};

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false, grid: 'none' },
};

export const ReferenceLines: Story = {
  args: {
    referenceLines: [
      { y: 2000, label: 'Stretch goal', color: 'success' },
      { x: 'Apr', label: 'Price change' },
    ],
  },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['returns'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['returns']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button
            size="small"
            onClick={() => setHidden(['sales', 'returns', 'target'])}
          >
            Hide all
          </Button>
        </Buttons>
        <ComposedChart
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
  },
};

export const Unit: Story = { args: { unit: ' units' } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <ComposedChart
        {...args}
        data={sales.map(row => ({ ...row, sales: row.sales + 0.5 }))}
      />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Sales beat the target in four of six months, and returns stayed near a tenth of sales.',
  },
};

export const BulmaShades: Story = {
  args: {
    series: [
      { name: 'sales', label: 'Sales', color: 'info-40', type: 'bar' },
      { name: 'returns', label: 'Returns', color: 'info-60', type: 'area' },
      { name: 'target', label: 'Target', color: 'info-20' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    series: [
      { name: 'sales', label: 'Sales', color: '#2a9d8f', type: 'bar' },
      {
        name: 'returns',
        label: 'Returns',
        color: 'hsl(12, 76%, 61%)',
        type: 'area',
      },
      { name: 'target', label: 'Target', color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    series: [
      { name: 'sales', type: 'bar' },
      { name: 'returns', type: 'area' },
      { name: 'target' },
      { name: 'average' },
    ],
  },
};

export const EveryBulmaColor: Story = {
  args: {
    data: sales.map((row, rowIndex) =>
      Object.fromEntries([
        ['month', row.month],
        ...COLORS.map((color, index) => [
          color,
          400 + index * 250 + rowIndex * 60,
        ]),
      ])
    ),
    series: COLORS.map((color, index) => ({
      name: color,
      color,
      type: index < 2 ? ('bar' as const) : ('line' as const),
    })),
  },
};

export const PassThroughProps: Story = {
  args: {
    barProps: { radius: [4, 4, 0, 0] },
    lineProps: { strokeLinecap: 'round' },
    areaProps: { stroke: 'none' },
    chartProps: { barCategoryGap: '30%' },
  },
};

export const WithChildren: Story = {
  args: {
    children: (
      <ReferenceArea
        x1="Feb"
        x2="Apr"
        fill="var(--bulma-success)"
        fillOpacity={0.1}
      />
    ),
  },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <ComposedChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
