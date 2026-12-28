import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { DateTimeRangeInput } from './DateTimeRangeInput';
import type { DateTimeRangeValue } from './DateTimeRangeInputBase';
import { Field } from './Field';
import { Control } from './Control';
import { Block } from '../elements/Block';
import { Button } from '../elements/Button';
import { Paragraph } from '../elements/Paragraph';
import { Pre } from '../elements/Pre';

const meta: Meta<typeof DateTimeRangeInput> = {
  title: 'Form/DateTimeRangeInput',
  component: DateTimeRangeInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "A range from one date and time to another in one field: two segmented inputs and one popover, with `DateRangeInput`'s calendar and a set of time wheels for each end. The end stays at or after the start.",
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
        "Bulma color for the field, the calendar's range and the wheels' selection band.",
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'Size of the field, the calendar and the wheels.',
    },
    hourFormat: {
      control: 'inline-radio',
      options: ['24', '12'],
      description: "`'12'` adds an AM/PM wheel.",
    },
    enableSeconds: {
      control: 'boolean',
      description: 'Show seconds, and order the two ends to the second.',
    },
    incrementMinutes: {
      control: 'number',
      description: 'Minute step of the wheels.',
    },
    monthsToShow: {
      control: 'number',
      description: 'How many months the calendar shows side by side.',
    },
    closeOnSelect: {
      control: 'boolean',
      description: "Close the popover once the range's days are picked.",
    },
    allowDisabledInRange: {
      control: 'boolean',
      description: 'Let the range run over disabled days.',
    },
    inline: {
      control: 'boolean',
      description: 'Render the calendar on the page, with no inputs.',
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
      description: 'Whether the popover with the calendar exists.',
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
type Story = StoryObj<typeof DateTimeRangeInput>;

/** A day `offset` days from today, at a time. */
const day = (offset: number, hours: number, minutes = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(hours, minutes, 0, 0);
  return d;
};

const stay = (): DateTimeRangeValue => [day(1, 15), day(4, 11)];

const moment = (d: Date | null, fallback: string) =>
  d
    ? d.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : fallback;
const describeRange = ([start, end]: DateTimeRangeValue) =>
  `${moment(start, 'no start')} to ${moment(end, 'no end')}`;

export const Default: Story = {
  args: {
    label: 'Booking',
    placeholder: 'YYYY-MM-DD HH:MM',
  },
};

export const Controlled: Story = {
  render: function Render() {
    const [range, setRange] = useState<DateTimeRangeValue>(stay);
    return (
      <Block>
        <DateTimeRangeInput label="Stay" value={range} onChange={setRange} />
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
          'The calendar commits a finished range of days, each with the time its end had. Typing and the wheels commit one end at a time, so a range half entered arrives as `[start, null]`, and a start moved past the end clears the end.',
      },
    },
  },
};

export const Inline: Story = {
  args: {
    label: 'Stay',
    inline: true,
    defaultValue: stay(),
  },
  parameters: {
    docs: {
      description: {
        story:
          'Inline, the calendar and its two time buttons sit on the page. Reset and Done belong to the popover, so they are left out.',
      },
    },
  },
};

export const Format12h: Story = {
  args: {
    label: 'Stay',
    hourFormat: '12',
    defaultValue: stay(),
  },
};

export const WithSeconds: Story = {
  args: {
    label: 'Recording',
    enableSeconds: true,
    defaultValue: [day(0, 9), day(0, 9, 30)],
  },
};

export const IncrementSteps: Story = {
  args: {
    label: 'Room booking',
    incrementMinutes: 15,
    defaultValue: [day(1, 10), day(1, 11, 30)],
    message: 'The wheels step by a quarter of an hour.',
  },
};

export const TwoMonths: Story = {
  args: {
    label: 'Stay',
    monthsToShow: 2,
    defaultValue: [day(2, 15), day(33, 11)],
  },
  parameters: {
    docs: {
      description: {
        story:
          '`monthsToShow` puts months side by side, as in `DateRangeInput`, so a range that crosses a month shows both its ends.',
      },
    },
  },
};

export const SameDay: Story = {
  args: {
    label: 'Meeting',
    defaultValue: [day(1, 10), day(1, 11)],
    message:
      "On one day the end's wheels skip the times before the start, and a start turned past the end clears it.",
  },
};

