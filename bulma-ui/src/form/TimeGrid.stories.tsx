import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TimeGrid, getTimeSlots } from './TimeGrid';
import { Calendar } from './Calendar';
import { Block } from '../elements/Block';
import { Button } from '../elements/Button';
import { Paragraph } from '../elements/Paragraph';
import { Columns } from '../columns/Columns';
import { Column } from '../columns/Column';

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

/** A fixed day, so the stories look the same whenever they're opened. */
const at = (hours: number, minutes = 0) =>
  new Date(2026, 0, 15, hours, minutes);

const meta: Meta<typeof TimeGrid> = {
  title: 'Form/TimeGrid',
  component: TimeGrid,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A grid of time slots as buttons where one can be picked, the way a booking flow offers its free times. It takes and reports the Date that TimeInput does, and to a screen reader it is a radio group: one tab stop, and the arrow keys move the check.',
      },
    },
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Field label, which names the group',
    },
    value: {
      control: false,
      description:
        'The picked time, when you hold the state; the slot at its time of day is checked',
    },
    defaultValue: {
      control: false,
      description:
        'The time picked to begin with, when the grid holds its own state',
    },
    onChange: {
      control: false,
      description:
        'Called with the picked time on the value’s date, or today’s; null when allowDeselect clears it',
    },
    data: {
      control: 'object',
      description:
        'The slots to show, as HH:mm strings or Dates; left out, they are built from min, max and step',
    },
    min: {
      control: 'text',
      description:
        'The earliest time that can be picked; the first slot without data',
    },
    max: {
      control: 'text',
      description:
        'The latest time that can be picked; no slot comes after it without data',
    },
    step: {
      control: 'number',
      description:
        'Minutes between the slots built from min and max (default 30)',
    },
    unselectableTimes: {
      control: false,
      description:
        'Returns true for a time that can’t be picked; the slot shows disabled',
    },
    allowDeselect: {
      control: 'boolean',
      description: 'Lets the checked slot be picked again to clear it',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables every slot',
    },
    name: {
      control: 'text',
      description: 'Form field name; the time is sent under it as HH:mm',
    },
    form: {
      control: 'text',
      description: 'The id of the form the name is sent with',
    },
    hourFormat: {
      control: 'inline-radio',
      options: ['24', '12'],
      description: 'Writes the slots on the 24-hour or the 12-hour clock',
    },
    enableSeconds: {
      control: 'boolean',
      description: 'Writes the slots with their seconds',
    },
    format: {
      control: 'text',
      description:
        'Token format string or Intl.DateTimeFormat options for a slot’s text',
    },
    locale: {
      control: 'text',
      description:
        'BCP-47 locale tag for the digits and the AM and PM words the slots are written in',
    },
    labels: {
      control: 'object',
      description:
        'Translatable strings; chooseTime names the group when nothing else does',
    },
    color: {
      control: 'select',
      options: COLORS,
      description: 'The checked slot’s fill (default primary)',
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'Size of every slot, through are-<size> on the grid',
    },
    columns: {
      control: 'number',
      description:
        'How many slots sit in a row; left out, as many as there is room for',
    },
    columnsMobile: {
      control: 'number',
      description: 'The count below the tablet breakpoint',
    },
    columnsTablet: {
      control: 'number',
      description: 'The count from the tablet breakpoint up',
    },
    columnsDesktop: {
      control: 'number',
      description: 'The count from the desktop breakpoint up',
    },
    columnsWidescreen: {
      control: 'number',
      description: 'The count from the widescreen breakpoint up',
    },
    columnsFullhd: {
      control: 'number',
      description: 'The count from the fullhd breakpoint up',
    },
    labelSize: {
      control: 'select',
      options: [undefined, 'small', 'normal', 'medium', 'large'],
      description: 'Size for the label',
    },
    labelProps: {
      control: false,
      description: 'Props for the label element',
    },
    horizontal: {
      control: 'boolean',
      description: 'Horizontal field layout',
    },
    message: {
      control: 'text',
      description: 'Help or validation text under the grid, which describes it',
    },
    messageColor: {
      control: 'select',
      options: [undefined, ...COLORS],
      description: 'Bulma color for the message',
    },
    fieldClassName: {
      control: 'text',
      description: 'Additional CSS classes for the Field wrapper',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes, on the grid',
    },
  },
  args: {
    label: 'Pick a time',
    min: '09:00',
    max: '17:00',
    step: 30,
  },
};

export default meta;
type Story = StoryObj<typeof TimeGrid>;

/**
 * Half-hour slots from 09:00 to 17:00, built from `min`, `max` and `step`.
 * Click a slot, or Tab to the grid and use the arrow keys: the check moves
 * with focus.
 */
export const Default: Story = {};

