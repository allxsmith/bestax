---
title: EventCalendar
sidebar_label: EventCalendar
description: The `EventCalendar` component draws events on a month, a week or a day, with a header that moves between periods and switches the view.
---

# EventCalendar

## Overview

<!-- bestax:generated overview -->

The `EventCalendar` component draws events on a month, a week or a day, with a header that moves between periods and switches the view.

<!-- /bestax:generated overview -->

Reach for it when the days hold things with a start and an end: a team's schedule, a room's bookings, a list of deliveries. You pass the events as an array and it draws them. The month view shows multi-day events as bars across their days, and puts what a day has no room for behind a "more" button. The week and day views place timed events on a time grid, side by side where they overlap, under a row for all-day events, with a line at the current time.

It only draws and reports. A click on an event, or on an empty day or time slot, calls you back, and what happens next (a popover, a form, a route) is yours. There's no dragging and it knows nothing about repeating events: expand a repeating event into its occurrences before you pass them.

To pick a date, use [`Calendar`](../form/datetime/calendar.md) or [`DateInput`](../form/datetime/dateinput.md).

:::info
Bulma has no event calendar, so `EventCalendar` brings its own styles, in `bestax.css` and its variants, or in `extras.css` next to your own Bulma.
:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { EventCalendar } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Each event has an `id`, a `title`, a `start` and an `end`. `allDay` makes it a bar with no time, and `color` is one of Bulma's color names. `defaultDate` is the day to open on, today when you leave it out. With `onEventClick` each event is a button.

```tsx live
function Schedule() {
  const [picked, setPicked] = React.useState('Nothing picked yet');
  return (
    <Block>
      <EventCalendar
        aria-label="Team schedule"
        defaultDate={new Date(2026, 9, 14)}
        events={[
          {
            id: 1,
            title: 'Design sprint',
            start: new Date(2026, 9, 5),
            end: new Date(2026, 9, 7),
            allDay: true,
          },
          {
            id: 2,
            title: 'Standup',
            start: new Date(2026, 9, 14, 10),
            end: new Date(2026, 9, 14, 10, 30),
            color: 'success',
          },
          {
            id: 3,
            title: 'Lunch talk',
            start: new Date(2026, 9, 14, 13),
            end: new Date(2026, 9, 14, 14),
            color: 'danger',
          },
          {
            id: 4,
            title: 'Conference',
            start: new Date(2026, 9, 12),
            end: new Date(2026, 9, 16),
            allDay: true,
            color: 'info',
          },
        ]}
        onEventClick={event => setPicked(`Picked: ${event.title}`)}
      />
      <Paragraph mt="3">{picked}</Paragraph>
    </Block>
  );
}
```

A timed event ends just before its `end`, so one that ends at midnight isn't drawn on the day that starts then. An `allDay` event runs through the whole day its `end` falls on, so a one-day event starts and ends on the same day.

---

### Week and Day Views

`defaultView` opens on the week or the day. Timed events sit on the grid by their time, and ones that overlap share the width. An all-day event, or a timed one a day long or more, goes in the row above. An event that crosses midnight is drawn on both of its days. A block shows the lines of its title and time that fit whole, so a short event shows its title alone, and its time is still in its name.

```tsx live
<EventCalendar
  aria-label="This week"
  defaultView="week"
  defaultDate={new Date(2026, 9, 14)}
  minTime="08:00"
  maxTime="18:00"
  events={[
    {
      id: 1,
      title: 'Conference',
      start: new Date(2026, 9, 12),
      end: new Date(2026, 9, 16),
      allDay: true,
      color: 'info',
    },
    {
      id: 2,
      title: '1:1',
      start: new Date(2026, 9, 14, 9, 30),
      end: new Date(2026, 9, 14, 10, 15),
    },
    {
      id: 3,
      title: 'Standup',
      start: new Date(2026, 9, 14, 10),
      end: new Date(2026, 9, 14, 10, 30),
      color: 'success',
    },
    {
      id: 4,
      title: 'Workshop',
      start: new Date(2026, 9, 13, 11),
      end: new Date(2026, 9, 13, 13),
      color: 'warning',
    },
  ]}
  onEventClick={() => {}}
/>
```

---

### The Hours on Show

`minTime` and `maxTime` set the hours the week and day views show, written `"HH:mm"` as a native time input writes them. `slotMinutes` is the length of a slot, the lines the grid draws. `hourFormat="12"` writes times on a 12-hour clock. An event that starts before `minTime` or ends after `maxTime` is cut off at the edge.