export const MinMax: Story = {
  args: {
    label: 'This week',
    min: day(0, 9),
    max: day(6, 18),
    message:
      'Neither end goes before 09:00 today or after 18:00 six days from now.',
  },
};

export const DisabledDates: Story = {
  render: () => (
    <Block>
      <DateTimeRangeInput
        label="Weekdays"
        shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
        message="A weekend can be neither end, and a range can't run over one."
      />
      <DateTimeRangeInput
        label="Weekday ends"
        shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
        allowDisabledInRange
        message="With allowDisabledInRange the range may run over a weekend."
      />
    </Block>
  ),
};

export const UnselectableTimes: Story = {
  args: {
    label: 'Office hours',
    unselectableTimes: (d: Date) => d.getHours() < 8 || d.getHours() >= 18,
    defaultValue: [day(1, 9), day(2, 17)],
    message: 'Neither end can be before 08:00 or from 18:00 on.',
  },
};

export const Sizes: Story = {
  render: () => (
    <Block>
      <DateTimeRangeInput label="Small" size="small" defaultValue={stay()} />
      <DateTimeRangeInput label="Normal" defaultValue={stay()} />
      <DateTimeRangeInput label="Medium" size="medium" defaultValue={stay()} />
      <DateTimeRangeInput label="Large" size="large" defaultValue={stay()} />
    </Block>
  ),
};

export const Colors: Story = {
  render: () => (
    <Block>
      <DateTimeRangeInput
        label="Primary"
        color="primary"
        defaultValue={stay()}
      />
      <DateTimeRangeInput label="Info" color="info" defaultValue={stay()} />
      <DateTimeRangeInput
        label="Success"
        color="success"
        defaultValue={stay()}
      />
      <DateTimeRangeInput
        label="Danger"
        color="danger"
        defaultValue={stay()}
        message="The end must be after the start."
        messageColor="danger"
        aria-invalid
      />
    </Block>
  ),
};

export const States: Story = {
  render: () => (
    <Block>
      <DateTimeRangeInput label="Disabled" disabled defaultValue={stay()} />
      <DateTimeRangeInput label="Read only" readOnly defaultValue={stay()} />
      <DateTimeRangeInput
        label="Loading"
        isLoading
        message="The spinner takes the launcher's place."
      />
    </Block>
  ),
};

export const ManualEntry: Story = {
  args: {
    label: 'Type the range',
    openOnFocus: false,
    message:
      'Type the digits of each segment. The arrow keys step it, and Alt+ArrowDown opens the popover.',
  },
};

export const Localized: Story = {
  args: {
    label: 'Aufenthalt',
    locale: 'de',
    firstDayOfWeek: 1,
    defaultValue: stay(),
    labels: {
      rangeStart: 'Beginn',
      rangeEnd: 'Ende',
      timeRangeStart: 'Beginn',
      timeRangeEnd: 'Ende',
      chooseDateTimeRange: 'Zeitraum wählen',
      reset: 'Zurücksetzen',
      done: 'Fertig',
    },
  },
};

export const MobileNative: Story = {
  args: {
    label: 'Stay',
    mobileNative: true,
    defaultValue: stay(),
    message:
      "Two native date-time inputs, as a phone gets by default. The end's min follows the start.",
  },
};

export const Clearable: Story = {
  args: {
    label: 'Booking',
    clearable: true,
    defaultValue: [new Date(2026, 5, 12, 15, 0), new Date(2026, 5, 15, 11, 0)],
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
    <Field label="Stay" horizontal>
      <Control hasIconsLeft iconLeftName="calendar-alt">
        <DateTimeRangeInput defaultValue={stay()} />
      </Control>
    </Field>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Inside your own `Field` and `Control` it renders neither, and the `Field`'s label names the group.",
      },
    },
  },
};

export const InForm: Story = {
  render: function Render() {
    const [sent, setSent] = useState('');
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setSent(JSON.stringify(Object.fromEntries(data.entries()), null, 2));
        }}
      >
        <DateTimeRangeInput
          label="Booking"
          name="booking"
          required
          defaultValue={stay()}
        />
        <Button type="submit" color="primary">
          Submit
        </Button>
        {sent && <Pre mt="4">{sent}</Pre>}
      </form>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'With a `name`, two hidden inputs submit `name[start]` and `name[end]` as `YYYY-MM-DDTHH:mm`.',
      },
    },
  },
};
