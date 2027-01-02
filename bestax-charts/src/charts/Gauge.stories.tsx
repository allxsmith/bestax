import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Box,
  Button,
  Buttons,
  Cell,
  ConfigProvider,
  Grid,
  LocaleProvider,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { Gauge, type GaugeProps } from './Gauge';

const pressure = {
  label: 'Line pressure',
  value: 5.6,
  min: 0,
  max: 10,
  unit: ' bar',
  normalRange: [4, 7],
  limits: [
    { value: 1.5, label: 'Low limit', when: 'below' },
    { value: 8.5, label: 'High limit' },
  ],
  previousValue: 4.8,
  previousLabel: 'An hour ago',
} satisfies GaugeProps;

const meta: Meta<typeof Gauge> = {
  title: 'Charts/Gauge',
  component: Gauge,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'One reading against a scale, round or straight, with its normal range, its limits, the value in figures and its status in words. A figure named by its label, whose drawing is a meter, with a key to the marks and a data table screen readers read.',
      },
    },
  },
  args: pressure,
  argTypes: {
    label: {
      control: 'text',
      description: 'What the gauge shows; names it and captions its table',
    },
    description: {
      control: 'text',
      description: 'A sentence on what the gauge says, read with its name',
    },
    showLabel: {
      control: 'boolean',
      description: 'Shows the label above the gauge',
    },
    showTable: {
      control: 'boolean',
      description: 'Shows the data table below the gauge',
    },
    value: {
      control: 'number',
      description: 'The reading, or null for none',
    },
    min: { control: 'number', description: 'The low end of the scale' },
    max: { control: 'number', description: 'The high end of the scale' },
    shape: {
      control: 'inline-radio',
      options: ['round', 'straight'],
      description: 'Draws the scale as a ring or as a straight bar',
    },
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
      description: 'Which way a straight scale runs: across, or up',
    },
    normalRange: {
      control: 'object',
      description: 'The readings that are normal, low end first',
    },
    limits: {
      control: 'object',
      description: 'The values that are trouble to go past',
    },
    previousValue: {
      control: 'number',
      description: 'An earlier reading, drawn as a hollow pointer',
    },
    previousLabel: {
      control: 'text',
      description: 'What the earlier reading is called',
    },
    color: { control: 'text', description: 'The color of the normal range' },
    hasTicks: {
      control: 'boolean',
      description: 'Draws ticks with their values beside the scale',
    },
    tickCount: {
      control: 'number',
      description: 'About how many ticks the scale has',
    },
    showValue: {
      control: 'boolean',
      description: 'Writes the reading in figures',
    },
    showStatus: {
      control: 'boolean',
      description: 'Writes the reading’s status in words',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows a key to the marks',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the key sits',
    },
    startAngle: {
      control: 'number',
      description: 'Where a round scale starts, in degrees',
    },
    endAngle: {
      control: 'number',
      description: 'Where a round scale ends, in degrees',
    },
    labels: {
      control: false,
      description: 'The text the gauge writes itself, to translate',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value, the ticks’ among them',
    },
    unit: { control: 'text', description: 'Written after the values' },
    width: {
      control: 'text',
      description: 'Width in pixels, or a percentage of the container',
    },
    height: {
      control: 'number',
      description: 'The most a round gauge is tall, in pixels',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes to apply',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Gauge>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Line pressure' })
    ).toBeInTheDocument();
    const meter = canvas.getByRole('meter', { name: 'Line pressure' });
    await expect(meter).toHaveAttribute('aria-valuenow', '5.6');
    await expect(meter).toHaveAttribute('aria-valuetext', '5.6 bar, Normal');
    const table = canvas.getByRole('table', { name: 'Line pressure' });
    await expect(within(table).getAllByRole('row')).toHaveLength(8);
  },
};

export const AboveNormal: Story = { args: { value: 7.6, previousValue: 5.6 } };

export const LimitCrossed: Story = { args: { value: 9.2, previousValue: 7.6 } };

export const LowLimitCrossed: Story = {
  args: { value: 1.1, previousValue: 1.3 },
};

export const PointersMeet: Story = {
  args: { value: 5.6, previousValue: 5.6 },
};

export const NoReading: Story = { args: { value: null } };

export const OffTheScale: Story = {
  args: { value: 11.4, normalRange: undefined, limits: undefined },
};

export const BelowZero: Story = {
  args: {
    label: 'Coolant temperature',
    value: -18,
    min: -40,
    max: 60,
    unit: ' °C',
    normalRange: [-10, 25],
    limits: undefined,
    previousValue: 4,
    previousLabel: 'Last lap',
  },
};

export const LongValue: Story = {
  args: {
    label: 'Steam pressure',
    value: 12480.5,
    max: 20000,
    unit: ' kPa',
    normalRange: [9000, 14000],
    limits: [{ value: 17000, label: 'High limit' }],
    previousValue: 11900,
  },
};

export const HalfRing: Story = {
  args: { startAngle: 180, endAngle: 0 },
};

export const ShallowArc: Story = {
  args: { startAngle: 150, endAngle: 30, value: 0.4 },
};

export const FullTurn: Story = {
  args: { startAngle: 270, endAngle: -90 },
};

