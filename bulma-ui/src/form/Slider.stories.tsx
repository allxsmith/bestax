import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Slider } from './Slider';
import { Field } from './Field';
import { Control } from './Control';
import { LocaleProvider } from '../helpers/LocaleProvider';
import { Button } from '../elements/Button';
import { Buttons } from '../elements/Buttons';
import { Group } from '../layout/Group';

const meta: Meta<typeof Slider> = {
  title: 'Form/Slider',
  component: Slider,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A range slider input for selecting a value or range. Supports sizes, colors, tooltips, ticks/marks, range mode (dual thumb), vertical orientation, and non-linear scale.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'number',
      description: 'Controlled value',
    },
    defaultValue: {
      control: 'number',
      description: 'Default value for uncontrolled usage',
    },
    min: {
      control: 'number',
      description: 'Minimum value',
    },
    max: {
      control: 'number',
      description: 'Maximum value',
    },
    step: {
      control: 'number',
      description: 'Step increment',
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'Size of the slider',
    },
    color: {
      control: 'select',
      options: ['primary', 'link', 'info', 'success', 'warning', 'danger'],
      description: 'Color variant',
    },
    isRounded: {
      control: 'boolean',
      description: 'Use rounded track ends',
    },
    isCircle: {
      control: 'boolean',
      description: 'Use larger circular thumb',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the slider is disabled',
    },
    showOutput: {
      control: 'boolean',
      description: 'Show current value tooltip (maps to tooltip="auto")',
    },
    tooltip: {
      control: 'select',
      options: ['auto', 'always', 'hidden'],
      description: 'Tooltip visibility mode',
    },
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'Slider orientation',
    },
    ticks: {
      control: 'boolean',
      description: 'Show tick marks at each step',
    },
    range: {
      control: 'boolean',
      description: 'Enable range (dual thumb) mode',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Slider>;

/**
 * Basic slider with default settings.
 */
export const Default: Story = {
  args: {
    'aria-label': 'Value',
    defaultValue: 50,
  },
};

/**
 * Slider with value tooltip on hover.
 */
export const WithOutput: Story = {
  render: function SliderWithOutput() {
    const [value, setValue] = useState(50);

    return (
      <div style={{ paddingTop: '2rem' }}>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          showOutput
          color="primary"
        />
        <p className="mt-4">
          Value: <strong>{value}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Slider with different colors.
 */
export const Colors: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {(
        ['primary', 'link', 'info', 'success', 'warning', 'danger'] as const
      ).map(color => (
        <div key={color}>
          <p className="mb-2" style={{ textTransform: 'capitalize' }}>
            {color}
          </p>
          <Slider aria-label="Value" defaultValue={60} color={color} />
        </div>
      ))}
    </div>
  ),
};

/**
 * Slider with different sizes.
 */
export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <p className="mb-2">Small</p>
        <Slider
          aria-label="Value"
          defaultValue={50}
          size="small"
          color="primary"
        />
      </div>
      <div>
        <p className="mb-2">Default</p>
        <Slider aria-label="Value" defaultValue={50} color="primary" />
      </div>
      <div>
        <p className="mb-2">Medium</p>
        <Slider
          aria-label="Value"
          defaultValue={50}
          size="medium"
          color="primary"
        />
      </div>
      <div>
        <p className="mb-2">Large</p>
        <Slider
          aria-label="Value"
          defaultValue={50}
          size="large"
          color="primary"
        />
      </div>
    </div>
  ),
};

/**
 * Slider with rounded track.
 */
export const Rounded: Story = {
  args: {
    'aria-label': 'Value',
    defaultValue: 50,
    isRounded: true,
    color: 'success',
  },
};

/**
 * Slider with larger circular thumb.
 */
export const Circle: Story = {
  args: {
    'aria-label': 'Value',
    defaultValue: 50,
    isCircle: true,
    color: 'info',
  },
};

/**
 * Disabled slider.
 */
export const Disabled: Story = {
  args: {
    'aria-label': 'Value',
    defaultValue: 30,
    disabled: true,
  },
};

