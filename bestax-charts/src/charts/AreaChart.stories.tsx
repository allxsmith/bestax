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
import { AreaChart } from './AreaChart';

const traffic = [
  { month: 'Jan', organic: 1860, paid: 800, referral: 420 },
  { month: 'Feb', organic: 3050, paid: 2000, referral: 610 },
  { month: 'Mar', organic: 2370, paid: 1200, referral: 580 },
  { month: 'Apr', organic: 730, paid: 1900, referral: 690 },
  { month: 'May', organic: 2090, paid: 1300, referral: 820 },
  { month: 'Jun', organic: 2140, paid: 1400, referral: 900 },
];

const series = [
  { name: 'organic', label: 'Organic', color: 'primary' },
  { name: 'paid', label: 'Paid', color: 'info' },
  { name: 'referral', label: 'Referral', color: 'warning' },
];

const cashFlow = [
  { month: 'Jan', net: 1200 },
  { month: 'Feb', net: 800 },
  { month: 'Mar', net: -400 },
  { month: 'Apr', net: -900 },
  { month: 'May', net: 300 },
  { month: 'Jun', net: 1500 },
  { month: 'Jul', net: -200 },
  { month: 'Aug', net: 900 },
];

// A made-up town's average daily high by month, and the range most days
// fall in.
const highs = [
  { month: 'Jan', average: 6, low: 1, high: 11 },
  { month: 'Feb', average: 8, low: 3, high: 13 },
  { month: 'Mar', average: 12, low: 6, high: 18 },
  { month: 'Apr', average: 16, low: 10, high: 22 },
  { month: 'May', average: 20, low: 14, high: 26 },
  { month: 'Jun', average: 24, low: 18, high: 30 },
  { month: 'Jul', average: 27, low: 22, high: 33 },
  { month: 'Aug', average: 26, low: 21, high: 32 },
];

const uptime = [
  { day: 'Mon', requests: 4200 },
  { day: 'Tue', requests: 4800 },
  { day: 'Wed', requests: null },
  { day: 'Thu', requests: 5100 },
  { day: 'Fri', requests: 5600 },
  { day: 'Sat', requests: 3100 },
  { day: 'Sun', requests: 2800 },
];

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const meta: Meta<typeof AreaChart> = {
  title: 'Charts/AreaChart',
  component: AreaChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Values drawn as filled areas across the categories: one over another, stacked, as shares of a whole, or split in two colors at zero. A figure named by its label, with a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Traffic by source',
    data: traffic,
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
        'The series to draw, each with a name, label, color, and an optional curveType, strokeDasharray and stackId',
    },
    type: {
      control: 'inline-radio',
      options: ['default', 'stacked', 'percent', 'split'],
      description: 'How the series share the chart',
    },
    splitColors: {
      control: false,
      description: 'The colors of a split chart: above zero, then below it',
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
      description: 'How the areas’ edges run between their points',
    },
    hasDots: {
      control: 'boolean',
      description: 'Draws a dot on each point',
    },
    connectNulls: {
      control: 'boolean',
      description: 'Draws an area across a gap in the data',
    },
    strokeWidth: {
      control: 'number',
      description: 'How thick each area’s edge is, in pixels',
    },
    fillOpacity: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      description: 'How opaque each area’s fill is, from 0 to 1',
    },
    hasGradient: {
      control: 'boolean',
      description: 'Fades each fill from its edge toward the axis',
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
      description: 'Writes each value above its point',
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
    bands: {
      control: false,
      description:
        'Shaded ranges around series, each with its series, lower and upper keys and a label',
    },
    areaProps: {
      control: false,
      description: 'Props passed to every Recharts Area',
    },
    bandProps: {
      control: false,
      description: 'Props passed to the Recharts Area each band is drawn with',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ AreaChart',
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
type Story = StoryObj<typeof AreaChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Traffic by source' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Traffic by source' });
    await expect(within(table).getAllByRole('row')).toHaveLength(7);
    const paid = canvas.getByRole('button', { name: 'Paid' });
    await userEvent.click(paid);
    await expect(paid).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(paid);
    await expect(paid).toHaveAttribute('aria-pressed', 'true');
  },
};