With no `maxHeight` the time grid is as tall as its slots, and the page scrolls. Narrow the hours to make it shorter, or cap its height as below to keep them all.

```tsx live
<EventCalendar
  aria-label="Working hours"
  defaultView="day"
  defaultDate={new Date(2026, 9, 14)}
  minTime="09:00"
  maxTime="17:00"
  slotMinutes={60}
  hourFormat="12"
  events={[
    {
      id: 1,
      title: 'Planning',
      start: new Date(2026, 9, 14, 9),
      end: new Date(2026, 9, 14, 11),
    },
    {
      id: 2,
      title: 'Review',
      start: new Date(2026, 9, 14, 14),
      end: new Date(2026, 9, 14, 15, 30),
      color: 'danger',
    },
  ]}
/>
```

---

### Scrolling Inside the Calendar

`maxHeight` caps the week and day views, below the calendar's header. Past it the hours scroll inside the calendar, while the day heads and the all-day row stay in view above them. A number is pixels, and a string is any CSS length. `scrollToTime` is the time to open at, written as `minTime` is. Unlike `minTime` it hides nothing: scroll up for the hours before it.

```tsx live
<EventCalendar
  aria-label="The whole day"
  defaultView="week"
  defaultDate={new Date(2026, 9, 14)}
  maxHeight={420}
  scrollToTime="08:00"
  events={[
    {
      id: 1,
      title: 'Conference',
      start: new Date(2026, 9, 12),
      end: new Date(2026, 9, 16),
      allDay: true,
      color: 'info',
    },
    {
      id: 2,
      title: 'Night deploy',
      start: new Date(2026, 9, 14, 2),
      end: new Date(2026, 9, 14, 4),
      color: 'danger',
    },
    {
      id: 3,
      title: 'Workshop',
      start: new Date(2026, 9, 13, 11),
      end: new Date(2026, 9, 13, 13),
      color: 'warning',
    },
  ]}
  onEventClick={() => {}}
/>
```

- `scrollToTime` does nothing without `maxHeight`, and neither changes the month view.
- The views scroll to `scrollToTime` as they open, and when the view changes between the week and the day. Moving to another week or day keeps your place, so you can compare the same hours. Changing `scrollToTime` later doesn't move the view.
- A `scrollToTime` outside `minTime` and `maxTime` opens at the nearest time on show.
- For a cap that comes and goes, such as none on a phone, pass `maxHeight="none"` rather than leaving it unset: `maxHeight={isPhone ? 'none' : 420}`. Going between a height and unset builds the view again, and focus in it is lost.
- An all-day row with so many events that it would leave the hours less than half of the height scrolls away with them. The day heads always stay.

---

### Holding the View and the Date

`view` and `date` make the calendar controlled, with `onViewChange` and `onDateChange`. `date` is any day in the period on show: the view reads it as its month, its week or itself. Hold them to drive the calendar from your own controls, or to keep the period in the URL.

```tsx live
import type { EventCalendarView } from '@allxsmith/bestax-bulma';

function Driven() {
  const [view, setView] = React.useState<EventCalendarView>('month');
  const [date, setDate] = React.useState(new Date(2026, 9, 14));
  return (
    <Block>
      <Buttons>
        <Button onClick={() => setDate(new Date(2026, 11, 25))}>
          Go to 25 December
        </Button>
        <Button onClick={() => setView('week')}>Show its week</Button>
      </Buttons>
      <EventCalendar
        aria-label="Holidays"
        view={view}
        onViewChange={setView}
        date={date}
        onDateChange={setDate}
        events={[
          {
            id: 1,
            title: 'Christmas Day',
            start: new Date(2026, 11, 25),
            end: new Date(2026, 11, 25),
            allDay: true,
            color: 'danger',
          },
        ]}
      />
    </Block>
  );
}
```

---

### Loading a Period's Events

`onRangeChange` is called with the first day on show and the day after the last, when the calendar mounts and each time they change. Load the events between the two, and set `loading` while they're on their way. The month view shows six weeks, so its range starts before the month and ends after it.

