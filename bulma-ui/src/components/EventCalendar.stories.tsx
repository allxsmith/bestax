import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  EventCalendar,
  type EventCalendarEvent,
  type EventCalendarView,
} from './EventCalendar';
import { Block } from '../elements/Block';
import { Button } from '../elements/Button';
import { Buttons } from '../elements/Buttons';
import { Paragraph } from '../elements/Paragraph';
import { Tag } from '../elements/Tag';
import { LocaleProvider } from '../helpers/LocaleProvider';

/** A day of October 2026 at a time, the month the stories open on. */
const at = (day: number, hours = 0, minutes = 0) =>
  new Date(2026, 9, day, hours, minutes);

const october: EventCalendarEvent[] = [
  { id: 'kickoff', title: 'Kickoff', start: at(1, 9), end: at(1, 10) },
  {
    id: 'sprint',
    title: 'Design sprint',
    start: at(5),
    end: at(7),
    allDay: true,
  },
  {
    id: 'standup-5',
    title: 'Standup',
    start: at(5, 10),
    end: at(5, 10, 30),
    color: 'success',
  },
  {
    id: 'standup-6',
    title: 'Standup',
    start: at(6, 10),
    end: at(6, 10, 30),
    color: 'success',
  },
  {
    id: 'review',
    title: 'Review',
    start: at(7, 14),
    end: at(7, 15, 30),
    color: 'danger',
  },
  {
    id: 'offsite',
    title: 'Offsite',
    start: at(9),
    end: at(12),
    allDay: true,
    color: 'warning',
  },
  {
    id: 'conference',
    title: 'Conference',
    start: at(12),
    end: at(16),
    allDay: true,
    color: 'success',
  },
  { id: 'one-on-one', title: '1:1', start: at(14, 9, 30), end: at(14, 10, 15) },
  {
    id: 'standup-14',
    title: 'Standup',
    start: at(14, 10),
    end: at(14, 10, 30),
    color: 'success',
  },
  {
    id: 'workshop',
    title: 'Workshop',
    start: at(13, 11),
    end: at(13, 13),
    color: 'info',
  },
  {
    id: 'lunch',
    title: 'Lunch talk',
    start: at(14, 13),
    end: at(14, 14),
    color: 'danger',
  },
  { id: 'retro', title: 'Retro', start: at(14, 15), end: at(14, 16) },
  {
    id: 'deploy',
    title: 'Night deploy',
    start: at(16, 22),
    end: at(17, 2),
    color: 'link',
  },
  {
    id: 'release',
    title: 'Release day',
    start: at(20),
    end: at(20),
    allDay: true,
    color: 'danger',
  },
];

const meta: Meta<typeof EventCalendar> = {
  title: 'Components/EventCalendar',
  component: EventCalendar,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Events on a month, a week or a day, from a data array. The month view draws multi-day events as bars across its days and puts what doesn\'t fit behind a "more" button. The week and day views place timed events on a time grid, side by side where they overlap, under an all-day row. The header moves between periods and switches the view, and `headerTemplate` rebuilds it from its parts.',
      },
    },
  },
  args: {
    'aria-label': 'Team schedule',
    events: october,
    defaultDate: at(14),
  },
  argTypes: {
    events: {
      control: false,
      description:
        'The events: each an `id`, a `title`, a `start` and an `end`, with `allDay` and `color` optional and any fields of your own',
    },
    view: {
      control: 'inline-radio',
      options: ['month', 'week', 'day'],
      description: 'The view on show, when you hold the state',
    },
    defaultView: {
      control: 'inline-radio',
      options: ['month', 'week', 'day'],
      description: 'The view to begin with',
    },
    onViewChange: {
      action: 'viewChange',
      description: 'Called with the new view',
    },
    date: {
      control: false,
      description: 'Any day in the period on show, when you hold the state',
    },
    defaultDate: {
      control: false,
      description: 'The day to begin on. Today when unset',
    },
    onDateChange: {
      action: 'dateChange',
      description: 'Called with a day in the new period',
    },
    onRangeChange: {
      action: 'rangeChange',
      description:
        'Called with the first day on show and the day after the last, on mount and on each change',
    },
    onEventClick: {
      action: 'eventClick',
      description:
        'Called with the event that was pressed. Makes each event a button',
    },
    onSlotClick: {
      action: 'slotClick',
      description:
        'Called with the start and end of the empty day or time slot that was pressed',
    },
    eventTemplate: {
      control: false,
      description: "Draws an event's content, in place of its time and title",
    },
    getEventLabel: {
      control: false,
      description: "Returns an event's accessible name",
    },
    headerTemplate: {
      control: false,
      description: 'Builds the header from its parts',
    },
    maxEventsPerDay: {
      control: 'number',
      description:
        'How many events a month view day draws before the "more" button',
    },
    minTime: {
      control: 'text',
      description: 'The first time the week and day views show, as "HH:mm"',
    },
    maxTime: {
      control: 'text',
      description: 'The time the week and day views stop at, as "HH:mm"',
    },
    slotMinutes: {
      control: 'number',
      description: 'The length of a time slot, in minutes',
    },
    maxHeight: {
      control: 'text',
      description:
        'The tallest the week and day views get before their hours scroll inside the calendar',
    },
    scrollToTime: {
      control: 'text',
      description:
        'The time a week or day view with a maxHeight opens at, as "HH:mm"',
    },
    loading: {
      control: 'boolean',
      description: 'Marks the view busy and dims the events',
    },
    locale: {
      control: 'text',
      description: 'BCP-47 locale for the names, the digits and the title',
    },
    firstDayOfWeek: {
      control: 'number',
      description: 'Day the week starts on (0 = Sunday)',
    },
    hourFormat: {
      control: 'inline-radio',
      options: ['12', '24'],
      description: 'A 12-hour or a 24-hour clock',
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
      description:
        "Bulma color for events with none of their own, today's mark and the focus ring",
    },
    labels: {
      control: 'object',
      description: 'The visible and accessible strings',
    },
    textColor: { control: 'text', description: 'Text color helper' },
    bgColor: { control: 'text', description: 'Background color helper' },
    className: { control: 'text', description: 'Additional CSS classes' },
  },
};

