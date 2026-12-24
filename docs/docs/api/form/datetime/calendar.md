---
title: Calendar
sidebar_label: Calendar
description: The `Calendar` component shows months on the page, not behind an input, where a click picks a day, several days or a range and each day can show what's on it.
keywords:
  - calendar
  - inline calendar
  - date calendar
  - booking calendar
  - price calendar
  - renderDay
---

# Calendar

## Overview

<!-- bestax:generated overview -->

The `Calendar` component shows months on the page, not behind an input, where a click picks a day, several days or a range and each day can show what's on it.

<!-- /bestax:generated overview -->

It's the grid the date pickers draw, on the page, with the parts a calendar needs and an input doesn't: content in each day, the month on show in your hands so you can load each month's data as it comes up, and several months side by side. It has no `Field`, label or hidden input. A form that posts a date uses [`DateInput inline`](./dateinput.md#inline) or [`DateRangeInput inline`](./daterangeinput.md#inline), which draw the same grid.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Calendar } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Calendar

A click, `Enter` or `Space` picks a day. Name the Calendar with `aria-label` or `aria-labelledby`, which makes it a group.

```tsx live
function example() {
  return <Calendar aria-label="Pick a day" />;
}
```

---

### Holding the Value

`value` and `onChange` hold the picked day, typed as on `DateInput`, so one handler fits both. With no value nothing shows as picked and the days still take focus, so a calendar that shows a day's agenda is just `value` and `onChange`.

```tsx live
function Agenda() {
  const [day, setDay] = React.useState<Date | null>(null);
  return (
    <Columns>
      <Column isNarrow>
        <Calendar aria-label="Show a day" value={day} onChange={setDay} />
      </Column>
      <Column>
        <Title as="h3" size="6">
          {day ? day.toDateString() : 'Pick a day'}
        </Title>
        <Paragraph>
          {day && day.getDay() % 6 !== 0
            ? 'Stand-up at 9:30, design review at 14:00.'
            : 'Nothing on.'}
        </Paragraph>
      </Column>
    </Columns>
  );
}
```

---

### Picking a Range

`selectionMode="range"` picks a start and then an end, and `onChange` gets both in one call, start first. The value is a `[start, end]` pair, as on `DateRangeInput`. While the end is pending the grid previews the range to the day under the pointer or the focus, and `Escape` drops the start. `monthsToShow={2}` shows a stay that crosses a month's end.

With `granularity` it picks a range of weeks, months, quarters or years. Each end is then the first day of its period, the end's too: June to August is 1 June and 1 August, so the end isn't the range's last day. [`DateRangeInput`](./daterangeinput.md#weeks-months-quarters-and-years) shows how to filter by one.

```tsx live
import type { DateRangeValue } from '@allxsmith/bestax-bulma';

function Stay() {
  const [stay, setStay] = React.useState<DateRangeValue>([null, null]);
  const [start, end] = stay;
  return (
    <Block>
      <Calendar
        aria-label="Your stay"
        selectionMode="range"
        monthsToShow={2}
        min={new Date()}
        value={stay}
        onChange={setStay}
      />
      <Paragraph mt="3">
        {start && end
          ? `${start.toDateString()} to ${end.toDateString()}`
          : 'Pick a check-in day, then a check-out day.'}
      </Paragraph>
    </Block>
  );
}
```

```tsx live
<Calendar
  aria-label="Report period"
  selectionMode="range"
  granularity="month"
/>
```

---

### Picking Several Days

`selectionMode="multiple"` picks as many days as you like, or up to `maxSelected`. A click adds a day and another takes it out. The value is a `Date[]`, and `onChange` gets the whole new list each time, earliest first, whatever order the days were picked in. With `maxSelected` picked, the other days show disabled until one is taken out, though the keys still move through them.

```tsx live
function Shifts() {
  const [shifts, setShifts] = React.useState<Date[]>([]);
  return (
    <Block>
      <Calendar
        aria-label="Pick up to four shifts"
        selectionMode="multiple"
        maxSelected={4}
        value={shifts}
        onChange={setShifts}
      />
      <Paragraph mt="3">{shifts.length} of 4 shifts picked</Paragraph>
    </Block>
  );
}
```

For the same thing behind a form field, use [`MultiDateInput`](./multidateinput.md).

---

### Presets

