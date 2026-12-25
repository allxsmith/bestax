import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TimeRangeInput } from './TimeRangeInput';
import type { TimeRangeValue } from './TimeRangeInputBase';
import { Field } from './Field';
import { Control } from './Control';
import { Block } from '../elements/Block';
import { Button } from '../elements/Button';
import { Paragraph } from '../elements/Paragraph';
import { Pre } from '../elements/Pre';

const meta: Meta<typeof TimeRangeInput> = {
  title: 'Form/TimeRangeInput',
  component: TimeRangeInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A start and end time in one field: two segmented inputs and one popover with a set of wheels for each end. The end stays at or after the start unless `allowOvernight` lets the range run over midnight.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: {
      control: 'select',
      options: [
        undefined,
        'primary',
        'link',
        'info',
        'success',
        'warning',
        'danger',
      ],
      description:
        "Bulma color for the field, and for the wheels' selection band.",
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'Size of the field and the wheels.',
    },
    hourFormat: {
      control: 'inline-radio',
      options: ['24', '12'],
      description: "`'12'` adds an AM/PM wheel to each end.",
    },
    enableSeconds: {
      control: 'boolean',
      description: 'Show seconds, and order the two ends to the second.',
    },
    incrementMinutes: {
      control: 'number',
      description: 'Minute step of the wheels.',
    },
    allowOvernight: {
      control: 'boolean',
      description:
        'Let the end come before the start, for a range over midnight.',
    },
    inline: {
      control: 'boolean',
      description: 'Render the wheels on the page, with no inputs.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable both inputs and the launcher.',
    },
    readOnly: {
      control: 'boolean',
      description: 'Make both inputs read-only and keep the popover closed.',
    },
    editable: {
      control: 'boolean',
      description: 'Allow segmented typing in both inputs.',
    },
    popover: {
      control: 'boolean',
      description: 'Whether the popover with the wheels exists.',
    },
    isLoading: {
      control: 'boolean',
      description: 'Show a spinner on the Control, in place of the launcher.',
    },
    isRounded: {
      control: 'boolean',
      description: 'Round the field.',
    },
    openOnFocus: {
      control: 'boolean',
      description: 'Open the popover as focus arrives in the field.',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder for both inputs.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof TimeRangeInput>;

const today = (hours: number, minutes = 0) => {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
};

const workday = (): TimeRangeValue => [today(9), today(17, 30)];

const clock = (d: Date | null, fallback: string) =>
  d
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : fallback;
const describeRange = ([start, end]: TimeRangeValue) =>
  `${clock(start, 'no start')} to ${clock(end, 'no end')}`;

export const Default: Story = {
  args: {
    label: 'Opening hours',
    placeholder: 'HH:MM',
  },
};

export const Controlled: Story = {
  render: function Render() {
    const [range, setRange] = useState<TimeRangeValue>(workday);
    return (
      <Block>
        <TimeRangeInput label="Shift" value={range} onChange={setRange} />
        <Paragraph>Selected: {describeRange(range)}</Paragraph>
        <Button size="small" onClick={() => setRange([null, null])}>
          Clear
        </Button>
      </Block>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          '`onChange` fires as each end changes, so a range half entered arrives as `[start, null]`. A start moved past the end clears the end.',
      },
    },
  },
};

export const Inline: Story = {
  args: {
    label: 'Opening hours',
    inline: true,
    defaultValue: workday(),
  },
};

export const Format12h: Story = {
  args: {
    label: 'Opening hours',
    hourFormat: '12',
    defaultValue: workday(),
  },
};

export const WithSeconds: Story = {
  args: {
    label: 'Clip',
    enableSeconds: true,
    defaultValue: [today(0, 1), today(0, 4)],
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `enableSeconds` each end shows seconds, and the two are ordered to the second.',
      },
    },
  },
};

export const IncrementSteps: Story = {
  args: {
    label: 'Meeting',
    incrementMinutes: 15,
    defaultValue: [today(10), today(10, 45)],
    message: 'The wheels step by a quarter of an hour.',
  },
};

