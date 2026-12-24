import { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, within } from 'storybook/test';
import Radio from './Radio';
import Radios from './Radios';
import { Field } from './Field';
import { Control } from './Control';
import { Button } from '../elements/Button';

const meta: Meta<typeof Radios> = {
  title: 'Form/Radios',
  component: Radios,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A wrapper component that groups multiple Radio buttons together with proper spacing.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Radios>;

export const Default: Story = {
  render: () => (
    <Radios>
      <Radio name="event">Attend</Radio>
      <Radio name="event">Decline</Radio>
      <Radio name="event">Tentative</Radio>
    </Radios>
  ),
};

export const WithColors: Story = {
  render: () => (
    <Radios>
      <Radio name="color-group" color="primary">
        Primary
      </Radio>
      <Radio name="color-group" color="info">
        Info
      </Radio>
      <Radio name="color-group" color="success">
        Success
      </Radio>
    </Radios>
  ),
};

/**
 * `disabled` on the group disables every radio in it. A radio's own
 * `disabled={false}` would keep that one enabled.
 */
export const DisabledGroup: Story = {
  render: () => (
    <Radios aria-label="RSVP" name="disabled-group" disabled>
      <Radio value="attend">Attend</Radio>
      <Radio value="decline">Decline</Radio>
      <Radio value="tentative">Tentative</Radio>
    </Radios>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(radio).toBeDisabled();
    }
  },
};

/**
 * `onFocus` and `onBlur` are for the group as a whole: each fires once, as
 * focus enters and as it leaves, and not as an arrow key moves focus from
 * one radio to the next.
 */
export const FocusAndBlur: Story = {
  render: function FocusAndBlurStory() {
    const [events, setEvents] = useState<string[]>([]);
    return (
      <>
        <Radios
          label="RSVP"
          name="focus-and-blur"
          onFocus={() => setEvents(seen => [...seen, 'focus'])}
          onBlur={() => setEvents(seen => [...seen, 'blur'])}
          message={`Group events: ${events.join(', ') || 'none yet'}`}
        >
          <Radio value="attend">Attend</Radio>
          <Radio value="decline">Decline</Radio>
        </Radios>
        <Button>After the group</Button>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first, second] = canvas.getAllByRole('radio');
    first.focus();
    second.focus();
    await canvas.findByText('Group events: focus');
    canvas.getByRole('button', { name: 'After the group' }).focus();
    await canvas.findByText('Group events: focus, blur');
  },
};

// ============================================================
// Context-aware Field/Control stories
// ============================================================

/**
 * Standalone with label — Radios renders its own Field+Control wrapper automatically.
 */
export const WithLabel: Story = {
  render: () => (
    <Radios label="Color">
      <Radio name="color" value="red">
        Red
      </Radio>
      <Radio name="color" value="blue">
        Blue
      </Radio>
    </Radios>
  ),
};

/**
 * Inside Field — the outer Field turns off Radios' auto Field rendering via context.
 * Demonstrates horizontal layout composition.
 */
export const WithFieldWrapper: Story = {
  render: () => (
    <Field
      horizontal
      label="Color"
      labelProps={{ id: 'color-label', htmlFor: undefined }}
    >
      <Field.Body>
        <Field>
          <Radios aria-labelledby="color-label">
            <Radio name="color" value="red">
              Red
            </Radio>
            <Radio name="color" value="blue">
              Blue
            </Radio>
          </Radios>
        </Field>
      </Field.Body>
    </Field>
  ),
};

/**
 * Full manual composition — Field+Control provided externally,
 * Radios renders just its raw element.
 */