`presets` lists ready-made values beside the calendar, above it on a narrow screen. Each holds what the Calendar's `value` does: a day or `null`, a `[start, end]` pair with `selectionMode="range"`, or a list with `"multiple"`, which takes the place of what's picked. With `granularity`, a day anywhere in a period picks that period. A click goes through `onChange` and turns to the month it's in, through `onMonthChange` when you hold the `month`. One the calendar can't pick, or a range with only one end, is disabled.

Give `value` a function for a day that moves. It runs again on the click, so "Today" picks the right day on a page left open overnight. A preset that was disabled stays so until the calendar renders again. The function runs on each render too, so keep it quick, with no side effects.

```tsx live
<Calendar
  aria-label="Pick a day"
  presets={[
    { label: 'Today', value: () => new Date() },
    { label: 'New Year’s Day', value: new Date(2027, 0, 1) },
    { label: 'None', value: null },
  ]}
/>
```

---

### Content in a Day

`dayTemplate` draws under a day's number, inside its button: a dot, a count, a price. Keep it to a short line of text or an icon, with nothing in it to click, since a day is a button. A line too long for a compact day is cut short, and `isFullwidth` makes room.

A day's name is its full date, so a screen reader doesn't read what `dayTemplate` draws. Say the same thing in `getDayLabel`, which gets the full date as its second argument. Start the name with what the day shows, its number, which `getDayLabel` gets as its third argument in the grid's digits, and then the text `dayTemplate` draws, in the same words, and end it with the full date, so someone using speech input can say what they see ([WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)). A dot or a color with no words behind it fails [WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html) and [1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

```tsx live
function Fares() {
  const fare = (date: Date) => 60 + ((date.getDate() * 7) % 50);
  return (
    <Calendar
      aria-label="Pick a departure day"
      dayTemplate={date => `$${fare(date)}`}
      getDayLabel={(date, label, shownNumber) =>
        `${shownNumber}, $${fare(date)}, ${label}`
      }
    />
  );
}
```

`dayTemplate` also gets the day's state, `isToday`, `isSelected`, `isDisabled` and `isOutsideMonth`, so it can draw a picked day's content to suit the fill behind it.

---

### Loading Each Month

`month` and `onMonthChange` hold the month on show. `onMonthChange` gets the first day of the new month from the header's buttons, `PageUp` and `PageDown`, an arrow key that crosses a month's edge, and a pick in the year list, which is where an app loads that month's data. `loading` marks the grids `aria-busy` and dims the day content while it arrives, and leaves the days, their focus and the keys working.

```tsx live
function Slots() {
  const [month, setMonth] = React.useState(() => new Date());
  const [day, setDay] = React.useState<Date | null>(null);
  const [loading, setLoading] = React.useState(false);
  // Stands in for a fetch of the month's free slots.
  React.useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, [month]);
  const slotsLeft = (date: Date) =>
    date.getDay() % 6 === 0 ? 0 : (date.getDate() % 5) + 1;
  return (
    <Calendar
      aria-label="Book a slot"
      month={month}
      onMonthChange={setMonth}
      loading={loading}
      value={day}
      onChange={setDay}
      shouldDisableDate={date => slotsLeft(date) === 0}
      dayTemplate={date => slotsLeft(date) > 0 && `${slotsLeft(date)} left`}
      getDayLabel={(date, label, shownNumber) =>
        slotsLeft(date) > 0
          ? `${shownNumber}, ${slotsLeft(date)} left, ${label}`
          : label
      }
    />
  );
}
```

`defaultMonth` sets the first month when the Calendar holds it. With neither, it opens on the month of `value`, or else today's, on a page inside `min` and `max` where they leave room for it, so a value outside them opens on the month of the bound it passed rather than on days that are all disabled. `month` and `defaultMonth` are shown as given, so give `defaultMonth` to open on a value outside the bounds.

---

### A Calendar You Only Read

`readOnly` keeps focus and the keys moving through the days, so their content can be read, and picks nothing. The grids are `aria-readonly`.

```tsx live
function Holidays() {
  const holidays: Record<string, string> = {
    '12-25': 'Christmas Day',
    '12-31': "New Year's Eve",
  };
  const holiday = (date: Date) =>
    holidays[`${date.getMonth() + 1}-${date.getDate()}`];
  return (
    <>
      <Title as="h2" size="5" id="holidays-heading">
        Team holidays
      </Title>
      <Calendar
        aria-labelledby="holidays-heading"
        readOnly
        defaultMonth={new Date(new Date().getFullYear(), 11, 1)}
        dayTemplate={date => holiday(date) && <Icon name="star" size="small" />}
        getDayLabel={(date, label) =>
          holiday(date) ? `${label}, ${holiday(date)}` : label
        }
      />
    </>
  );
}
```