export const ValueOnly: Story = {
  args: {
    label: 'Fan speed',
    value: 1840,
    max: 3000,
    unit: ' rpm',
    normalRange: undefined,
    limits: undefined,
    previousValue: undefined,
  },
};

export const LimitsOnly: Story = {
  args: { normalRange: undefined, previousValue: undefined },
};

export const TwoHighLimits: Story = {
  args: {
    value: 8,
    limits: [
      { value: 7.5, label: 'Warning', color: 'warning' },
      { value: 9, label: 'Trip', color: 'danger' },
    ],
  },
};

export const Straight: Story = { args: { shape: 'straight' } };

export const StraightLimitCrossed: Story = {
  args: { shape: 'straight', value: 9.2, previousValue: 7.6 },
};

export const StraightPointersMeet: Story = {
  args: { shape: 'straight', value: 5.6, previousValue: 5.6 },
};

export const Upright: Story = {
  args: {
    label: 'Clean water',
    shape: 'straight',
    orientation: 'vertical',
    value: 150,
    max: 400,
    unit: ' L',
    normalRange: [180, 360],
    limits: [{ value: 80, label: 'Low limit', when: 'below' }],
    previousValue: 210,
    previousLabel: 'Yesterday',
  },
};

export const WithoutTicks: Story = { args: { hasTicks: false } };

export const MoreTicks: Story = { args: { tickCount: 11 } };

export const WithoutValueAndStatus: Story = {
  args: { showValue: false, showStatus: false },
};

export const WithoutLegend: Story = { args: { hasLegend: false } };

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const CaptionAndTable: Story = {
  args: {
    showLabel: true,
    showTable: true,
    description: 'The pressure is normal, and a little up on an hour ago.',
  },
};

export const Color: Story = {
  args: {
    color: 'info',
    limits: [{ value: 8.5, label: 'High limit', color: '#8a2be2' }],
  },
};

export const CurrencyFormat: Story = {
  args: {
    label: 'Cost per hour',
    value: 42.5,
    max: 80,
    unit: undefined,
    normalRange: [20, 50],
    limits: [{ value: 65, label: 'Budget' }],
    previousValue: undefined,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(value),
  },
};

export const FixedSize: Story = { args: { width: 160 } };

const wall: GaugeProps[] = [
  { ...pressure, label: 'Pressure' },
  {
    label: 'Coolant',
    value: -18,
    min: -40,
    max: 60,
    unit: ' °C',
    normalRange: [-10, 25],
  },
  {
    label: 'Steam',
    value: 12480.5,
    max: 20000,
    unit: ' kPa',
    normalRange: [9000, 14000],
    limits: [{ value: 17000, label: 'High limit' }],
  },
  {
    label: 'Oxygen',
    value: 20.9,
    min: 15,
    max: 25,
    unit: '%',
    normalRange: [19.5, 23.5],
  },
  {
    label: 'Battery',
    value: 12,
    unit: '%',
    normalRange: [40, 100],
    limits: [{ value: 20, label: 'Low limit', when: 'below' }],
  },
  {
    label: 'Fan',
    value: null,
    max: 3000,
    unit: ' rpm',
    normalRange: [900, 2400],
  },
];

export const WallOfSix: Story = {
  render: () => (
    <Grid minCol={6} gap={3}>
      {wall.map(gauge => (
        <Cell key={gauge.label}>
          <Box p="3" className="has-text-centered">
            <Gauge {...gauge} showLabel hasLegend={false} />
          </Box>
        </Cell>
      ))}
    </Grid>
  ),
};

export const LiveStatus: Story = {
  render: function LiveExample(args) {
    const [value, setValue] = useState(5.6);
    const high = value > 8.5;
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setValue(high ? 5.6 : 9.2)}>
            {high ? 'Release pressure' : 'Raise pressure'}
          </Button>
        </Buttons>
        <Gauge {...args} value={value} />
        <StatusRegion
          items={
            high
              ? [{ id: 'high', text: 'Line pressure: high limit crossed' }]
              : []
          }
          describe={item => item.text}
        />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button'));
    await expect(canvas.getByRole('meter')).toHaveAttribute(
      'aria-valuetext',
      '9.2 bar, High limit crossed'
    );
    await expect(
      await canvas.findByText('Line pressure: high limit crossed')
    ).toBeInTheDocument();
  },
};

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <Gauge
        {...args}
        label="Leitungsdruck"
        previousLabel="Vor einer Stunde"
        limits={[
          { value: 1.5, label: 'Untergrenze', when: 'below' },
          { value: 8.5, label: 'Obergrenze' },
        ]}
        labels={{
          normal: 'Normal',
          range: (low, high) => `${low} bis ${high}`,
          limitCrossed: label => `${label} überschritten`,
          aboveLimit: value => `Über ${value}`,
          belowLimit: value => `Unter ${value}`,
          measure: 'Größe',
          value: 'Wert',
          reading: 'Messwert',
          status: 'Status',
          normalRange: 'Normalbereich',
          scale: 'Skala',
        }}
        showTable
      />
    </LocaleProvider>
  ),
};

export const RightToLeft: Story = {
  render: args => (
    <LocaleProvider dir="rtl">
      <Gauge {...args} {...BelowZero.args} shape="straight" />
      <Gauge {...args} {...BelowZero.args} />
    </LocaleProvider>
  ),
};

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <Gauge {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