export default meta;
type Story = StoryObj<typeof EventCalendar>;

/** The month view, with bars across days, timed events and a day that overflows. */
export const Default: Story = {};

/** A week on the time grid, under its all-day row. Events that overlap share the width. */
export const WeekView: Story = {
  args: { defaultView: 'week' },
};

/** One day. */
export const DayView: Story = {
  args: { defaultView: 'day' },
};

/** The hours a team works, on a 12-hour clock, in slots of an hour. */
export const WorkingHours: Story = {
  args: {
    defaultView: 'week',
    minTime: '08:00',
    maxTime: '18:00',
    slotMinutes: 60,
    hourFormat: '12',
    firstDayOfWeek: 1,
  },
};

/** `maxHeight` caps the week and day views, whose hours then scroll under the day heads and the all-day row. `scrollToTime` is where they open, and hides nothing. */
export const ScrollingHours: Story = {
  args: { defaultView: 'week', maxHeight: 420, scrollToTime: '08:00' },
};

/** `color` sets the events with none of their own, today's mark and the focus ring. Here it's `link`, and unset it's Bulma's primary. */
export const Colors: Story = {
  args: {
    color: 'link',
    events: [
      // With no color of its own it takes the calendar's, `link` here. With
      // no `color` on the calendar either, it's Bulma's primary.
      {
        id: 1,
        title: 'No color of its own',
        start: at(13),
        end: at(14),
        allDay: true,
      },
      ...(
        ['primary', 'link', 'info', 'success', 'warning', 'danger'] as const
      ).map((color, i) => ({
        id: color,
        title: color,
        start: at(12 + i, 9 + i),
        end: at(12 + i, 10 + i),
        color,
      })),
      ...(
        ['primary', 'link', 'info', 'success', 'warning', 'danger'] as const
      ).map((color, i) => ({
        id: `${color}-day`,
        title: color,
        start: at(19 + i),
        end: at(19 + i),
        allDay: true,
        color,
      })),
    ],
  },
};

/** A day with more events than it draws shows a "more" button, which opens the day. */
export const Overflow: Story = {
  args: {
    maxEventsPerDay: 2,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^\+3 more/ }));
    await expect(canvas.getByRole('radio', { name: 'Day' })).toBeChecked();
    await expect(
      canvasElement.querySelector('.event-calendar-title')
    ).toHaveTextContent(/October 14, 2026/);
  },
};

/** With no `onEventClick`, events are text: nothing to press and nothing in the tab order. */
export const ReadOnlyEvents: Story = {
  argTypes: { onEventClick: { action: false } },
  args: { onEventClick: undefined, onSlotClick: undefined },
};