`disabled` stops both: nothing can be focused or picked, and the month can't change. A `<Fieldset disabled>` around the Calendar does the same.

---

### Several Months

`monthsToShow` sets months side by side. They wrap to a column where the width runs out, with CSS alone, so a server renders them right. The previous button sits on the first month and the next button on the last, and both move every month by `monthsToShow`. The arrow keys cross from one month's grid into the next, and the Calendar keeps one tab stop. A key that takes focus past the months on show brings that month in: as the first month moving forward, and as the last moving back.

```tsx live
<Calendar aria-label="Pick a day" monthsToShow={3} />
```

A nearby month's days fill each month's first and last weeks, dimmed, except where that month is on show beside it, so no day shows twice. `nearbyMonthDays={false}` hides them all.

---

### Months and Years

`granularity="month"` shows a year's months and `"year"` the year list, and a pick is the first day of that month or year, as on `DateInput`. With `selectionMode="multiple"` the list holds the first day of each, and with `selectionMode="range"` it picks a [range](#picking-a-range) of them. At `"month"`, `month` is read as its year, the one the grid shows, and `onMonthChange` gets 1 January of each new year on show. At `"year"`, `month` is the year the list opens on, and `onMonthChange` isn't called, since the list shows every year. `monthsToShow` changes only the day grid.

```tsx live
function MonthAndYear() {
  return (
    <Columns>
      <Column isNarrow>
        <Calendar aria-label="Pick a month" granularity="month" />
      </Column>
      <Column isNarrow>
        <Calendar aria-label="Pick a year" granularity="year" />
      </Column>
    </Columns>
  );
}
```

---

### Weeks and Quarters

`granularity="week"` keeps the day grid and picks a whole week: the row answers hover and keyboard focus, every day of the picked week shows picked, and `onChange` gets the week's first day by `firstDayOfWeek`. `granularity="quarter"` shows a year's four quarters and picks the first day of one. `month`, `onMonthChange` and `monthsToShow` work at `"week"` as they do over days, and at `"quarter"` as they do at `"month"`.

`weekNumbers` adds a column of week numbers before the days, at any granularity that shows them. A week that starts on Monday is numbered the ISO 8601 way, and any other from the week holding 1 January.

```tsx live
<Columns>
  <Column isNarrow>
    <Calendar
      aria-label="Pick a week"
      granularity="week"
      firstDayOfWeek={1}
      weekNumbers
    />
  </Column>
  <Column isNarrow>
    <Calendar aria-label="Pick a quarter" granularity="quarter" />
  </Column>
</Columns>
```

---

### Min, Max and Disabled Days

`min`, `max`, `shouldDisableDate` and `unselectableDates` work as on `DateInput`. The days they rule out show disabled, and the header stops at `min` and `max`. A `value` before `min` opens on `min`'s month, and one after `max` on `max`'s, the last month on show with `monthsToShow`, and at `granularity="month"` on the bound's year.

```tsx live
function Weekdays() {
  const today = new Date();
  const inSixWeeks = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 42
  );
  return (
    <Calendar
      aria-label="Pick a weekday"
      min={today}
      max={inSixWeeks}
      shouldDisableDate={date => date.getDay() % 6 === 0}
    />
  );
}
```

---

### Full Width

`isFullwidth` stretches the months to the width of their container, and each day to its column, which leaves room for longer content.

```tsx live
function WideFares() {
  const fare = (date: Date) => 60 + ((date.getDate() * 7) % 50);
  return (
    <Calendar
      aria-label="Pick a departure day"
      isFullwidth
      monthsToShow={2}
      dayTemplate={date => `from $${fare(date)}`}
      getDayLabel={(date, label, shownNumber) =>
        `${shownNumber}, from $${fare(date)}, ${label}`
      }
    />
  );
}
```

---

### Sizes and Colors

`color` colors the picked days, with today and the focus ring in its `-on-scheme` variant, and `size` sizes the days, as on the date pickers.

```tsx live
<Columns isMultiline>
  <Column isNarrow>
    <Calendar aria-label="Small" size="small" color="info" />
  </Column>
  <Column isNarrow>
    <Calendar aria-label="Large" size="large" color="success" />
  </Column>
</Columns>
```

---

### Locale

