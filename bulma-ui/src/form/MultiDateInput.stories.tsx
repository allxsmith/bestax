import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { MultiDateInput } from './MultiDateInput';
import { Field } from './Field';
import { Control } from './Control';
import { Block } from '../elements/Block';
import { Button } from '../elements/Button';
import { Paragraph } from '../elements/Paragraph';
import { Pre } from '../elements/Pre';

const meta: Meta<typeof MultiDateInput> = {
  title: 'Form/MultiDateInput',
  component: MultiDateInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Several dates in one field. A click on a day in the popover calendar adds it, another takes it out, and the field lists what is picked in date order.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    presets: {
      control: false,
      description: 'Ready-made values in a list of buttons beside the calendar',
    },
    maxSelected: {
      control: { type: 'number', min: 1 },
      description: 'How many dates can be picked.',
    },
    granularity: {
      control: 'inline-radio',
      options: ['day', 'week', 'month', 'quarter', 'year'],
      description: 'Picks days, weeks, months, quarters or years.',
    },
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
      description: 'Bulma color for the field and the picked days.',
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'Size of the field and the calendar.',
    },
    inline: {
      control: 'boolean',
      description: 'Render the calendar on the page, with no field.',
    },
    weekNumbers: {
      control: 'boolean',
      description: 'Add a column of week numbers before the days.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable the field and the launcher.',
    },
    readOnly: {
      control: 'boolean',
      description: 'Show the dates and keep the popover closed.',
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
    closeOnSelect: {
      control: 'boolean',
      description: 'Close the popover after each pick.',
    },
    placeholder: {
      control: 'text',
      description: 'Text the field shows with nothing picked.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof MultiDateInput>;

/** Three days in one month. */
const picked = [
  new Date(2026, 10, 10),
  new Date(2026, 10, 12),
  new Date(2026, 10, 20),
];

export const Default: Story = {
  args: {
    label: 'Days off',
    placeholder: 'Pick your days',
  },
};

export const Controlled: Story = {
  render: function Render() {
    const [days, setDays] = useState<Date[]>(picked);
    return (
      <Block>
        <MultiDateInput label="Days off" value={days} onChange={setDays} />
        <Paragraph>Picked: {days.length}</Paragraph>
        <Button size="small" onClick={() => setDays([])}>
          Clear
        </Button>
      </Block>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    // The grid shows 12 December too, after 12 November.
    await userEvent.click(canvas.getByRole('gridcell', { name: '17' }));
    await userEvent.click(canvas.getAllByRole('gridcell', { name: '12' })[0]);
    await expect(canvas.getByRole('combobox')).toHaveValue(
      '2026-11-10, 2026-11-17, 2026-11-20'
    );
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('combobox')).toHaveFocus();
  },
};

export const MaxSelected: Story = {
  args: {
    label: 'Preferred dates',
    message: 'Pick up to three.',
    maxSelected: 3,
    inline: true,
    defaultValue: picked,
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `maxSelected` picked, only a picked day can be clicked, to take it out. The keys still move through the others.',
      },
    },
  },
};

export const Inline: Story = {
  args: {
    label: 'Days off',
    inline: true,
    defaultValue: picked,
  },
};

export const Granularities: Story = {
  render: () => (
    <Block>
      <MultiDateInput
        label="Sprint weeks"
        granularity="week"
        firstDayOfWeek={1}
        weekNumbers
        defaultValue={[new Date(2026, 10, 2), new Date(2026, 10, 16)]}
      />
      <MultiDateInput
        label="Billing months"
        granularity="month"
        defaultValue={[new Date(2026, 1, 1), new Date(2026, 7, 1)]}
      />
      <MultiDateInput
        label="Reporting quarters"
        granularity="quarter"
        defaultValue={[new Date(2026, 0, 1), new Date(2026, 6, 1)]}
      />
      <MultiDateInput
        label="Vintages"
        granularity="year"
        defaultValue={[new Date(2019, 0, 1), new Date(2022, 0, 1)]}
      />
    </Block>
  ),
};

export const Formats: Story = {
  render: () => (
    <Block>
      <MultiDateInput
        label="Short dates"
        locale="en-US"
        format={{ month: 'short', day: 'numeric' }}
        defaultValue={picked}
      />
      <MultiDateInput
        label="Jours de congé"
        locale="fr-FR"
        firstDayOfWeek={1}
        format="DD/MM/YYYY"
        labels={{
          chooseDates: 'Choisir les dates',
          selectedDates: 'Dates choisies',
          dateSeparator: ' ; ',
          prevMonth: 'Mois précédent',
          nextMonth: 'Mois suivant',
        }}
        defaultValue={picked}
      />
    </Block>
  ),
};

export const DisabledDates: Story = {
  args: {
    label: 'Weekdays only',
    inline: true,
    defaultValue: picked,
    shouldDisableDate: d => d.getDay() % 6 === 0,
  },
};

export const Presets: Story = {
  args: {
    label: 'Shifts',
    inline: true,
    defaultValue: [new Date(2026, 10, 10)],
    presets: [
      {
        label: 'Mondays',
        value: [9, 16, 23, 30].map(day => new Date(2026, 10, day)),
      },
      {
        label: 'Weekends',
        value: [14, 15, 21, 22].map(day => new Date(2026, 10, day)),
      },
      { label: 'None', value: [] },
    ],
  },
};

export const Sizes: Story = {
  render: () => (
    <Block>
      <MultiDateInput label="Small" controlSize="small" size="small" />
      <MultiDateInput label="Default" />
      <MultiDateInput label="Medium" controlSize="medium" size="medium" />
      <MultiDateInput label="Large" controlSize="large" size="large" />
    </Block>
  ),
};

export const Colors: Story = {
  render: () => (
    <Block display="flex" flexWrap="wrap">
      {(['primary', 'info', 'success', 'warning', 'danger'] as const).map(
        color => (
          <Block key={color} mr="4" mb="4">
            <MultiDateInput
              label={color}
              color={color}
              inline
              defaultValue={picked}
            />
          </Block>
        )
      )}
    </Block>
  ),
};

export const States: Story = {
  render: () => (
    <Block>
      <MultiDateInput label="Disabled" disabled defaultValue={picked} />
      <MultiDateInput label="Read only" readOnly defaultValue={picked} />
      <MultiDateInput
        label="Loading"
        isLoading
        message="The spinner takes the launcher's place."
      />
    </Block>
  ),
};

export const LongList: Story = {
  render: () => (
    <Block display="flex">
      <MultiDateInput
        label="Days off"
        defaultValue={Array.from({ length: 12 }, (_, i) => {
          return new Date(2026, 10, 2 + i * 2);
        })}
      />
    </Block>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'A list longer than the field ends in an ellipsis. The calendar’s own count still has them all.',
      },
    },
  },
};

export const Clearable: Story = {
  args: {
    label: 'Days off',
    clearable: true,
    defaultValue: [new Date(2026, 5, 12), new Date(2026, 5, 19)],
  },
  parameters: {
    docs: {
      description: {
        story:
          '`clearable` shows a clear button while the field holds a value. It calls `onChange` with `[]` and leaves focus on the field.',
      },
    },
  },
};

export const Composed: Story = {
  render: () => (
    <Field label="Days off">
      <Control>
        <MultiDateInput />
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
        <MultiDateInput
          label="Days off"
          name="days"
          defaultValue={picked}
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
          'A hidden input submits each date under `name`, in `YYYY-MM-DD`, so `FormData.getAll` reads the list.',
      },
    },
  },
};