export const Overnight: Story = {
  render: () => (
    <Block>
      <TimeRangeInput
        label="Night shift"
        allowOvernight
        defaultValue={[today(22), today(6)]}
        message="With allowOvernight the end may come before the start, and reads as the next day's."
      />
      <TimeRangeInput
        label="Day shift"
        defaultValue={[today(9), today(17)]}
        message="Without it the end wheels skip the times before the start."
      />
    </Block>
  ),
};

export const MinMax: Story = {
  render: () => (
    <TimeRangeInput
      label="During opening hours"
      min={today(8)}
      max={today(20)}
      defaultValue={[today(9), today(12)]}
      message="Both ends stay between 08:00 and 20:00."
    />
  ),
};

export const UnselectableTimes: Story = {
  render: () => (
    <TimeRangeInput
      label="Booking"
      unselectableTimes={d => d.getHours() === 12}
      defaultValue={[today(10), today(11)]}
      message="Neither end can be in the lunch hour, though the range can run over it."
    />
  ),
};

export const Sizes: Story = {
  render: () => (
    <Block>
      <TimeRangeInput label="Small" controlSize="small" size="small" />
      <TimeRangeInput label="Default" />
      <TimeRangeInput label="Medium" controlSize="medium" size="medium" />
      <TimeRangeInput label="Large" controlSize="large" size="large" />
    </Block>
  ),
};

export const Colors: Story = {
  render: () => (
    <Block>
      {(['primary', 'info', 'success', 'warning', 'danger'] as const).map(
        color => (
          <TimeRangeInput
            key={color}
            label={color}
            color={color}
            defaultValue={workday()}
          />
        )
      )}
    </Block>
  ),
};

export const States: Story = {
  render: () => (
    <Block>
      <TimeRangeInput label="Disabled" disabled defaultValue={workday()} />
      <TimeRangeInput label="Read only" readOnly defaultValue={workday()} />
      <TimeRangeInput
        label="Loading"
        isLoading
        message="The spinner takes the launcher's place."
      />
    </Block>
  ),
};

export const ManualEntry: Story = {
  args: {
    label: 'Type the times',
    openOnFocus: false,
    placeholder: 'HH:MM',
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `openOnFocus` off, both inputs are for typing: segments step with the arrow keys and fill from digits, and `Tab` moves from the start to the end. The launcher, or `Alt+ArrowDown`, opens the wheels, and `Alt+ArrowUp` closes them.',
      },
    },
  },
};

export const Localized: Story = {
  args: {
    label: 'Horaires',
    locale: 'fr-FR',
    placeholder: 'HH:MM',
    defaultValue: workday(),
    labels: {
      timeRangeStart: 'Ouverture',
      timeRangeEnd: 'Fermeture',
      rangeSeparator: 'à',
      chooseTimeRange: 'Choisir les horaires',
      hours: 'heures',
      minutes: 'minutes',
      ok: 'OK',
      cancel: 'Annuler',
    },
  },
};

export const MobileNative: Story = {
  args: {
    label: 'Opening hours',
    mobileNative: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          "Forced on here. With the default `'auto'`, touch devices with a small screen get two native time inputs, the end bounded by the start.",
      },
    },
  },
};

export const Clearable: Story = {
  args: {
    label: 'Opening hours',
    clearable: true,
    defaultValue: [new Date(2026, 5, 12, 9, 0), new Date(2026, 5, 12, 17, 0)],
  },
  parameters: {
    docs: {
      description: {
        story:
          '`clearable` shows a clear button while the field holds a value. It calls `onChange` with `[null, null]` and leaves focus on the start input.',
      },
    },
  },
};

export const Composed: Story = {
  render: () => (
    <Field label="Opening hours">
      <Control>
        <TimeRangeInput />
      </Control>
    </Field>
  ),
};

export const InForm: Story = {
  render: function Render() {
    const [entries, setEntries] = useState('');
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setEntries(JSON.stringify(Array.from(data.entries()), null, 2));
        }}
      >
        <TimeRangeInput
          label="Opening hours"
          name="hours"
          defaultValue={workday()}
          required
        />
        <Button type="submit" color="primary">
          Submit
        </Button>
        {entries && <Pre mt="3">{entries}</Pre>}
      </form>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Two hidden inputs submit the range as `hours[start]` and `hours[end]`, in `HH:mm`. `startName` and `endName` rename either one.',
      },
    },
  },
};