`locale` names the days and months, and the days' accessible names, in its language. It writes the days and years in the digits that locale writes a date in, so an Egyptian Arabic Calendar runs from ١ to ٣٠. With no locale, its own or a provider's, they keep plain digits, and a `-u-nu-` extension picks the digits, as in `ar-EG-u-nu-latn`. Inside a [`LocaleProvider`](../../helpers/localeprovider.md) the Calendar takes the provider's locale and its first day of the week, as the pickers do. `labels` takes the header buttons' names in your app's language.

```tsx live
<Calendar
  aria-label="Choisir un jour"
  locale="fr-FR"
  firstDayOfWeek={1}
  labels={{ prevMonth: 'Mois précédent', nextMonth: 'Mois suivant' }}
/>
```

---

### Server Rendering

The server and the browser render the same markup when the Calendar has a `month`, a `defaultMonth` or a picked `value`, and a `locale`. With none of the first three, the first month comes from the clock, which can read a different month on the server, so give one of them on a server-rendered page. Without a `locale`, here or through a `LocaleProvider`, the month's name and the weekdays come in the server's language on the server and the reader's in the browser. Today is marked once the page hydrates, by the reader's clock. The days' full-date names arrive then too, since a server and a browser can spell them differently, and until then a day is named by its number and the text `dayTemplate` draws.

---

## Keyboard Navigation

The day grid's keys are the date pickers'. With several months, they cross from one month into the next.

| Key                   | Action                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `Enter` / `Space`     | Pick the focused day, or with several, add it or take it out; in a range, the start and then the end |
| `Escape`              | Drop a range's start that has no end yet                                                             |
| `←` / `→`             | Move focus by ±1 day                                                                                 |
| `↑` / `↓`             | Move focus by ±1 week                                                                                |
| `PageUp` / `PageDown` | Move focus by ±1 month                                                                               |
| `Shift+PageUp/Down`   | Move focus by ±1 year                                                                                |
| `Home` / `End`        | Jump to the start / end of the week                                                                  |
| `Tab`                 | Move between the header's buttons and the focused day, one tab stop                                  |