```tsx live
import type { EventCalendarEvent } from '@allxsmith/bestax-bulma';

function Loaded() {
  const [events, setEvents] = React.useState<EventCalendarEvent[]>([]);
  const [loading, setLoading] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  React.useEffect(() => () => clearTimeout(timer.current), []);
  // Stands in for a request: an event on the middle day of the range.
  const load = (start: Date, end: Date) => {
    setLoading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const middle = new Date((start.getTime() + end.getTime()) / 2);
      middle.setHours(0, 0, 0, 0);
      setEvents([
        { id: 1, title: 'Loaded', start: middle, end: middle, allDay: true },
      ]);
      setLoading(false);
    }, 600);
  };
  return (
    <EventCalendar
      aria-label="Loaded on demand"
      defaultDate={new Date(2026, 9, 14)}
      events={events}
      loading={loading}
      onRangeChange={load}
    />
  );
}
```

---

### Adding From an Empty Slot

`onSlotClick` gets the start and end of the empty slot that was clicked: a month view day, from its midnight to the next, or a slot of the time grid. With it set, the time grid's slots become a grid the arrow keys move through, and Enter or Space presses one. The all-day row isn't a slot.

```tsx live
import type { EventCalendarEvent } from '@allxsmith/bestax-bulma';

function Booking() {
  const [events, setEvents] = React.useState<EventCalendarEvent[]>([]);
  return (
    <EventCalendar
      aria-label="Book a room"
      defaultView="week"
      defaultDate={new Date(2026, 9, 14)}
      minTime="09:00"
      maxTime="17:00"
      slotMinutes={60}
      events={events}
      onSlotClick={(start, end) =>
        setEvents(current => [
          ...current,
          { id: current.length, title: 'Booked', start, end, color: 'link' },
        ])
      }
    />
  );
}
```

---

### Colors

`color` sets the events that have none of their own, today's mark and the focus ring. With no `color` they're Bulma's primary. An event's own `color` wins. Both take Bulma's color names, not a CSS color: for another palette, set Bulma's colors with [`Theme`](../helpers/theme.md).

```tsx live
<EventCalendar
  aria-label="Colors"
  color="link"
  defaultDate={new Date(2026, 9, 14)}
  events={['primary', 'link', 'info', 'success', 'warning', 'danger'].map(
    (color, i) => ({
      id: color,
      title: color,
      start: new Date(2026, 9, 11 + i),
      end: new Date(2026, 9, 11 + i),
      allDay: true,
      color: color as 'primary',
    })
  )}
/>
```

---

### Your Own Event Content

Fields of your own on an event come back in `eventTemplate`, `getEventLabel` and `onEventClick`. `eventTemplate` draws an event's content in place of its time and title. It's inside the event's button, so return text and inline elements, with nothing to click. `getEventLabel` returns the event's accessible name: say there what the template draws, starting with what the event shows.

```tsx live
<EventCalendar
  aria-label="Rooms"
  defaultView="week"
  defaultDate={new Date(2026, 9, 14)}
  minTime="08:00"
  maxTime="16:00"
  events={[
    {
      id: 1,
      title: 'Planning',
      room: 'Atlas',
      start: new Date(2026, 9, 14, 9),
      end: new Date(2026, 9, 14, 11),
    },
    {
      id: 2,
      title: 'Customer call',
      room: 'Cirrus',
      start: new Date(2026, 9, 15, 10),
      end: new Date(2026, 9, 15, 11, 30),
      color: 'warning',
    },
  ]}
  onEventClick={() => {}}
  eventTemplate={(event, state) => (
    <>
      <strong>{event.title}</strong> <span>in {event.room}</span>
      {state.layout === 'block' ? <span> {state.time}</span> : null}
    </>
  )}
  getEventLabel={(event, label) =>
    label.replace(event.title, `${event.title} in ${event.room}`)
  }
/>
```

---

### Your Own Header

`headerTemplate` builds the header from the parts it's given: `previous`, `next`, `today`, `title` and `viewSwitch`, each as the default header draws it. Leave one out, reorder them, or put your own controls beside them with `goPrevious`, `goNext`, `goToday` and `setView`. Return `null` for no header at all.

```tsx live
<EventCalendar
  aria-label="Custom header"
  defaultDate={new Date(2026, 9, 14)}
  headerTemplate={({ title, previous, next, viewSwitch }) => (
    <>
      {title}
      <Tag color="info" isLight>
        Team
      </Tag>
      {viewSwitch}
      <Buttons hasAddons>
        {previous}
        {next}
      </Buttons>
    </>
  )}
/>
```

---

### In Your App's Language