/**
 * Custom range slider.
 */
export const CustomRange: Story = {
  render: function CustomRangeSlider() {
    const [value, setValue] = useState(500);

    return (
      <div style={{ paddingTop: '2rem' }}>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          min={0}
          max={1000}
          step={50}
          showOutput
          color="warning"
        />
        <p className="mt-4">
          Value: <strong>{value}</strong> (range: 0-1000, step: 50)
        </p>
      </div>
    );
  },
};

/**
 * Slider with formatted output.
 */
export const FormattedOutput: Story = {
  render: function FormattedSlider() {
    const [value, setValue] = useState(50);

    return (
      <div style={{ paddingTop: '2rem' }}>
        <Slider
          aria-label="Progress"
          value={value}
          onChange={setValue}
          showOutput
          formatOutput={v => `${v}%`}
          color="primary"
        />
        <p className="mt-4">
          Progress: <strong>{value}%</strong>
        </p>
      </div>
    );
  },
};

/**
 * Price range slider example.
 */
export const PriceRange: Story = {
  render: function PriceRangeSlider() {
    const [price, setPrice] = useState(100);

    return (
      <div style={{ maxWidth: '400px', paddingTop: '2rem' }}>
        <Slider
          label="Price Range"
          value={price}
          onChange={setPrice}
          min={0}
          max={500}
          step={10}
          showOutput
          formatOutput={v => `$${v}`}
          color="success"
        />
        <div className="is-flex is-justify-content-space-between mt-2">
          <span>$0</span>
          <span>$500</span>
        </div>
      </div>
    );
  },
};

/**
 * Volume control example.
 */
export const VolumeControl: Story = {
  render: function VolumeSlider() {
    const [volume, setVolume] = useState(70);

    return (
      <div style={{ maxWidth: '300px', paddingTop: '2rem' }}>
        <div className="is-flex is-align-items-center">
          <span className="icon mr-2">
            <i className="fas fa-volume-up" />
          </span>
          <Slider
            aria-label="Volume"
            value={volume}
            onChange={setVolume}
            showOutput
            formatOutput={v => `${v}%`}
            color="info"
            size="small"
          />
        </div>
      </div>
    );
  },
};

/**
 * Within a form field.
 */
export const InField: Story = {
  render: function SliderInField() {
    const [value, setValue] = useState(50);

    return (
      <Field label="Brightness">
        <div style={{ paddingTop: '1rem' }}>
          <Slider
            value={value}
            onChange={setValue}
            showOutput
            formatOutput={v => `${v}%`}
            color="primary"
          />
        </div>
        <p className="help">Adjust the brightness level</p>
      </Field>
    );
  },
};

/**
 * Controlled slider.
 */
export const Controlled: Story = {
  render: function ControlledSlider() {
    const [value, setValue] = useState(25);

    return (
      <div>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          color="primary"
        />
        <Buttons mt="4">
          <Button onClick={() => setValue(0)}>0</Button>
          <Button onClick={() => setValue(25)}>25</Button>
          <Button onClick={() => setValue(50)}>50</Button>
          <Button onClick={() => setValue(75)}>75</Button>
          <Button onClick={() => setValue(100)}>100</Button>
        </Buttons>
        <p className="mt-2">
          Current value: <strong>{value}</strong>
        </p>
      </div>
    );
  },
};

// ============================================================
// New stories for enhanced features
// ============================================================

/**
 * Tooltip always visible, even without hover/focus.
 */