The month grid and the year list take the keys of [`DateInput`'s](./dateinput.md#on-the-month-grid-granularitymonth), with no popover to close, and so does the [quarter grid](./dateinput.md#on-the-quarter-grid-granularityquarter). At `granularity="week"` the day grid's keys move a day at a time, and `Enter` or `Space` picks the focused day's week.

---

## Accessibility

- The root is a `<div>`. An `aria-label` or `aria-labelledby` on it names the Calendar and makes it a `role="group"`, and so does a labeled `Field` around it, whose label names it when you give it no name of your own.
- Each month is a `role="grid"` named by its month and year, its weeks `role="row"`s and the days on show `button`s with `role="gridcell"`. Picked days are `aria-selected`, and today has `aria-current="date"`.
- A day the grid leaves blank, a nearby month's day with `nearbyMonthDays` off or one whose month is on show beside it, draws nothing. A week left with no day on show keeps its place, so the grid keeps its height and months side by side line up, and is hidden from assistive technology rather than read as an empty row. A blank day is still a cell of its week, an empty one with no name, so the days after it keep their weekday's column.
- In forced colors (Windows' contrast themes), the fill that marks a picked day, month or year, a range's band, and the year the header's year list is on, is replaced, so bestax's styles draw each of those cells, and every day of a picked range, in the system's highlight colors there, or in the system's color for a disabled control when it's disabled. What `dayTemplate` draws in them takes the same colors, unless it sets its own. While a range's end is still being picked, only its start is filled, and the day it would end on keeps its dashed edge.
- At `granularity="week"` the grid stays a grid of days. Every day of the picked week is `aria-selected`, so the grid is `aria-multiselectable`, and a day is `aria-disabled` only when no day of its week can be picked. The week's row takes the hover fill and, around the focused day's own ring, the focus ring, where the browser supports `:has()`.
- The quarter grid is a `role="grid"` with one `role="row"`, named by the year in its header. Each quarter is named by the text it shows ("Q3"), whose letter comes from the `quarter` label.
- With `weekNumbers`, each week's row starts with a `role="rowheader"` named by the `week` label and its number ("Week 51"). The numbers aren't buttons and take no focus, and a week with no day on show has no number. The column's header sits in the weekday row, which is hidden here, so the week's own name carries the word.
- In forced colors, a disabled day, month or year, and a disabled month or arrow button in the header, draws in the system's color for a disabled control, at full strength rather than faded.
- Each day is named by its full date in the Calendar's locale, such as "Friday, November 20, 2026", which `getDayLabel` gets as its `label`. The weekday row is hidden from assistive technology, since every day's name carries its weekday, so moving down a week reads the whole date rather than "27". On a server-rendered page the full names arrive once the page hydrates, and until then a day is named by its number and what `dayTemplate` draws.
- What `dayTemplate` draws isn't read, since a day's name is its date: pair it with `getDayLabel`. On a day it draws text for, start the name with the day's number and that text, in the words the day shows.
- A range's ends are described as "Start date" and "End date", the day a pending range would end on as "Choose as end date", and a polite live region states the range in words as it's picked, as on `DateRangeInput`. The month and quarter grids and the year list do the same for a range of theirs and are `aria-multiselectable`, and at `granularity="week"` every day of the first and last week says which end it is.
- With `selectionMode="multiple"` each grid, and the year list at `granularity="year"`, is `aria-multiselectable`, and a polite live region says how many days are picked ("Selected dates: 2", or "Selected dates: 2 / 4" with `maxSelected`) after each pick, in the words of the `selectedDates` label. The days `maxSelected` rules out are `aria-disabled` rather than `disabled`, so the keys still reach them.
- `readOnly` puts `aria-readonly="true"` on the grids and keeps the tab stop and the keys. `disabled` puts `aria-disabled="true"` on them and disables every button.
- `loading` puts `aria-busy="true"` on the grids and keeps the grid and its focus where they were.
- A roving `tabindex` keeps one day focusable in the whole Calendar, whatever `monthsToShow` is. When the focused day is disabled, the tab stop moves to the nearest enabled day of the months on show.
- Closing the year list, with a pick or `Escape`, puts focus back on the grid's tab stop.
- On a right-to-left page the previous-month chevron points right.
- `presets` are a list named "Presets" (`labels.presets`), each one a `button`, so a screen reader says how many there are. The list comes before the calendar in the tab order. A preset that can't be picked is `disabled`, and in forced colors it draws in the system's color for a disabled control.

---

## Related Components

- [DateInput](./dateinput.md) - A date, month or year in a form, in a popover or `inline`.
- [DateRangeInput](./daterangeinput.md) - A start and end date in a form.
- [MultiDateInput](./multidateinput.md) - Several dates in a form.
- [Fieldset](../fieldset.md) - Disables a Calendar with the rest of a form section.

---

## Additional Resources

- [Storybook: Calendar Stories](https://bestax.io/storybook/?path=/story/form-calendar)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                                              | Default    | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selectionMode`     | `'single'` \| `'multiple'` \| `'range'`                                                           | `'single'` | How a click, Enter or Space picks: `'single'` picks one day, `'multiple'` adds a day to a list or takes it back out, and `'range'` picks a range's start and then its end. With `granularity` each picks weeks, months, quarters or years the same way. The value's type follows it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `value`             | `Date` \| `null` \| `Date[]` \| `DateRangeValue`                                                  | —          | The picked day when you hold the state, or `null` for none: a `Date`, with `selectionMode="multiple"` a list of them, where `[]` is empty, or with `selectionMode="range"` a `[start, end]` pair, start first, where `[null, null]` is empty. Picking then only calls `onChange`, and nothing changes until you pass the new value. With neither this nor `defaultValue`, nothing shows as picked. A new value from outside doesn't turn the month on show: hold `month` to show it.                                                                                                                                                                                                                                                                                                                    |
| `defaultValue`      | `Date` \| `null` \| `Date[]` \| `DateRangeValue`                                                  | —          | The value to begin with, when the Calendar holds its own state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onChange`          | `(value: Date \| null) => void` \| `(value: Date[]) => void` \| `(value: DateRangeValue) => void` | —          | Called with what was picked: the day, typed as `DateInput`'s so one handler fits both, with `selectionMode="multiple"` the new list, earliest first, or with `selectionMode="range"` both ends in one call, start first, once the second is picked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `presets`           | `PickerPreset<Date \| null>[]` \| `PickerPreset<Date[]>[]` \| `PickerPreset<DateRangeValue>[]`    | —          | Ready-made days, such as "Today", to pick from a list of buttons beside the calendar, above it on a narrow screen. A click picks through `onChange` and turns to the month it's in. `null` picks nothing. One the calendar can't pick is disabled. Give `value` a function for a day that moves, so it's worked out on the click.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `maxSelected`       | `number`                                                                                          | —          | With `selectionMode="multiple"`, how many days can be picked. Once that many are, the others show disabled and can't be picked, though the keys still move through them, until one is taken out. A `value` with more keeps them all. A picked day that `min`, `max` or a disabled-day prop rules out counts too, and can't be taken out here, so leave room for any your `value` starts with.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `month`             | `Date`                                                                                            | —          | The month on show when you hold the state: any day in it, read as the month. With `monthsToShow`, the first of the months. Changing it from inside only calls `onMonthChange`, and nothing moves until you pass the new month. At `granularity="month"` or `"quarter"` it's read as its year, the year the month or quarter grid shows, and at `"year"` it's the year the list opens on.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `defaultMonth`      | `Date`                                                                                            | —          | The month on show to begin with, when the Calendar holds its own state. Unset, it's the month of `value` (a range's start), or else today's, kept inside `min` and `max`, and with `monthsToShow` moved back so the months on show end by `max`, though never before `min`'s month. On a server render today is the server's, so give this, `month` or a picked `value` there.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onMonthChange`     | `(month: Date) => void`                                                                           | —          | Called with the first day of the new month on show, whenever a move takes focus past the months on show: the header's buttons, a key (an arrow, PageUp or PageDown, Home or End) crossing a month's edge, a click on a nearby month's day, or a pick in the year list. Load that month's data from here. At `granularity="month"` or `"quarter"` it's called as the year on show changes, with 1 January of that year, and at `"year"` it isn't called, since the list shows every year.                                                                                                                                                                                                                                                                                                                |
| `monthsToShow`      | `number`                                                                                          | `1`        | How many months show side by side, over the day grid. They wrap to a column where the width runs out, one previous and next pair moves them all by this many, and the arrow keys cross from one month into the next. The month and quarter grids and the year list show one panel whatever it is.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `dayTemplate`       | `(date: Date, state: CalendarDayState) => React.ReactNode`                                        | —          | Draws content inside a day's button, under its number: a dot, a count, a price. Phrasing content only, with nothing in it to click or focus. Say the same thing in `getDayLabel`, in the same words where this draws text: a day's name is its date, so a screen reader doesn't read what this draws.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `getDayLabel`       | `(date: Date, label: string, shownNumber: string) => string`                                      | —          | Returns a day's accessible name. `label` is the default, the full date in the Calendar's locale ("Tuesday, October 20, 2026"), and `shownNumber` is the day's number as its cell shows it, in the grid's digits ("20", or "٢٠" in Egyptian Arabic). On a day `dayTemplate` draws text for, start the name with what the day shows, its number and then that text, and end it with `label`: `` (date, label, shownNumber) => `${shownNumber}, 3 left, ${label}` ``. Someone using speech input says what they see, and a name with the day's words in another order, or in other words, may not match. On a server-rendered page the full-date names arrive once the page hydrates, as the pickers' full weekday names do, and until then a day is named by its number and the text `dayTemplate` draws. |
| `loading`           | `boolean`                                                                                         | `false`    | The month's data is on its way. The grids are `aria-busy` and the day content dims, while the days, their focus and the keys keep working.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `readOnly`          | `boolean`                                                                                         | `false`    | Days can be focused and read but not picked, and the grids are `aria-readonly`. For a calendar that only shows things.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `disabled`          | `boolean`                                                                                         | `false`    | Nothing can be focused or picked, and the month can't change. A `<Fieldset disabled>` around it does the same.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `isFullwidth`       | `boolean`                                                                                         | `false`    | Stretches the grid to the width of its container (Bulma's `is-fullwidth`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `min`               | `Date`                                                                                            | —          | Earliest day that can be picked. Its time of day doesn't count, so `min={new Date()}` allows today. Days before it show disabled, and a `value` before it opens on its month rather than the value's, unless `month` or `defaultMonth` says otherwise. One before year 1, or none, counts as the start of year 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `max`               | `Date`                                                                                            | —          | Latest day that can be picked. Days after it show disabled, and a `value` after it opens on its month rather than the value's, as the last month on show with `monthsToShow`, unless `month` or `defaultMonth` says otherwise.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `shouldDisableDate` | `(date: Date) => boolean`                                                                         | —          | Rules days out, such as weekends. They show disabled and can't be picked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `unselectableDates` | `Date[]`                                                                                          | —          | Days that can't be picked, matched by calendar day. Merged with `shouldDisableDate`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `locale`            | `string`                                                                                          | —          | BCP-47 locale for the day and month names, the digits the days and years are written in, and the days' accessible names. Unset, it's a `LocaleProvider`'s, and with neither, the runtime's, while the days and years keep plain digits. On a server render that is the server's, so the server and the browser can name the month and the weekdays in different languages: give a locale, here or through a `LocaleProvider`, where the two can differ. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                             |
| `firstDayOfWeek`    | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                                     | `0`        | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it's the first day of the week in the Calendar's locale, and elsewhere, or with seven `dayNames` of your own, Sunday.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `dayNames`          | `string[]`                                                                                        | —          | The seven day names, shown exactly as given from the first column, so they start on the day the week does, as on `DateInput`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `monthNames`        | `string[]`                                                                                        | —          | The twelve month names.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `nearbyMonthDays`   | `boolean`                                                                                         | `true`     | Shows the dimmed days of the months before and after, to fill each week.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `weekNumbers`       | `boolean`                                                                                         | `false`    | Adds a column of week numbers before the days of each month on show. A week that starts on Monday is numbered as ISO 8601 numbers it, where week 1 is the one holding 4 January, so the first days of January can fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons: at `granularity="week"` a week is picked by any of its days.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                   | —          | Bulma color for the picked days. Today and the focus ring take its `-on-scheme` variant. Unset, the `--bulma-dateinput-*` variables decide, and they follow `primary`. Forced colors (Windows' contrast themes) replaces the fill, so there the picked days are drawn in the system's highlight colors instead, whatever the color, which needs bestax's CSS.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                                              | —          | Size of the cells and their text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `granularity`       | `'day'` \| `'week'` \| `'month'` \| `'quarter'` \| `'year'`                                       | `'day'`    | `'week'` keeps the day grid, where a pick takes the whole week and every day of the picked week is selected, `'month'` shows a year's months, `'quarter'` its four quarters and `'year'` the year list. A pick is the first day of that period, as on `DateInput`: for a week, the day it starts on by `firstDayOfWeek`. A week can be picked while any day in it can, so a day that is disabled on its own still picks its week. With `selectionMode="multiple"` the list holds each period's first day. With `selectionMode="range"` a range runs from one period to another, and both its ends are first days: June to August is 1 June and 1 August, so the end is the first day of the last period, not the range's last day.                                                                      |
| `labels`            | `PickerLabels`                                                                                    | —          | The visible and accessible strings, in your app's language, as on the date pickers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `textColor`         | [Bulma color](../../helpers/valid-values.md) \| `'inherit'` \| `'current'`                        | —          | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `bgColor`           | [Bulma color](../../helpers/valid-values.md) \| `'inherit'` \| `'current'`                        | —          | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `className`         | `string`                                                                                          | —          | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ref`               | `React.Ref<HTMLDivElement>`                                                                       | —          | Forwarded to the root `<div>`. It doesn't take focus itself, so focus the control through it with `focusControl`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `aria-label`        | `string`                                                                                          | —          | Names the Calendar, which makes its root a `role="group"`. Each month's grid keeps its own name, its month and year.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `aria-labelledby`   | `string`                                                                                          | —          | The ids of what names the Calendar, such as a heading above it, which makes its root a `role="group"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onFocus`           | `React.FocusEventHandler<HTMLDivElement>`                                                         | —          | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the header buttons and the days.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onBlur`            | `React.FocusEventHandler<HTMLDivElement>`                                                         | —          | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the header buttons and the days.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`               | All standard `<div>` attributes and Bulma helper props                                            | —          | See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Types:**

- `CalendarDayState`: What `Calendar`'s `dayTemplate` is told about the day it draws. Its fields:
  - `isToday`: `boolean` — **Required.** It's today. Always `false` on the server and until the page hydrates.
  - `isSelected`: `boolean` — **Required.** It's picked, or it's an end of the picked range or inside it.
  - `isDisabled`: `boolean` — **Required.** It can't be picked: the Calendar is `disabled`, or the day is outside `min` and `max`, or ruled out by `shouldDisableDate` or `unselectableDates`, or `maxSelected` days are picked and it isn't one of them.
  - `isOutsideMonth`: `boolean` — **Required.** It belongs to the month before or after, shown because of `nearbyMonthDays`.
- `DateRangeValue`: `[Date | null, Date | null]` — A range of days, start first. Either end may be `null` while the range is half filled, and `[null, null]` is empty. A picker whose `granularity` is a week, month, quarter or year gives each end as the first day of its period, the end's too, so the range runs on to the end of that last period.
- `PickerLabels`: Translatable strings used across the pickers. Pass via the `labels` prop to override defaults; consumers manage their own locale-driven mapping. Its fields:
  - `prevMonth`: `string`
  - `nextMonth`: `string`
  - `prevYear`: `string` — Month grid header: steps back a year.
  - `nextYear`: `string` — Month grid header: steps forward a year.
  - `chooseDate`: `string`
  - `chooseWeek`: `string` — Launcher and popover name when the picker selects a week.
  - `chooseMonth`: `string` — Launcher and popover name when the picker selects a month.
  - `chooseQuarter`: `string` — Launcher and popover name when the picker selects a quarter.
  - `chooseYear`: `string` — Launcher, popover and year list name when the picker selects a year.
  - `week`: `string` — Names the week-number column `weekNumbers` adds, and with its number each week in it: "Week 51". Default `'Week'`.
  - `quarter`: `string` — What a quarter is written with before its number, "Q3": in the quarter grid's cells, where it is the cell's accessible name too, and in a quarter picker's field, for the `Q` format token. Default `'Q'`.
  - `rangeStart`: `string` — Range picking: names the start of a range, in the calendar and the field.
  - `rangeEnd`: `string` — Range picking: names the end of a range, in the calendar and the field.
  - `rangePreviewEnd`: `string` — Range picking: describes the day a pending range would end on, the one the pointer or the keyboard is on, until it is picked.
  - `rangeSeparator`: `string` — Range picking: shown between the start and end inputs.
  - `chooseDateRange`: `string` — Range picking: names the launcher and the popover.
  - `chooseDates`: `string` — Picking several dates: names the launcher and the popover.
  - `selectedDates`: `string` — Picking several dates: goes before how many are picked, which a screen reader hears after each pick, "Selected dates: 3".
  - `dateSeparator`: `string` — Picking several dates: written between the dates in the field. Default `', '`.
  - `presets`: `string` — Names the list of `presets` beside the calendar. Default `'Presets'`.
  - `hours`: `string`
  - `minutes`: `string`
  - `seconds`: `string`
  - `ampm`: `string` — Time wheels: names the AM/PM column a 12-hour picker shows. Default `'AM/PM'`.
  - `increaseHours`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `decreaseHours`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `increaseMinutes`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `decreaseMinutes`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `increaseSeconds`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `decreaseSeconds`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `toggleAmPm`: `string` — **Deprecated.** Rendered nowhere: no picker reads it. It goes in the next major.
  - `chooseTime`: `string`
  - `timeRangeStart`: `string` — Time range picking: names the start input and the start's wheels.
  - `timeRangeEnd`: `string` — Time range picking: names the end input and the end's wheels.
  - `chooseTimeRange`: `string` — Time range picking: names the launcher and the popover.
  - `chooseDateTime`: `string`
  - `chooseDateTimeRange`: `string` — Date and time range picking: names the launcher and the popover.
  - `now`: `string`
  - `today`: `string`
  - `clear`: `string`
  - `cancel`: `string`
  - `ok`: `string`
  - `reset`: `string` — Mobile footer: text link that reverts to the value at open (like iOS).
  - `done`: `string` — Mobile footer: aria-label for the circular checkmark commit button.
  - `time`: `string` — DateTimeInput footer: label preceding the selected-time display.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

Each month on show is the date pickers' calendar, `.dateinput`, so the `--bulma-dateinput-*` variables on [`DateInput`'s page](./dateinput.md#css--sass-variables) theme its days, a theme written for the pickers themes the Calendar too, and the three `--bulma-dateinput-cell-content-*` ones style what `dayTemplate` draws. The variables below are the Calendar's own: its frame and the gap between its months.

<!-- bestax:generated cssvars -->

`Calendar` registers these variables on its own `.calendar` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

| CSS Variable                        | Sass Variable                | Default                      |
| ----------------------------------- | ---------------------------- | ---------------------------- |
| `--bulma-calendar-months-gap`       | `$calendar-months-gap`       | `var(--bulma-block-spacing)` |
| `--bulma-calendar-padding`          | `$calendar-padding`          | `0.75rem`                    |
| `--bulma-calendar-background-color` | `$calendar-background-color` | `var(--bulma-scheme-main)`   |
| `--bulma-calendar-border-color`     | `$calendar-border-color`     | `var(--bulma-border)`        |
| `--bulma-calendar-radius`           | `$calendar-radius`           | `var(--bulma-radius)`        |

<!-- /bestax:generated cssvars -->
