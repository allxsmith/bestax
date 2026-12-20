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
import { ScatterChart, type ScatterChartSeries } from './ScatterChart';

const morning = [
  { student: 'Ava', hours: 2, score: 58 },
  { student: 'Ben', hours: 4, score: 66 },
  { student: 'Cleo', hours: 5, score: 71 },
  { student: 'Dev', hours: 7, score: 80 },
  { student: 'Eve', hours: 9, score: 88 },
  { student: 'Finn', hours: 11, score: 91 },
];

const evening = [
  { student: 'Gus', hours: 1, score: 49 },
  { student: 'Hana', hours: 3, score: 61 },
  { student: 'Ivo', hours: 6, score: 70 },
  { student: 'Jade', hours: 8, score: 76 },
  { student: 'Kai', hours: 10, score: 83 },
];

const online = [
  { student: 'Lea', hours: 2, score: 64 },
  { student: 'Milo', hours: 5, score: 68 },
  { student: 'Nia', hours: 6, score: 79 },
  { student: 'Omar', hours: 9, score: 85 },
];

const series: ScatterChartSeries[] = [
  { name: 'morning', label: 'Morning class', color: 'primary', data: morning },
  { name: 'evening', label: 'Evening class', color: 'info', data: evening },
  { name: 'online', label: 'Online class', color: 'warning', data: online },
];

const products = [
  { product: 'Lamp', price: 35, rating: 4.1, sold: 1200 },
  { product: 'Desk', price: 240, rating: 4.6, sold: 310 },
  { product: 'Chair', price: 160, rating: 3.8, sold: 540 },
  { product: 'Shelf', price: 90, rating: 4.3, sold: 860 },
  { product: 'Rug', price: 120, rating: 3.5, sold: 220 },
  { product: 'Clock', price: 25, rating: 4.4, sold: 1500 },
];

const meta: Meta<typeof ScatterChart> = {
  title: 'Charts/ScatterChart',
  component: ScatterChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Points placed by two values, x across and y up, in groups that differ by color and, if you like, by shape, with an optional third value as each point’s size for a bubble chart. A figure named by its label, with a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Study hours and exam scores',
    series,
    dataKey: { x: 'hours', y: 'score' },
    nameKey: 'student',
    xAxisLabel: 'Hours studied',
    yAxisLabel: 'Score',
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
    series: {
      control: false,
      description:
        'The groups of points, each with a name, label, color, shape and data',
    },
    dataKey: {
      control: false,
      description: 'The keys of each point that hold its x, y and z values',
    },
    nameKey: {
      control: 'text',
      description: 'A key of each point that names it',
    },
    pointSizeRange: {
      control: false,
      description: 'The smallest and largest point’s area when z sizes them',
    },
    grid: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical', 'both', 'none'],
      description: 'Which grid lines to draw',
    },
    hasXAxis: { control: 'boolean', description: 'Draws the x axis' },
    hasYAxis: { control: 'boolean', description: 'Draws the y axis' },
    xAxisLabel: {
      control: 'text',
      description: 'A title for the x axis, also heading the x values',
    },
    yAxisLabel: {
      control: 'text',
      description: 'A title for the y axis, also heading the y values',
    },
    zAxisLabel: {
      control: 'text',
      description: 'What the point sizes show, heading the z values',
    },
    xAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ XAxis',
    },
    yAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ YAxis',
    },
    referenceLines: {
      control: false,
      description: 'Lines across the chart at given x or y values',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the point under the pointer or keyboard focus',
    },
    tooltipProps: {
      control: false,
      description: 'Props passed to Recharts’ Tooltip',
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
      description: 'Writes each y and z value',
    },
    unit: { control: 'text', description: 'Written after every y and z value' },
    xValueFormatter: {
      control: false,
      description: 'Writes each x value',
    },
    xUnit: { control: 'text', description: 'Written after every x value' },
    labels: {
      control: false,
      description: 'The chart’s own headings, to translate them',
    },
    width: {
      control: 'text',
      description: 'Width in pixels, or a percentage of the container',
    },
    height: {
      control: 'number',
      description: 'Height in pixels, or a percentage of the container',
    },
    scatterProps: {
      control: false,
      description: 'Props passed to every Recharts Scatter',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ ScatterChart',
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
type Story = StoryObj<typeof ScatterChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Study hours and exam scores' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', {
      name: 'Study hours and exam scores',
    });
    // A header row, then a row per student.
    await expect(within(table).getAllByRole('row')).toHaveLength(16);
    const evening = canvas.getByRole('button', { name: 'Evening class' });
    await userEvent.click(evening);
    await expect(evening).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(evening);
    await expect(evening).toHaveAttribute('aria-pressed', 'true');
  },
};