export const TooltipAlways: Story = {
  render: function TooltipAlwaysSlider() {
    const [value, setValue] = useState(50);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          tooltip="always"
          showOutput
          color="primary"
        />
        <p className="mt-4">
          Value: <strong>{value}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Tooltip hidden — no tooltip even with showOutput.
 */
export const TooltipHidden: Story = {
  render: function TooltipHiddenSlider() {
    const [value, setValue] = useState(50);

    return (
      <div>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          tooltip="hidden"
          color="info"
        />
        <p className="mt-4">
          Value: <strong>{value}</strong> (tooltip hidden)
        </p>
      </div>
    );
  },
};

/**
 * Custom tooltip label using formatOutput with always-on tooltip.
 */
export const CustomTooltipLabel: Story = {
  render: function CustomTooltipSlider() {
    const [value, setValue] = useState(72);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <Slider
          aria-label="Temperature"
          value={value}
          onChange={setValue}
          tooltip="always"
          showOutput
          formatOutput={v => `${v}°F`}
          color="danger"
        />
        <p className="mt-4">
          Temperature: <strong>{value}°F</strong>
        </p>
      </div>
    );
  },
};

/**
 * Rounded thumb (isCircle) with output tooltip.
 */
export const RoundedThumb: Story = {
  render: function RoundedThumbSlider() {
    const [value, setValue] = useState(40);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          isCircle
          showOutput
          color="success"
        />
      </div>
    );
  },
};

/**
 * Tick marks at every step.
 */