A [`LocaleProvider`](../helpers/localeprovider.md) around the calendar, or its own `locale`, sets the language of the title and the day names, the digits, and inside a provider the day the week starts on and the direction. `firstDayOfWeek` sets the first day yourself. The header's words come from `labels`.

```tsx live
<LocaleProvider locale="fr-FR">
  <EventCalendar
    aria-label="Planning"
    defaultDate={new Date(2026, 9, 14)}
    labels={{
      today: "Aujourd'hui",
      view: 'Vue',
      month: 'Mois',
      week: 'Semaine',
      day: 'Jour',
      allDay: 'Journée',
      prevMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      more: count => `+${count} autres`,
      eventCount: count => `${count} événements`,
    }}
    events={[
      {
        id: 1,
        title: 'Réunion',
        start: new Date(2026, 9, 14, 10),
        end: new Date(2026, 9, 14, 11),
      },
    ]}
  />
</LocaleProvider>
```

---

## Time Zones and Clock Changes

Events are `Date`s, so they're drawn in the browser's time zone, at the time a clock on the wall there shows. On a day the clocks change, 9:00 is still at 9:00 on the grid, and the grid still draws 24 hours: on the day they go forward the hour that's skipped stays empty, and its slots give `onSlotClick` the hour after. To show another zone's times, convert the events' dates before you pass them.

On a server render, today's mark and the current-time line are left out and arrive once the page hydrates, since the server's clock and zone aren't the reader's. Give `date` or `defaultDate` there, or the server opens on its own today.

---

## Accessibility

- The root is a `<div>`. An `aria-label` or `aria-labelledby` on it names the calendar and makes it a `role="group"`.
- The title is in a polite live region, so moving to another period or view is announced. The previous and next buttons are named for the view, such as "Next week", and the view switch is a radio group, a [`SegmentedControl`](./segmentedcontrol.md).
- The month view is a `role="grid"` named by its title, with the weekday names as column headers and each day a `gridcell`. A day is named by what's in it: its full date and how many events are on it, such as "Tuesday, October 20, 2026, 2 events", and then each event. A bar that began on an earlier day is named on each day it's drawn across. Today has `aria-current="date"`.
- One day is in the tab order. The arrow keys move by a day or a week, Home and End go to the ends of the week, PageUp and PageDown move a month, and with Shift a year. A move past the month on show turns to the next one. With `onSlotClick`, Enter or Space gives the focused day.
- With `onEventClick`, each event is a `<button>`, in the tab order in the order the days read, named by its title, its day and its times: "Standup, Tuesday, October 20, 2026, 09:00 – 09:30". `getEventLabel` changes the name. Without `onEventClick` an event is text with the same words, and takes no focus.
- An event's name replaces its content for a screen reader, so what `eventTemplate` draws isn't read: say it in `getEventLabel`, starting with what the event shows, as someone using speech input says what they see.
- A "more" button is named by its count and its day, and opens that day in the day view. Focus moves with it: to the day's slot when the slots take focus, and to the view itself otherwise.
- An event on several weeks, or on two days of the time grid, is drawn in pieces, and each piece is a button with the event's whole name.
- With `onSlotClick`, the time grid's slots are a second `role="grid"`, named "Time slots", with one slot in the tab order. The arrow keys move by a slot or a day, Home and End go to the ends of the week, PageUp and PageDown move a week or a day, and Enter or Space presses the slot. Each slot is named by its day and time. Without `onSlotClick` the slots only draw the grid's lines and are hidden from assistive technology. The events come after the slots in the tab order.
- Under a `maxHeight`, the week or day view is a `role="region"` named by the period's title while its hours overflow, with a tab stop, so the arrow keys can scroll it. While they fit it's a plain box. What takes focus scrolls into view below the day heads and the all-day row. With `onSlotClick`, the slot at `scrollToTime` is the one in the tab order until the reader moves, so a Tab into the slots doesn't jump back to the first hour.
- A time slot is 24 CSS pixels tall at the default size, and so is a "more" button. An event lies over its slots and leaves a strip beside it, so a pointer can still press a slot that has an event on it. The strip is narrower than 24 pixels, and the keyboard presses the whole slot.
- The hour labels are hidden from assistive technology, since every event and slot carries its own time. So is the current-time line.
- In a right-to-left calendar the days run right to left, and the left and right arrow keys follow them.
- `loading` puts `aria-busy="true"` on the view and keeps focus where it was.
- An event's color is never the only thing that tells it apart: its title is always there. In forced colors (Windows' contrast themes), where backgrounds are dropped, each event, today's number, a timed event's dot and the current-time line are drawn with borders, which stay.
- On a server-rendered page the full-date names arrive once the page hydrates. Until then a day is named by its number and an event by its content.
- On a phone an event shows its title alone. Its time stays in its name.