export const SingleSeries: Story = {
  args: { series: [series[0]], hasLegend: false },
};

export const Shapes: Story = {
  args: {
    series: [
      { ...series[0], shape: 'circle' },
      { ...series[1], shape: 'triangle' },
      { ...series[2], shape: 'star' },
    ],
  },
};

export const EveryShape: Story = {
  args: {
    series: (
      [
        'circle',
        'cross',
        'diamond',
        'square',
        'star',
        'triangle',
        'wye',
      ] as const
    ).map((shape, index) => ({
      name: shape,
      label: shape,
      shape,
      data: [
        { hours: index + 1, score: 50 + index * 6 },
        { hours: index + 3, score: 56 + index * 6 },
      ],
    })),
    nameKey: undefined,
  },
};

export const Bubble: Story = {
  args: {
    label: 'Products by price, rating and sales',
    series: [
      { name: 'products', label: 'Products', color: 'link', data: products },
    ],
    dataKey: { x: 'price', y: 'rating', z: 'sold' },
    nameKey: 'product',
    xAxisLabel: 'Price',
    yAxisLabel: 'Rating',
    zAxisLabel: 'Units sold',
    pointSizeRange: [80, 1200],
    xValueFormatter: value => `$${value}`,
    yAxisProps: { domain: [3, 5] },
    scatterProps: { fillOpacity: 0.7 },
    hasLegend: false,
  },
};

export const UnnamedPoints: Story = { args: { nameKey: undefined } };

export const GridHorizontal: Story = { args: { grid: 'horizontal' } };

export const GridVertical: Story = { args: { grid: 'vertical' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const WithoutAxisTitles: Story = {
  args: { xAxisLabel: undefined, yAxisLabel: undefined },
};

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false, grid: 'none' },
};

export const AxisDomains: Story = {
  args: {
    xAxisProps: { domain: [0, 12] },
    yAxisProps: { domain: [40, 100] },
  },
};

export const ReferenceLines: Story = {
  args: {
    referenceLines: [
      { y: 70, label: 'Pass mark', color: 'danger' },
      { x: 6, label: 'Six hours' },
    ],
  },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['online'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['evening']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button
            size="small"
            onClick={() => setHidden(['morning', 'evening', 'online'])}
          >
            Hide all
          </Button>
        </Buttons>
        <ScatterChart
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
    label: 'Price and rating',
    series: [
      { name: 'products', label: 'Products', color: 'success', data: products },
    ],
    dataKey: { x: 'price', y: 'rating' },
    nameKey: 'product',
    xAxisLabel: 'Price',
    yAxisLabel: 'Rating',
    xValueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    valueFormatter: value => `${value.toFixed(1)} ★`,
    hasLegend: false,
  },
};

export const Units: Story = { args: { xUnit: ' h', unit: '%' } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <ScatterChart
        {...args}
        series={series.map(item => ({
          ...item,
          data: item.data.map(point => ({
            ...point,
            hours: point.hours + 0.5,
            score: point.score + 0.25,
          })),
        }))}
        showTable
      />
    </LocaleProvider>
  ),
};

export const TranslatedLabels: Story = {
  render: args => (
    <LocaleProvider locale="fr-FR">
      <ScatterChart
        {...args}
        label="Heures d’étude et notes"
        nameKey={undefined}
        series={[
          { ...series[0], label: 'Matin' },
          { ...series[1], label: 'Soir' },
          { ...series[2], label: 'En ligne' },
        ]}
        xAxisLabel="Heures"
        yAxisLabel="Note"
        labels={{ name: 'Nom', series: 'Groupe' }}
        showTable
      />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Scores rise with hours studied in every class; the evening class scores a little lower for the same hours.',
  },
};

export const BulmaShades: Story = {
  args: {
    series: [
      { ...series[0], color: 'primary-30' },
      { ...series[1], color: 'primary-50' },
      { ...series[2], color: 'primary-70' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    series: [
      { ...series[0], color: '#2a9d8f' },
      { ...series[1], color: 'hsl(12, 76%, 61%)' },
      { ...series[2], color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    series: series.map(item => ({ ...item, color: undefined })),
  },
};

export const ScatterPassThrough: Story = {
  args: {
    scatterProps: { fillOpacity: 0.6, stroke: 'var(--bulma-text)' },
    chartProps: { margin: { top: 20, right: 30, bottom: 10, left: 10 } },
  },
};

export const WithChildren: Story = {
  args: {
    children: (
      <ReferenceArea
        y1={70}
        y2={100}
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
      <ScatterChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