/** A slot picked to begin with, on the 12-hour clock. */
export const TwelveHour: Story = {
  args: { hourFormat: '12', defaultValue: at(10, 30) },
};

/**
 * The slots given as `data`, in the order written. `getTimeSlots` builds a
 * list you can change first: here the lunch hour is dropped.
 */
export const FromData: Story = {
  args: {
    min: undefined,
    max: undefined,
    data: getTimeSlots({ min: '09:00', max: '16:00', step: 60 }).filter(
      time => time !== '12:00'
    ),
  },
};

/**
 * `unselectableTimes` rules out the booked slots. They show disabled, and
 * the arrow keys skip them.
 */
export const BookedSlots: Story = {
  args: {
    max: '12:00',
    message: 'The 10 o’clock hour is booked.',
    unselectableTimes: (d: Date) => d.getHours() === 10,
  },
};

/**
 * With `data`, `min` and `max` disable the slots outside them instead of
 * leaving them out.
 */
export const MinAndMaxWithData: Story = {
  args: {
    data: getTimeSlots({ min: '08:00', max: '12:00', step: 30 }),
    min: '09:00',
    max: '11:00',
  },
};

/** Click the checked slot again, or press Space on it, to clear it. */
export const AllowDeselect: Story = {
  args: { allowDeselect: true, max: '12:00', defaultValue: at(9, 30) },
};

/**
 * A count per viewport: two in a row on mobile, four from tablet and six
 * from desktop.
 */
export const ColumnsByViewport: Story = {
  args: { columnsMobile: 2, columnsTablet: 4, columnsDesktop: 6 },
};

/** One column, for a list beside a calendar. */
export const OneColumn: Story = {
  args: { columns: 1, max: '11:00', defaultValue: at(10) },
  render: args => (
    <Columns>
      <Column size="one-quarter">
        <TimeGrid {...args} />
      </Column>
    </Columns>
  ),
};

/** Every size. */
export const Sizes: Story = {
  render: args => (
    <Block>
      {(['small', undefined, 'medium', 'large'] as const).map(size => (
        <TimeGrid
          key={size ?? 'normal'}
          {...args}
          label={`${size ?? 'normal'} slots`}
          size={size}
          max="11:00"
          defaultValue={at(9, 30)}
          mb="4"
        />
      ))}
    </Block>
  ),
};

/** The checked slot in every color. */
export const Colors: Story = {
  render: args => (
    <Block>
      {COLORS.map(color => (
        <TimeGrid
          key={color}
          {...args}
          label={color}
          color={color}
          max="11:00"
          defaultValue={at(9, 30)}
          mb="4"
        />
      ))}
    </Block>
  ),
};

/** Seconds, for slots closer together than a minute. */
export const WithSeconds: Story = {
  args: { enableSeconds: true, min: '09:00', max: '09:02', step: 0.5 },
};

/** The digits and the AM and PM words of a locale. */
export const Localized: Story = {
  args: { locale: 'ar-EG', hourFormat: '12', max: '12:00', dir: 'rtl' },
};

/** Every slot disabled. */
export const Disabled: Story = {
  args: { disabled: true, max: '12:00', defaultValue: at(10) },
};

/** Beside its label from the tablet width up, filling the row's width. */
export const Horizontal: Story = {
  args: { horizontal: true, max: '13:00', defaultValue: at(10) },
};

/**
 * Held in state, beside a `Calendar`: the grid keeps the day and reports
 * the slot's time on it.
 */
export const WithCalendar: Story = {
  render: function BookingExample(args) {
    const [when, setWhen] = useState<Date | null>(at(10));
    return (
      <Columns>
        <Column isNarrow>
          <Calendar
            aria-label="Day"
            value={when}
            onChange={day =>
              setWhen(
                day && when
                  ? new Date(
                      day.getFullYear(),
                      day.getMonth(),
                      day.getDate(),
                      when.getHours(),
                      when.getMinutes()
                    )
                  : day
              )
            }
          />
        </Column>
        <Column>
          <TimeGrid {...args} value={when} onChange={setWhen} />
          <Paragraph mt="4">
            {when ? when.toLocaleString('en-US') : 'Nothing picked'}
          </Paragraph>
        </Column>
      </Columns>
    );
  },
};

/** With a `name`, the picked time is sent with the form as `HH:mm`. */
export const InAForm: Story = {
  args: { name: 'time', max: '12:00', defaultValue: at(9) },
  render: function FormExample(args) {
    const [sent, setSent] = useState('');
    return (
      <form
        onSubmit={event => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get('time')));
        }}
      >
        <TimeGrid {...args} />
        <Button type="submit" color="primary" mt="4">
          Book
        </Button>
        <Paragraph mt="4">
          {sent ? `Sent time=${sent}` : 'Not sent yet'}
        </Paragraph>
      </form>
    );
  },
};
