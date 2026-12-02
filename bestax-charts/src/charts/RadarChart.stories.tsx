import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Button,
  Buttons,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { RadarChart, type RadarChartSeries } from './RadarChart';

const skills = [
  { skill: 'Speed', ana: 82, ben: 61, cam: 70 },
  { skill: 'Strength', ana: 54, ben: 88, cam: 66 },
  { skill: 'Stamina', ana: 76, ben: 72, cam: 90 },
  { skill: 'Agility', ana: 90, ben: 48, cam: 74 },
  { skill: 'Accuracy', ana: 68, ben: 79, cam: 58 },
  { skill: 'Teamwork', ana: 72, ben: 84, cam: 81 },
];

const series: RadarChartSeries[] = [
  { name: 'ana', label: 'Ana', color: 'primary' },
  { name: 'ben', label: 'Ben', color: 'info' },
  { name: 'cam', label: 'Cam', color: 'warning' },
];

const budget = [
  { area: 'Housing', planned: 1400, spent: 1450 },
  { area: 'Food', planned: 600, spent: 720 },
  { area: 'Transport', planned: 300, spent: 260 },
  { area: 'Leisure', planned: 250, spent: 410 },
  { area: 'Savings', planned: 500, spent: 350 },
];

const meta: Meta<typeof RadarChart> = {
  title: 'Charts/RadarChart',
  component: RadarChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Each series drawn as a shape through its values on spokes, one spoke per category, to compare a few measures at a glance. A figure named by its label, with a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Player skills',
    data: skills,
    dataKey: 'skill',
    series,
    angleAxisLabel: 'Skill',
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
        'The series to draw, each with a name, label, color, fill opacity and dashes',
    },
    grid: {
      control: 'inline-radio',
      options: ['polygon', 'circle', 'none'],
      description: 'The grid’s shape',
    },
    hasAngleAxis: {
      control: 'boolean',
      description: 'Writes the categories around the chart',
    },
    hasRadiusAxis: {
      control: 'boolean',
      description: 'Draws the value scale up from the center',
    },
    hasDots: { control: 'boolean', description: 'Draws a dot at each value' },
    fillOpacity: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      description: 'How opaque each series’ fill is',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each value beside its point',
    },
    angleAxisLabel: {
      control: 'text',
      description: 'What the categories are; heads the table’s first column',
    },
    angleAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ PolarAngleAxis',
    },
    radiusAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ PolarRadiusAxis',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the values under the pointer or keyboard focus',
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
      description: 'Writes each value on the scale, tooltip, labels and table',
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
    radarProps: {
      control: false,
      description: 'Props passed to every Recharts Radar',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ RadarChart',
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
type Story = StoryObj<typeof RadarChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Player skills' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Player skills' });
    await expect(within(table).getAllByRole('row')).toHaveLength(7);
    const ben = canvas.getByRole('button', { name: 'Ben' });
    await userEvent.click(ben);
    await expect(ben).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(ben);
    await expect(ben).toHaveAttribute('aria-pressed', 'true');
  },
};

export const SingleSeries: Story = {
  args: { series: [series[0]], hasLegend: false },
};

export const CircleGrid: Story = { args: { grid: 'circle' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const RadiusAxis: Story = {
  args: { hasRadiusAxis: true, radiusAxisProps: { domain: [0, 100] } },
};

export const WithoutAngleAxis: Story = { args: { hasAngleAxis: false } };

export const Dots: Story = { args: { hasDots: true } };

export const WithLabels: Story = {
  args: { series: [series[0]], showLabels: true, hasLegend: false },
};

export const OutlinesOnly: Story = { args: { fillOpacity: 0 } };

export const SeriesFillOpacity: Story = {
  args: {
    series: [
      { ...series[0], fillOpacity: 0.6 },
      { ...series[1], fillOpacity: 0.1 },
      { ...series[2], fillOpacity: 0 },
    ],
  },
};

export const DashedSeries: Story = {
  args: {
    label: 'Budget, planned and spent',
    data: budget,
    dataKey: 'area',
    angleAxisLabel: 'Area',
    series: [
      {
        name: 'planned',
        label: 'Planned (dashed)',
        color: 'grey',
        fillOpacity: 0,
        strokeDasharray: '6 4',
      },
      { name: 'spent', label: 'Spent', color: 'danger' },
    ],
    hasDots: true,
  },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['cam'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['ben']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button size="small" onClick={() => setHidden(['ana', 'ben', 'cam'])}>
            Hide all
          </Button>
        </Buttons>
        <RadarChart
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
    label: 'Budget, planned and spent',
    data: budget,
    dataKey: 'area',
    angleAxisLabel: 'Area',
    series: [
      { name: 'planned', label: 'Planned', color: 'link' },
      { name: 'spent', label: 'Spent', color: 'danger' },
    ],
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    hasRadiusAxis: true,
  },
};

export const Unit: Story = {
  args: { unit: '%', hasRadiusAxis: true, showTable: true },
};

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <RadarChart
        {...args}
        data={skills.map(row => ({ ...row, ana: row.ana + 0.5 }))}
        hasRadiusAxis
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
      'Ana leads on speed and agility, Ben on strength, and Cam on stamina.',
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
  args: { series: series.map(item => ({ ...item, color: undefined })) },
};

export const RadarPassThrough: Story = {
  args: {
    radarProps: { strokeWidth: 3 },
    chartProps: { outerRadius: '65%', startAngle: 0, endAngle: 360 },
    angleAxisProps: { tickFormatter: (skill: string) => skill.toUpperCase() },
  },
};

export const WithChildren: Story = {
  args: {
    series: [series[0]],
    hasLegend: false,
    children: (
      <text
        x="50%"
        y={16}
        textAnchor="middle"
        fill="var(--bulma-text-weak)"
        fontSize={12}
      >
        Season average
      </text>
    ),
  },
};

export const FixedSize: Story = { args: { width: 360, height: 280 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <RadarChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