export const WithFieldControlWrapper: Story = {
  render: () => (
    <Field
      horizontal
      label="Color"
      labelProps={{ id: 'color-label-control', htmlFor: undefined }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Radios aria-labelledby="color-label-control">
              <Radio name="color" value="red">
                Red
              </Radio>
              <Radio name="color" value="blue">
                Blue
              </Radio>
            </Radios>
          </Control>
        </Field>
      </Field.Body>
    </Field>
  ),
};

/**
 * As a fieldset: `as="fieldset"` renders the group's own Field as a native
 * `<fieldset role="radiogroup">` with the label as its `<legend>`, which names
 * the group with no ids to wire. Horizontal, the legend is the label column.
 */
export const AsFieldset: Story = {
  render: () => (
    <>
      <Radios as="fieldset" label="Color" name="color-fieldset">
        <Radio value="red">Red</Radio>
        <Radio value="blue">Blue</Radio>
      </Radios>
      <Radios as="fieldset" horizontal label="RSVP" name="rsvp-fieldset">
        <Radio value="yes">Yes</Radio>
        <Radio value="no">No</Radio>
      </Radios>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('radiogroup', { name: 'RSVP' });
    await expect(group.tagName).toBe('FIELDSET');
  },
};

/**
 * Form submission — Radios is HTML-form-compatible. Pass a `name` prop on the
 * group and every child Radio inherits it via React context (works at any
 * nesting depth, including custom wrapper components). The selected value
 * submits as `name=value` in FormData.
 */
export const WithName: Story = {
  render: function RadiosForm() {
    const [submitted, setSubmitted] = useState<string>('');
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
        }}
      >
        <Radios name="color">
          <Radio value="red" defaultChecked>
            Red
          </Radio>
          <Radio value="green">Green</Radio>
          <Radio value="blue">Blue</Radio>
        </Radios>
        <div style={{ marginTop: '1rem' }}>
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
 * Same `name` propagation works through any wrapper component — the inherited
 * name reaches Radios wrapped in custom layout components, fragments, and
 * conditionals. This is the advantage of using context over child cloning.
 */
export const WithNameThroughWrappers: Story = {
  render: function RadiosWrappedForm() {
    const [submitted, setSubmitted] = useState<string>('');
    // eslint-disable-next-line @eslint-react/no-nested-component-definitions -- demo-only story component
    const RadioCard = ({ value, label }: { value: string; label: string }) => (
      <div
        style={{
          padding: '0.5rem',
          border: '1px solid #ddd',
          borderRadius: 4,
          marginBottom: '0.5rem',
        }}
      >
        <Radio value={value}>{label}</Radio>
      </div>
    );
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
        }}
      >
        <Radios name="plan">
          <RadioCard value="basic" label="Basic — $9/mo" />
          <RadioCard value="pro" label="Pro — $29/mo" />
          <RadioCard value="enterprise" label="Enterprise — Contact us" />
        </Radios>
        <div style={{ marginTop: '1rem' }}>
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
 * Controlled group — parent owns the selected value via state. The group's
 * `value` prop sets which Radio is checked, and `onChange` fires when the
 * user picks a different one. This is the same pattern as MUI's RadioGroup,
 * Radix's RadioGroup, and React Aria's RadioGroup.
 */
export const ControlledGroup: Story = {
  render: function ControlledRadiosDemo() {
    const [color, setColor] = useState('red');
    return (
      <div>
        <Radios name="color" value={color} onChange={setColor}>
          <Radio value="red">Red</Radio>
          <Radio value="green">Green</Radio>
          <Radio value="blue">Blue</Radio>
        </Radios>
        <p style={{ marginTop: '1rem' }}>
          Selected: <strong>{color}</strong>
        </p>
      </div>
    );
  },
};

/**
 * Uncontrolled group — the group manages selection state internally. Pass
 * `defaultValue` for the initial selection and `onChange` to be notified of
 * changes. The component's internal state is the source of truth.
 */
export const UncontrolledGroup: Story = {
  render: function UncontrolledRadiosDemo() {
    const [lastChange, setLastChange] = useState<string>('');
    return (
      <div>
        <Radios name="size" defaultValue="md" onChange={setLastChange}>
          <Radio value="sm">Small</Radio>
          <Radio value="md">Medium</Radio>
          <Radio value="lg">Large</Radio>
        </Radios>
        {lastChange && (
          <p style={{ marginTop: '1rem' }}>
            Last selected: <strong>{lastChange}</strong>
          </p>
        )}
      </div>
    );
  },
};

export const CompoundUsage: Story = {
  render: () => (
    <Radios name="color" label="Favorite color">
      <Radios.Radio value="red">Red</Radios.Radio>
      <Radios.Radio value="green">Green</Radios.Radio>
      <Radios.Radio value="blue">Blue</Radios.Radio>
    </Radios>
  ),
};