export const SingleSeries: Story = {
  args: {
    series: [{ name: 'organic', label: 'Organic', color: 'primary' }],
    hasLegend: false,
  },
};

export const Stacked: Story = { args: { type: 'stacked' } };

export const Percent: Story = { args: { type: 'percent' } };

export const MixedStacks: Story = {
  args: {
    series: [
      { name: 'organic', label: 'Organic', color: 'primary' },
      { name: 'paid', label: 'Paid', color: 'info', stackId: 'campaigns' },
      {
        name: 'referral',
        label: 'Referral',
        color: 'warning',
        stackId: 'campaigns',
      },
    ],
  },
};

export const Split: Story = {
  args: {
    label: 'Net cash flow',
    type: 'split',
    data: cashFlow,
    series: [{ name: 'net', label: 'Net' }],
    referenceLines: [{ y: 0 }],
    hasLegend: false,
  },
};

export const SplitColors: Story = {
  args: { ...Split.args, splitColors: ['info', 'warning'], hasDots: true },
};

export const SplitVertical: Story = {
  args: { ...Split.args, orientation: 'vertical', grid: 'vertical' },
};

export const RangeBand: Story = {
  args: {
    label: 'Daily highs by month',
    data: highs,
    series: [{ name: 'average', label: 'Average high', color: 'warning' }],
    bands: [
      {
        series: 'average',
        lower: 'low',
        upper: 'high',
        label: 'Usual range',
        lowerLabel: 'Usual low',
        upperLabel: 'Usual high',
      },
    ],
    unit: '°C',
    hasLegend: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole('table', { name: 'Daily highs by month' });
    const rows = within(table).getAllByRole('row');
    await expect(rows[0]).toHaveTextContent(
      'monthAverage highUsual lowUsual high'
    );
    await expect(rows[1]).toHaveTextContent('Jan6°C1°C11°C');
    await expect(canvasElement.querySelectorAll('.recharts-area')).toHaveLength(
      2
    );
  },
};

export const FlatFill: Story = { args: { hasGradient: false } };

export const FillOpacity: Story = {
  args: { type: 'stacked', hasGradient: false, fillOpacity: 0.6 },
};

export const StrongGradient: Story = { args: { fillOpacity: 0.6 } };

export const WithDots: Story = { args: { hasDots: true } };

export const Linear: Story = { args: { curveType: 'linear' } };

export const Step: Story = { args: { curveType: 'step', type: 'stacked' } };

export const Natural: Story = { args: { curveType: 'natural' } };

export const CurvePerSeries: Story = {
  args: {
    series: [
      { name: 'organic', label: 'Organic', color: 'primary' },
      { name: 'paid', label: 'Paid', color: 'info', curveType: 'stepAfter' },
    ],
  },
};

export const DashedSeries: Story = {
  args: {
    series: [
      { name: 'organic', label: 'Organic', color: 'primary' },
      {
        name: 'paid',
        label: 'Paid',
        color: 'info',
        strokeDasharray: '6 4',
      },
    ],
    strokeWidth: 3,
  },
};

export const ConnectedGap: Story = {
  args: {
    label: 'Requests per day',
    data: uptime,
    dataKey: 'day',
    series: [{ name: 'requests', label: 'Requests', color: 'success' }],
    hasLegend: false,
    hasDots: true,
  },
};

export const BrokenAtGap: Story = {
  args: { ...ConnectedGap.args, connectNulls: false },
};

export const Vertical: Story = {
  args: { orientation: 'vertical', grid: 'vertical' },
};

export const VerticalStacked: Story = {
  args: { orientation: 'vertical', grid: 'vertical', type: 'stacked' },
};

export const WithLabels: Story = {
  args: {
    series: [{ name: 'organic', label: 'Organic', color: 'primary' }],
    showLabels: true,
  },
};