/** `onSlotClick` gives the empty day or time slot that was pressed, to start a new event from. */
export const AddFromASlot: Story = {
  render: function Render(args) {
    const [events, setEvents] = useState(october);
    return (
      <EventCalendar
        {...args}
        events={events}
        onSlotClick={(start, end) =>
          setEvents(current => [
            ...current,
            {
              id: `new-${current.length}`,
              title: 'New event',
              start,
              end,
              allDay: end.getTime() - start.getTime() > 12 * 3600000,
              color: 'link',
            },
          ])
        }
      />
    );
  },
  args: { defaultView: 'week', minTime: '08:00', maxTime: '18:00' },
  parameters: {
    // An axe exemption, with its reason in src/__tests__/stories-a11y.test.ts.
    a11y: {
      config: {
        rules: [{ id: 'target-size', enabled: false }],
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const grid = canvas.getByRole('grid', { name: 'Time slots' });
    const slots = within(grid).getAllByRole('gridcell');
    slots[0].focus();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{Enter}');
    await expect(
      canvas.getByRole('button', { name: /^New event/ })
    ).toBeInTheDocument();
  },
};

/** Hold `view` and `date` to drive the calendar from outside. */
export const Controlled: Story = {
  render: function Render(args) {
    const [view, setView] = useState<EventCalendarView>('week');
    const [date, setDate] = useState(at(14));
    return (
      <>
        <Buttons>
          <Button onClick={() => setDate(at(1))}>1 October</Button>
          <Button onClick={() => setDate(at(20))}>Release day</Button>
          <Button onClick={() => setView('month')}>Month</Button>
        </Buttons>
        <EventCalendar
          {...args}
          view={view}
          onViewChange={setView}
          date={date}
          onDateChange={setDate}
        />
      </>
    );
  },
};

/** `onRangeChange` says which days are on show, so an app loads only those. */
export const LoadingARange: Story = {
  render: function Render(args) {
    const [range, setRange] = useState<[Date, Date] | null>(null);
    return (
      <>
        <Paragraph mb="3">
          {range
            ? `Showing ${range[0].toDateString()} up to ${range[1].toDateString()}`
            : 'No range yet'}
        </Paragraph>
        <EventCalendar
          {...args}
          loading
          events={
            range
              ? october.filter(
                  event => event.end >= range[0] && event.start < range[1]
                )
              : []
          }
          onRangeChange={(start, end) => setRange([start, end])}
        />
      </>
    );
  },
};

interface Meeting extends EventCalendarEvent {
  room: string;
}

const meetings: Meeting[] = [
  {
    id: 1,
    title: 'Planning',
    start: at(14, 9),
    end: at(14, 11),
    room: 'Atlas',
  },
  {
    id: 2,
    title: 'Design review',
    start: at(14, 13),
    end: at(14, 14, 30),
    room: 'Borealis',
    color: 'info',
  },
  {
    id: 3,
    title: 'Customer call',
    start: at(15, 10),
    end: at(15, 11),
    room: 'Cirrus',
    color: 'warning',
  },
];

/** `eventTemplate` draws an event from its own fields, and `getEventLabel` says the same to a screen reader. */
export const EventTemplate: Story = {
  render: args => (
    <EventCalendar<Meeting>
      aria-label={args['aria-label']}
      defaultDate={at(14)}
      defaultView="week"
      minTime="08:00"
      maxTime="17:00"
      events={meetings}
      onEventClick={() => {}}
      eventTemplate={(event, state) => (
        <>
          <strong>{event.title}</strong> <span>{event.room}</span>
          {state.layout === 'block' ? <span> {state.time}</span> : null}
        </>
      )}
      getEventLabel={(event, label) =>
        label.replace(event.title, `${event.title}, ${event.room}`)
      }
    />
  ),
};

/** `headerTemplate` builds the header from the parts it's given, with anything else beside them. */
export const HeaderTemplate: Story = {
  args: {
    headerTemplate: ({ title, previous, next, viewSwitch, goToday }) => (
      <>
        {title}
        <Tag color="info" isLight>
          Team
        </Tag>
        {viewSwitch}
        <Buttons hasAddons>
          {previous}
          <Button onClick={goToday}>This week</Button>
          {next}
        </Buttons>
      </>
    ),
    defaultView: 'week',
    minTime: '08:00',
    maxTime: '18:00',
  },
};

/** A `LocaleProvider` sets the language, the digits, the first day of the week and the direction. */
export const Locales: Story = {
  render: args => (
    <>
      <Block>
        <LocaleProvider locale="fr-FR">
          <EventCalendar
            {...args}
            aria-label="Planning de l'équipe"
            labels={{
              today: "Aujourd'hui",
              month: 'Mois',
              week: 'Semaine',
              day: 'Jour',
              view: 'Vue',
              prevMonth: 'Mois précédent',
              nextMonth: 'Mois suivant',
              more: count => `+${count} autres`,
            }}
          />
        </LocaleProvider>
      </Block>
      <Block>
        <LocaleProvider locale="ar-EG">
          <EventCalendar
            {...args}
            aria-label="جدول الفريق"
            defaultView="week"
            minTime="08:00"
            maxTime="16:00"
            hourFormat="12"
          />
        </LocaleProvider>
      </Block>
    </>
  ),
};

/** This week, with today marked and a line at the current time. */
export const ThisWeek: Story = {
  render: function Render(args) {
    const [events] = useState<EventCalendarEvent[]>(() => {
      const now = new Date();
      const today = (hours: number, minutes = 0) =>
        new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hours,
          minutes
        );
      return [
        { id: 1, title: 'Standup', start: today(9), end: today(9, 30) },
        {
          id: 2,
          title: 'Lunch',
          start: today(12),
          end: today(13),
          color: 'success',
        },
        {
          id: 3,
          title: 'On call',
          start: today(0),
          end: today(0),
          allDay: true,
          color: 'warning',
        },
      ];
    });
    return <EventCalendar {...args} events={events} />;
  },
  args: { defaultView: 'week', defaultDate: undefined },
};