---

## Related Components

- [Calendar](../form/datetime/calendar.md) - Months on the page that pick a day or a range, with content in each day.
- [DateInput](../form/datetime/dateinput.md) - A date in a form.
- [Timeline](./timeline.md) - A list of events in the order they happened.
- [LocaleProvider](../helpers/localeprovider.md) - Sets the locale, the first day of the week and the direction.
- [Popover](./popover.md) - For an event's details, anchored on the button `onEventClick` gives.

---

## Additional Resources

- [Storybook: EventCalendar Stories](https://bestax.io/storybook/?path=/story/components-eventcalendar)

---

## Props

<!-- bestax:generated props -->

| Prop              | Type                                                                            | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `events`          | `TEvent[]`                                                                      | —         | The events to draw. Each has an `id`, a `title`, a `start` and an `end`, and any fields of your own, which `eventTemplate`, `getEventLabel` and `onEventClick` get back. The calendar shows the ones that fall in the period on show, so pass a whole year's or load each period's from `onRangeChange`. One whose `start` or `end` isn't a valid `Date` is left out, with a development warning.                                                                                                                                                                                                                                               |
| `view`            | `'month'` \| `'week'` \| `'day'`                                                | —         | The view on show when you hold the state. The view switch then only calls `onViewChange`, and nothing changes until you pass the new view.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `defaultView`     | `'month'` \| `'week'` \| `'day'`                                                | `'month'` | The view to begin with, when the calendar holds its own state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onViewChange`    | `(view: EventCalendarView) => void`                                             | —         | Called with the new view: from the view switch, or `'day'` from a month view day's "more" button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `date`            | `Date`                                                                          | —         | The period on show when you hold the state: any day in it, read as its month, its week or itself, whichever the view shows. Moving then only calls `onDateChange`, and nothing changes until you pass the new date.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `defaultDate`     | `Date`                                                                          | —         | The day to begin on, when the calendar holds its own state. Unset, it's today. On a server render today is the server's, so give this or `date` there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onDateChange`    | `(date: Date) => void`                                                          | —         | Called with a day in the new period, whenever a move leaves the period on show: the previous, next and today buttons, a key that crosses the period's edge, or a month view day's "more" button, which gives that day.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onRangeChange`   | `(start: Date, end: Date) => void`                                              | —         | Called with the first day on show and the day after the last, both at midnight, once when the calendar mounts and again whenever they change. Load the events between the two from here. The month view shows six weeks, so its range starts before the month and ends after it.                                                                                                                                                                                                                                                                                                                                                                |
| `onEventClick`    | `( event: TEvent, e: React.MouseEvent<HTMLButtonElement> ) => void`             | —         | Called with the event that was clicked, or pressed with Enter or Space, and the click itself, whose `currentTarget` is the event's button, to anchor a popover on. With it set an event is a `<button>`. Without it, events are text and take no focus.                                                                                                                                                                                                                                                                                                                                                                                         |
| `onSlotClick`     | `(start: Date, end: Date) => void`                                              | —         | Called with the start and end of an empty slot that was clicked, or pressed with Enter or Space: a month view day, from its midnight to the next, or a slot of the time grid, `slotMinutes` long. With it set the time grid's slots become a grid the arrow keys move through. The all-day row isn't a slot. On the day the clocks go forward, the slots of the hour that's skipped give the hour after it.                                                                                                                                                                                                                                     |
| `eventTemplate`   | `( event: TEvent, state: EventCalendarEventState ) => React.ReactNode`          | —         | Draws an event's content, in place of its time and title. It's inside the event's button, so return phrasing content with nothing in it to click or focus. An event on several weeks or days is drawn in pieces, and this is called for each. Say what it draws in `getEventLabel` too, since the event's accessible name replaces its content. A bar and a chip show one line of it, cut with an ellipsis. A block on the time grid shows the lines that fit whole, counted in the event's own line height, so anything taller than a line of its text (an image, larger text) can still be cut part way: keep to text at the size it's given. |
| `getEventLabel`   | `(event: TEvent, label: string) => string`                                      | —         | Returns an event's accessible name. `label` is the default: the title, the day in the calendar's locale and the times, such as "Standup, Tuesday, October 20, 2026, 09:00 – 09:30". Start the name with what the event shows, as someone using speech input says what they see. On a server-rendered page the names arrive once the page hydrates, and until then an event is named by its content.                                                                                                                                                                                                                                             |
| `headerTemplate`  | `(parts: EventCalendarHeaderParts) => React.ReactNode`                          | —         | Builds the header from its parts, in place of the default: the previous and next buttons, the today button, the title and the view switch. Use the parts given, or the `goPrevious`, `goNext`, `goToday` and `setView` functions with controls of your own. Return `null` for no header.                                                                                                                                                                                                                                                                                                                                                        |
| `maxEventsPerDay` | `number`                                                                        | `3`       | How many events a month view day draws before the rest go behind a "more" button, which opens that day in the day view. An event that covers several days is behind the button only on the days that are full, and is drawn on its other days. `Infinity` draws them all. The week and day views draw every event.                                                                                                                                                                                                                                                                                                                              |
| `minTime`         | `string`                                                                        | `'00:00'` | The first time the week and day views show, as `"HH:mm"`. An event that starts before it is cut off at the top.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `maxTime`         | `string`                                                                        | `'24:00'` | The time the week and day views stop at, as `"HH:mm"`, where `"24:00"` is the end of the day. The grid holds a whole number of slots, so it runs past this to the end of the slot it falls in, or stops a slot short where that would pass midnight. One at or before `minTime` shows the whole day, with a development warning.                                                                                                                                                                                                                                                                                                                |
| `slotMinutes`     | `number`                                                                        | `30`      | The length of a time slot, in minutes: the lines the time grid draws, and the span `onSlotClick` gives. Less than 5 is read as 5.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `maxHeight`       | `number` \| `string`                                                            | —         | The tallest the week and day views get, under the calendar's header. Past it the hours scroll inside the calendar, with the day heads and the all-day row in view above them. A number is pixels, and a string is any CSS length (`"30rem"`, `"60vh"`). Unset, the views are as tall as their hours and the page scrolls. An all-day row that would leave the hours less than half of the height scrolls away with them. The month view isn't affected. To lift the cap while the calendar is on show, as on a phone, pass `"none"`: going between a height and unset builds the view again, and focus in it is lost.                           |
| `scrollToTime`    | `string`                                                                        | —         | The time the week and day views open at, as `"HH:mm"`, when `maxHeight` makes them scroll. It hides nothing: the hours before it are above. One outside `minTime` and `maxTime` opens at the nearest time on show. The views scroll to it as they open and when the view changes between them. Moving to another week or day keeps the reader's place, and changing it later doesn't move the view. It does nothing without `maxHeight`.                                                                                                                                                                                                        |
| `loading`         | `boolean`                                                                       | `false`   | The event data is on its way. The view is `aria-busy` and the events dim, while everything keeps working.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `locale`          | `string`                                                                        | —         | BCP-47 locale for the title, the day names, the digits and the events' accessible names. Unset, it's a `LocaleProvider`'s, and with neither, the runtime's, while the day numbers and times keep plain digits. On a server render that is the server's, so give a locale, here or through a `LocaleProvider`, where the server and the browser can differ. This `locale` isn't checked, and formatting with a tag `Intl` refuses, such as `"en_US"`, can throw `Intl`'s `RangeError`.                                                                                                                                                           |
| `firstDayOfWeek`  | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                   | `0`       | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it's the first day of the week in the calendar's locale, and elsewhere Sunday.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `hourFormat`      | `'12'` \| `'24'`                                                                | `'24'`    | Whether times are written on a 12-hour clock, with the locale's AM and PM, or a 24-hour one, as on `TimeInput`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `color`           | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —         | Bulma color for the events that set none, today's mark and the focus ring. Unset, the `--bulma-event-calendar-*` variables decide, and they follow `primary`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `labels`          | `EventCalendarLabels`                                                           | —         | The visible and accessible strings, in your app's language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `textColor`       | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`         | —         | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `bgColor`         | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`         | —         | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `className`       | `string`                                                                        | —         | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ref`             | `React.Ref<HTMLDivElement>`                                                     | —         | Forwarded to the root `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `aria-label`      | `string`                                                                        | —         | Names the calendar, such as "Team schedule", which makes its root a `role="group"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `aria-labelledby` | `string`                                                                        | —         | The id of a heading that names the calendar, which makes its root a `role="group"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`             | All standard `<div>` attributes and Bulma helper props                          | —         | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

- `EventCalendarEventState`: What `eventTemplate` is told about the piece of an event it draws. Its fields:
  - `view`: `'month'` | `'week'` | `'day'` — **Required.** The view on show.
  - `layout`: `'bar'` | `'chip'` | `'block'` — **Required.** How the piece is drawn: `'bar'` across days in the month view or the all-day row, `'chip'` for a timed event on a month view day, or `'block'` on the time grid.
  - `startsBefore`: `boolean` — **Required.** The event began before this piece: in an earlier week, day or hour than is on show.
  - `endsAfter`: `boolean` — **Required.** The event goes on after this piece.
  - `time`: `string` — **Required.** The time the default content shows, in the calendar's `hourFormat`: a chip's start, a block's start and end, and nothing for an all-day event.
- `EventCalendarHeaderParts`: What `headerTemplate` is given to build a header from. Its fields:
  - `previous`: `React.ReactNode` — **Required.** The previous button, as the default header draws it.
  - `next`: `React.ReactNode` — **Required.** The next button.
  - `today`: `React.ReactNode` — **Required.** The today button.
  - `title`: `React.ReactNode` — **Required.** The period's title, in a live region so a change is announced.
  - `viewSwitch`: `React.ReactNode` — **Required.** The view switch.
  - `label`: `string` — **Required.** The title's text: the month, the week's first and last day, or the day.
  - `view`: `'month'` | `'week'` | `'day'` — **Required.** The view on show.
  - `date`: `Date` — **Required.** The day the period on show is read from.
  - `goPrevious`: `() => void` — **Required.** Goes back a month, a week or a day, as the previous button does.
  - `goNext`: `() => void` — **Required.** Goes on a month, a week or a day.
  - `goToday`: `() => void` — **Required.** Goes to the period holding today.
  - `setView`: `(view: EventCalendarView) => void` — **Required.** Changes the view, as the view switch does.
- `EventCalendarLabels`: The visible and accessible strings of an EventCalendar, in your app's language. Its fields:
  - `prevMonth`: `string` — The previous button's name in the month view. Default `'Previous month'`.
  - `nextMonth`: `string` — The next button's name in the month view. Default `'Next month'`.
  - `prevWeek`: `string` — The previous button's name in the week view. Default `'Previous week'`.
  - `nextWeek`: `string` — The next button's name in the week view. Default `'Next week'`.
  - `prevDay`: `string` — The previous button's name in the day view. Default `'Previous day'`.
  - `nextDay`: `string` — The next button's name in the day view. Default `'Next day'`.
  - `today`: `string` — The button that goes to today. Default `'Today'`.
  - `view`: `string` — Names the view switch. Default `'View'`.
  - `month`: `string` — The view switch's month segment. Default `'Month'`.
  - `week`: `string` — The view switch's week segment. Default `'Week'`.
  - `day`: `string` — The view switch's day segment. Default `'Day'`.
  - `allDay`: `string` — Beside the all-day row, and in an all-day event's accessible name. Default `'All day'`.
  - `timeSlots`: `string` — Names the grid of time slots in the week and day views. Default `'Time slots'`.
  - `more`: `(count: number) => string` — The button under a month view day with more events than it shows. Default `` count => `+${count} more` ``.
  - `eventCount`: `(count: number) => string` — How a month view day's accessible name says what's on it. Default ``count => (count === 1 ? '1 event' : `${count} events`)``.
- `EventCalendarView`: `'month'` | `'week'` | `'day'` — The view an EventCalendar draws its events on.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`EventCalendar` registers these variables on its own `.event-calendar` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                                   | Sass Variable                           | Default                                                                    |
| ---------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------- |
| `--bulma-event-calendar-background-color`      | `$event-calendar-background-color`      | `var(--bulma-scheme-main)`                                                 |
| `--bulma-event-calendar-border-color`          | `$event-calendar-border-color`          | `var(--bulma-border)`                                                      |
| `--bulma-event-calendar-border-width`          | `$event-calendar-border-width`          | `1px`                                                                      |
| `--bulma-event-calendar-radius`                | `$event-calendar-radius`                | `var(--bulma-radius)`                                                      |
| `--bulma-event-calendar-h`                     | `$event-calendar-h`                     | `var(--bulma-primary-h)`                                                   |
| `--bulma-event-calendar-s`                     | `$event-calendar-s`                     | `var(--bulma-primary-s)`                                                   |
| `--bulma-event-calendar-l`                     | `$event-calendar-l`                     | `var(--bulma-primary-l)`                                                   |
| `--bulma-event-calendar-invert-l`              | `$event-calendar-invert-l`              | `var(--bulma-primary-invert-l)`                                            |
| `--bulma-event-calendar-on-scheme-l`           | `$event-calendar-on-scheme-l`           | `var(--bulma-primary-on-scheme-l)`                                         |
| `--bulma-event-calendar-header-gap`            | `$event-calendar-header-gap`            | `0.75em`                                                                   |
| `--bulma-event-calendar-header-padding`        | `$event-calendar-header-padding`        | `0.75em`                                                                   |
| `--bulma-event-calendar-title-size`            | `$event-calendar-title-size`            | `1.25em`                                                                   |
| `--bulma-event-calendar-title-weight`          | `$event-calendar-title-weight`          | `var(--bulma-weight-semibold)`                                             |
| `--bulma-event-calendar-title-color`           | `$event-calendar-title-color`           | `var(--bulma-text-strong)`                                                 |
| `--bulma-event-calendar-weekday-size`          | `$event-calendar-weekday-size`          | `0.75em`                                                                   |
| `--bulma-event-calendar-weekday-color`         | `$event-calendar-weekday-color`         | `var(--bulma-text-weak)`                                                   |
| `--bulma-event-calendar-day-min-height`        | `$event-calendar-day-min-height`        | `6.5em`                                                                    |
| `--bulma-event-calendar-day-number-size`       | `$event-calendar-day-number-size`       | `0.75em`                                                                   |
| `--bulma-event-calendar-outside-color`         | `$event-calendar-outside-color`         | `var(--bulma-text-weak)`                                                   |
| `--bulma-event-calendar-lane-height`           | `$event-calendar-lane-height`           | `1.5em`                                                                    |
| `--bulma-event-calendar-lane-gap`              | `$event-calendar-lane-gap`              | `0.125em`                                                                  |
| `--bulma-event-calendar-event-inset`           | `$event-calendar-event-inset`           | `0.1875em`                                                                 |
| `--bulma-event-calendar-event-size`            | `$event-calendar-event-size`            | `0.75em`                                                                   |
| `--bulma-event-calendar-event-radius`          | `$event-calendar-event-radius`          | `var(--bulma-radius-small)`                                                |
| `--bulma-event-calendar-event-stripe-width`    | `$event-calendar-event-stripe-width`    | `0.25em`                                                                   |
| `--bulma-event-calendar-event-time-color`      | `$event-calendar-event-time-color`      | `var(--bulma-text-weak)`                                                   |
| `--bulma-event-calendar-more-color`            | `$event-calendar-more-color`            | `var(--bulma-text-weak)`                                                   |
| `--bulma-event-calendar-gutter-width`          | `$event-calendar-gutter-width`          | `3.75em`                                                                   |
| `--bulma-event-calendar-gutter-size`           | `$event-calendar-gutter-size`           | `0.6875em`                                                                 |
| `--bulma-event-calendar-gutter-color`          | `$event-calendar-gutter-color`          | `var(--bulma-text-weak)`                                                   |
| `--bulma-event-calendar-slot-height`           | `$event-calendar-slot-height`           | `1.5em`                                                                    |
| `--bulma-event-calendar-slot-line-color`       | `$event-calendar-slot-line-color`       | `var(--bulma-border-weak)`                                                 |
| `--bulma-event-calendar-hour-line-color`       | `$event-calendar-hour-line-color`       | `var(--bulma-border)`                                                      |
| `--bulma-event-calendar-slot-hover-background` | `$event-calendar-slot-hover-background` | `var(--bulma-background)`                                                  |
| `--bulma-event-calendar-now-color`             | `$event-calendar-now-color`             | `hsl(var(--bulma-danger-h), var(--bulma-danger-s), var(--bulma-danger-l))` |
| `--bulma-event-calendar-now-width`             | `$event-calendar-now-width`             | `2px`                                                                      |
| `--bulma-event-calendar-loading-opacity`       | `$event-calendar-loading-opacity`       | `0.5`                                                                      |

<!-- /bestax:generated cssvars -->