export const Ticks: Story = {
  render: function TicksSlider() {
    const [value, setValue] = useState(50);

    return (
      <div style={{ paddingTop: '2rem' }}>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          min={0}
          max={100}
          step={10}
          ticks
          showOutput
          color="primary"
        />
        <p className="mt-4">
          Value: <strong>{value}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Custom tick marks with labels.
 */
export const TicksCustomLabels: Story = {
  render: function TicksCustomLabelsSlider() {
    const [value, setValue] = useState(50);

    const marks = [
      { value: 0, label: '0°C' },
      { value: 25, label: '25°C' },
      { value: 50, label: '50°C' },
      { value: 75, label: '75°C' },
      { value: 100, label: '100°C' },
    ];

    return (
      <div style={{ paddingBottom: '1rem' }}>
        <Slider
          aria-label="Temperature"
          value={value}
          onChange={setValue}
          marks={marks}
          showOutput
          formatOutput={v => `${v}°C`}
          color="danger"
        />
        <p className="mt-5">
          Temperature: <strong>{value}°C</strong>
        </p>
      </div>
    );
  },
};

/**
 * Discrete labeled selection with ticks (fan speed example).
 */
export const TicksFan: Story = {
  render: function TicksFanSlider() {
    const [value, setValue] = useState(2);

    const marks = [
      { value: 0, label: 'Off' },
      { value: 1, label: 'Low' },
      { value: 2, label: 'Med' },
      { value: 3, label: 'High' },
      { value: 4, label: 'Max' },
    ];

    return (
      <div style={{ paddingTop: '2rem', paddingBottom: '1rem' }}>
        <Slider
          label="Fan Speed"
          value={value}
          onChange={setValue}
          min={0}
          max={4}
          step={1}
          marks={marks}
          tooltip="always"
          showOutput
          formatOutput={v =>
            (marks.find(m => m.value === v)?.label as string) ?? `${v}`
          }
          color="info"
        />
      </div>
    );
  },
};

/**
 * Range slider with dual thumbs.
 */
export const RangeDefault: Story = {
  render: function RangeDefaultSlider() {
    const [value, setValue] = useState<[number, number]>([20, 80]);

    return (
      <div>
        <Slider
          range
          aria-label="Price range"
          value={value}
          onChange={setValue}
          color="primary"
        />
        <p className="mt-4">
          Range: <strong>{value[0]}</strong> – <strong>{value[1]}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Range slider with tooltip output.
 */
export const RangeWithOutput: Story = {
  render: function RangeWithOutputSlider() {
    const [value, setValue] = useState<[number, number]>([30, 70]);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <Slider
          range
          aria-label="Price range"
          value={value}
          onChange={setValue}
          showOutput
          color="success"
        />
        <p className="mt-4">
          Range: <strong>{value[0]}</strong> – <strong>{value[1]}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Range slider with minimum distance between thumbs.
 */
export const RangeMinDistance: Story = {
  render: function RangeMinDistanceSlider() {
    const [value, setValue] = useState<[number, number]>([20, 60]);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <Slider
          range
          aria-label="Price range"
          value={value}
          onChange={setValue}
          minDistance={10}
          showOutput
          color="warning"
        />
        <p className="mt-4">
          Range: <strong>{value[0]}</strong> – <strong>{value[1]}</strong> (min
          distance: 10)
        </p>
      </div>
    );
  },
};

/**
 * Practical price filter with range slider.
 */
export const RangePriceFilter: Story = {
  render: function RangePriceFilterSlider() {
    const [value, setValue] = useState<[number, number]>([100, 400]);

    return (
      <div style={{ maxWidth: '400px', paddingTop: '2.5rem' }}>
        <Slider
          range
          label="Price Filter"
          value={value}
          onChange={setValue}
          min={0}
          max={500}
          step={10}
          showOutput
          tooltip="always"
          formatOutput={v => `$${v}`}
          color="success"
        />
        <div className="is-flex is-justify-content-space-between mt-2">
          <span>$0</span>
          <span>$500</span>
        </div>
      </div>
    );
  },
};

/**
 * Vertical slider.
 */
export const Vertical: Story = {
  render: function VerticalSlider() {
    const [value, setValue] = useState(50);

    return (
      <div style={{ height: '250px', display: 'flex', gap: '2rem' }}>
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          orientation="vertical"
          color="primary"
        />
        <p>
          Value: <strong>{value}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Vertical slider with always-visible output.
 */
export const VerticalWithOutput: Story = {
  render: function VerticalWithOutputSlider() {
    const [value, setValue] = useState(60);

    return (
      <div
        style={{
          height: '250px',
          display: 'flex',
          gap: '3rem',
          paddingLeft: '1rem',
        }}
      >
        <Slider
          aria-label="Value"
          value={value}
          onChange={setValue}
          orientation="vertical"
          tooltip="always"
          showOutput
          color="info"
        />
        <p>
          Value: <strong>{value}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Vertical range slider with dual thumbs. The fill runs between the thumbs.
 */
export const VerticalRange: Story = {
  render: function VerticalRangeSlider() {
    const [value, setValue] = useState<[number, number]>([20, 70]);

    return (
      <Group gap={6} alignItems="flex-start">
        <Slider
          range
          aria-label="Price range"
          value={value}
          onChange={setValue}
          orientation="vertical"
          color="primary"
        />
        <p>
          Range: <strong>{value[0]}</strong> – <strong>{value[1]}</strong>
        </p>
      </Group>
    );
  },
};

/**
 * Non-linear (logarithmic) scale for display.
 */
export const NonLinearScale: Story = {
  render: function NonLinearScaleSlider() {
    const [value, setValue] = useState(5);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <Slider
          label="Exponential Scale"
          value={value}
          onChange={setValue}
          min={0}
          max={10}
          step={1}
          scale={x => Math.round(2 ** x)}
          tooltip="always"
          showOutput
          ticks
          color="warning"
        />
        <p className="mt-4">
          Raw value: <strong>{value}</strong>, Displayed:{' '}
          <strong>{Math.round(2 ** value)}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Accessibility demo with aria labels and getAriaValueText.
 */
export const Accessibility: Story = {
  render: function AccessibilitySlider() {
    const [value, setValue] = useState(50);

    return (
      <div style={{ paddingTop: '2.5rem' }}>
        <label className="label" id="temp-label">
          Room Temperature
        </label>
        <Slider
          value={value}
          onChange={setValue}
          min={60}
          max={85}
          step={1}
          tooltip="always"
          showOutput
          formatOutput={v => `${v}°F`}
          getAriaValueText={v => `${v} degrees Fahrenheit`}
          aria-labelledby="temp-label"
          color="danger"
        />
        <p className="mt-4">
          Temperature: <strong>{value}°F</strong>
        </p>
      </div>
    );
  },
};

// ============================================================
// Context-aware Field/Control stories
// ============================================================

/**
 * Standalone with label — Slider renders its own Field+Control wrapper automatically.
 */
export const WithLabel: Story = {
  render: () => <Slider label="Volume" />,
};

/**
 * Range with label — the label starts each thumb's accessible name, so the
 * thumbs read "Price range Minimum value" and "Price range Maximum value".
 */
export const RangeWithLabel: Story = {
  render: () => <Slider range label="Price range" defaultValue={[20, 80]} />,
};

/**
 * Range inside a labeled Field — the Field's label names both thumbs the same
 * way the Slider's own label does.
 */
export const RangeInLabeledField: Story = {
  render: () => (
    <Field label="Price range">
      <Slider range defaultValue={[20, 80]} />
    </Field>
  ),
};

/**
 * Range under a horizontal label wired by hand. The label sits on the outer
 * Field and the Slider in an inner one, which starts its own scope, so the
 * label is wired with `labelProps={{ htmlFor, id }}`. The `htmlFor` lands on
 * the low thumb, and the `id` starts both thumbs' names, "Price range Minimum
 * value" and "Price range Maximum value". Without that `id` they keep their
 * default names.
 */
export const RangeInHandWiredField: Story = {
  render: () => (
    <Field
      horizontal
      label="Price range"
      labelProps={{ htmlFor: 'price-range', id: 'price-range-label' }}
    >
      <Field.Body>
        <Field>
          <Slider range id="price-range" defaultValue={[20, 80]} />
        </Field>
      </Field.Body>
    </Field>
  ),
};

/**
 * Inside Field — the outer Field turns off Slider's auto Field rendering via context.
 * Demonstrates horizontal layout composition.
 */
export const WithFieldWrapper: Story = {
  render: () => (
    <Field horizontal label="Volume">
      <Field.Body>
        <Slider />
      </Field.Body>
    </Field>
  ),
};

/**
 * Full manual composition — Field+Control provided externally,
 * Slider renders just its raw element. The inner Field starts its own scope,
 * so the outer label is wired by hand with `labelProps={{ htmlFor, id }}` and a
 * matching `id` on the Slider.
 */
export const WithFieldControlWrapper: Story = {
  render: () => (
    <Field
      horizontal
      label="Volume"
      labelProps={{
        htmlFor: 'volume-field-control',
        id: 'volume-field-control-label',
      }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Slider id="volume-field-control" />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  ),
};

/**
 * On a right-to-left page the fill, the marks and the value bubble start
 * from the right, as the native range does.
 */
export const RightToLeft: Story = {
  render: () => (
    <LocaleProvider locale="ar" dir="rtl">
      <Slider label="مستوى" defaultValue={25} showOutput />
    </LocaleProvider>
  ),
};

/**
 * Form submission — Slider is HTML-form-compatible. In single-value mode pass
 * a `name` prop. In range mode use `nameLow` and `nameHigh` so each thumb
 * submits as its own form field.
 */
export const RangeWithNames: Story = {
  render: function SliderForm() {
    const [submitted, setSubmitted] = useState<string>('');
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
        }}
      >
        <Slider
          range
          label="Price range"
          nameLow="priceMin"
          nameHigh="priceMax"
          defaultValue={[20, 80]}
          showOutput
        />
        <div style={{ marginTop: '1.5rem' }}>
          <Button type="submit" color="primary">
            Submit
          </Button>
        </div>
        {submitted && <pre style={{ marginTop: '1rem' }}>{submitted}</pre>}
      </form>
    );
  },
};

/**
 * A Slider outside the form it submits with. Pass that form's `id` as `form`,
 * and both thumbs submit with it.
 */
export const RangeOutsideItsForm: Story = {
  render: function SliderOutsideItsForm() {
    const [submitted, setSubmitted] = useState<string>('');
    return (
      <>
        <Slider
          range
          label="Price range"
          form="slider-price-form"
          nameLow="priceMin"
          nameHigh="priceMax"
          defaultValue={[20, 80]}
          showOutput
        />
        <form
          id="slider-price-form"
          onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
          }}
        >
          <Buttons mt="5">
            <Button type="submit" color="primary">
              Submit
            </Button>
          </Buttons>
          {submitted && <pre>{submitted}</pre>}
        </form>
      </>
    );
  },
};