export const StackedWithLabels: Story = {
  args: {
    series: series.slice(0, 2),
    type: 'stacked',
    showLabels: true,
  },
};

export const GridBoth: Story = { args: { grid: 'both' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const AxisLabels: Story = {
  args: { xAxisLabel: 'Month', yAxisLabel: 'Sessions' },
};

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false, grid: 'none' },
};

export const RightYAxis: Story = {
  args: {
    series: [
      { name: 'organic', label: 'Organic', color: 'primary' },
      {
        name: 'referral',
        label: 'Referral',
        color: 'warning',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    yAxisLabel: 'Organic',
    rightYAxisLabel: 'Referral',
  },
};

export const RightYAxisFormat: Story = {
  args: {
    label: 'Requests and response time',
    data: [
      { hour: '09:00', requests: 4200, latency: 180 },
      { hour: '10:00', requests: 5300, latency: 210 },
      { hour: '11:00', requests: 6100, latency: 260 },
      { hour: '12:00', requests: 5800, latency: 240 },
    ],
    dataKey: 'hour',
    series: [
      { name: 'requests', label: 'Requests', color: 'primary' },
      {
        name: 'latency',
        label: 'Response time',
        color: 'danger',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    yAxisLabel: 'Requests',
    rightYAxisLabel: 'Response time',
    rightUnit: ' ms',
    showTable: true,
  },
};

export const ReferenceLines: Story = {
  args: {
    referenceLines: [
      { y: 2500, label: 'Goal', color: 'success' },
      { x: 'Apr', label: 'Campaign' },
    ],
  },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const DefaultHiddenSeries: Story = {
  args: { type: 'stacked', defaultHiddenSeries: ['referral'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['paid']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button
            size="small"
            onClick={() => setHidden(['organic', 'paid', 'referral'])}
          >
            Hide all
          </Button>
        </Buttons>
        <AreaChart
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
    ...Split.args,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
  },
};

export const Unit: Story = { args: { unit: ' sessions' } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <AreaChart
        {...args}
        data={traffic.map(row => ({ ...row, organic: row.organic + 0.5 }))}
      />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Organic traffic led every month but April, when paid traffic passed it.',
  },
};

export const BulmaShades: Story = {
  args: {
    type: 'stacked',
    series: [
      { name: 'organic', label: 'Organic', color: 'success-30' },
      { name: 'paid', label: 'Paid', color: 'success-50' },
      { name: 'referral', label: 'Referral', color: 'success-70' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    series: [
      { name: 'organic', label: 'Organic', color: '#2a9d8f' },
      { name: 'paid', label: 'Paid', color: 'hsl(12, 76%, 61%)' },
      { name: 'referral', label: 'Referral', color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    type: 'stacked',
    data: traffic.map(row => ({
      ...row,
      social: 300,
      email: 500,
      direct: 700,
      other: 400,
    })),
    series: [
      { name: 'organic' },
      { name: 'paid' },
      { name: 'referral' },
      { name: 'social' },
      { name: 'email' },
      { name: 'direct' },
      { name: 'other' },
    ],
  },
};

export const EveryBulmaColor: Story = {
  args: {
    type: 'stacked',
    data: traffic.map((row, rowIndex) =>
      Object.fromEntries([
        ['month', row.month],
        ...COLORS.map((color, index) => [
          color,
          200 + index * 50 + rowIndex * 30,
        ]),
      ])
    ),
    series: COLORS.map(color => ({ name: color, color })),
  },
};

export const PassThroughProps: Story = {
  args: {
    areaProps: { baseValue: 'dataMin' },
    chartProps: { margin: { top: 24, right: 24, bottom: 8, left: 8 } },
  },
};

export const WithChildren: Story = {
  args: {
    children: (
      <ReferenceArea
        x1="Mar"
        x2="May"
        fill="var(--bulma-danger)"
        fillOpacity={0.1}
      />
    ),
  },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <AreaChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
