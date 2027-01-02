---
title: TimeGrid
sidebar_label: TimeGrid
description: The `TimeGrid` component renders a grid of time slots as buttons where one can be picked, the way a booking flow offers its free times.
keywords:
  - time grid
  - time slots
  - time slot picker
  - booking times
  - appointment picker
  - getTimeSlots
---

# TimeGrid

## Overview

<!-- bestax:generated overview -->

The `TimeGrid` component renders a grid of time slots as buttons where one can be picked, the way a booking flow offers its free times.

<!-- /bestax:generated overview -->

It's for a fixed set of times, such as the free appointments in a day, where [`TimeInput`](./timeinput.md)'s wheels are for any time at all. It takes and reports the same `Date` as `TimeInput`, so one swaps for the other. The slots are Bulma buttons, and to a screen reader they're a radio group.

---

## Import

<!-- bestax:generated import -->

```tsx
import { TimeGrid, getTimeSlots } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic TimeGrid

Give it `min`, `max` and a `step` in minutes, and it builds the slots. With none of them it shows the whole day in half hours.

```tsx live
function example() {
  return <TimeGrid label="Pick a time" min="09:00" max="12:00" step={30} />;
}
```

---

### Holding the Value

`value` and `onChange` hold the picked time as a `Date`. A pick reports the slot's time on the date the value already holds, so a date picked elsewhere survives. With nothing picked yet, it's on today's date.

```tsx live
function Booking() {
  const [time, setTime] = React.useState<Date | null>(null);
  return (
    <Block>
      <TimeGrid
        label="Pick a time"
        min="09:00"
        max="12:00"
        value={time}
        onChange={setTime}
      />
      <Paragraph mt="3">
        {time ? time.toLocaleTimeString('en-US') : 'Nothing picked'}
      </Paragraph>
    </Block>
  );
}
```

---

### Your Own Slots

`data` is the list of slots, in the order you write them, as `'HH:mm'` strings or `Date`s. `getTimeSlots` builds a list from a start, an end and an interval, which you can change before you pass it on. Here the noon slot is dropped.

```tsx live
function example() {
  const slots = getTimeSlots({ min: '09:00', max: '16:00', step: 60 }).filter(
    time => time !== '12:00'
  );
  return <TimeGrid label="Pick a time" data={slots} />;
}
```

---

### Booked Slots

`unselectableTimes` returns `true` for a time that can't be picked. The slot stays in the grid, disabled, so people can see it's taken. With `data`, `min` and `max` disable the slots outside them the same way. On the day daylight saving time starts, the slots in the hour the clocks skip are disabled on their own, since those times don't exist that day.

```tsx live
function example() {
  return (
    <TimeGrid
      label="Pick a time"
      min="09:00"
      max="12:00"
      unselectableTimes={d => d.getHours() === 10}
      message="The 10 o'clock hour is booked."
    />
  );
}
```

---

### Clearing the Pick

A radio group keeps one option checked once one is. `allowDeselect` lets a second click on the checked slot, or Space, clear it, and `onChange` gets `null`. The date goes with the value, so a pick after a clear is on today's date unless you give `value` a date again.

```tsx live
function example() {
  return (
    <TimeGrid
      label="Pick a time"
      min="09:00"
      max="11:00"
      defaultValue={new Date(2026, 0, 15, 9, 30)}
      allowDeselect
    />
  );
}
```

---

### 12-Hour Clock, Seconds and Locale

`hourFormat="12"` writes the slots with AM and PM, and `enableSeconds` adds the seconds. `locale` writes them in that locale's digits and its words for AM and PM, and unset it follows a `LocaleProvider`. `format` takes over the text with a token string or `Intl.DateTimeFormat` options, as on `TimeInput`.

```tsx live
function example() {
  return (
    <Block>
      <TimeGrid label="12-hour" hourFormat="12" min="11:00" max="13:00" />
      <TimeGrid
        label="A format of your own"
        format="h:mm a"
        min="11:00"
        max="13:00"
      />
      <TimeGrid
        label="Egyptian Arabic"
        locale="ar-EG"
        dir="rtl"
        hourFormat="12"
        min="11:00"
        max="13:00"
      />
    </Block>
  );
}
```

---

### Columns

Left alone, the grid fits as many slots in a row as there's room for. `columns` sets a count, and `columnsMobile`, `columnsTablet`, `columnsDesktop`, `columnsWidescreen` and `columnsFullhd` set one per viewport, each falling back to the next narrower one and then to `columns`. A slot is never narrower than `--bulma-time-grid-slot-min-width`, so give a phone a count it has room for. That minimum is what sizes a column, and it's set for a time like `09:00 AM`. Text longer than that, from `enableSeconds` with the 12-hour clock or a long `format`, wants a wider one.

```tsx live
function example() {
  return (
    <TimeGrid
      label="Pick a time"
      min="09:00"
      max="17:00"
      columnsMobile={2}
      columnsTablet={4}
      columnsDesktop={6}
    />
  );
}
```

---

### Sizes and Colors

`size` sizes every slot, and `color` fills the checked one.

```tsx live
function example() {
  const picked = new Date(2026, 0, 15, 9, 30);
  return (
    <Block>
      <TimeGrid
        label="Small"
        size="small"
        min="09:00"
        max="11:00"
        defaultValue={picked}
      />
      <TimeGrid
        label="Medium, in link"
        size="medium"
        color="link"
        min="09:00"
        max="11:00"
        defaultValue={picked}
      />
    </Block>
  );
}
```

---

### In a Form

With a `name`, the picked time is sent with the form as `HH:mm`, or `HH:mm:ss` with `enableSeconds`, the way `TimeInput` sends it. While no slot shows as picked it sends an empty string, which includes a value at a time the grid has no slot for. A `disabled` grid sends nothing.

```tsx live
function BookingForm() {
  const [sent, setSent] = React.useState('');
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('time')));
      }}
    >
      <TimeGrid label="Pick a time" name="time" min="09:00" max="11:00" />
      <Button type="submit" color="primary" mt="3">
        Book
      </Button>
      <Paragraph mt="3">
        {sent ? `Sent time=${sent}` : 'Not sent yet'}
      </Paragraph>
    </form>
  );
}
```

---

### With a Calendar

Hold one `Date` for both. The [`Calendar`](./calendar.md) picks the day, and the grid changes the time on it.

```tsx live
function DayAndTime() {
  const [when, setWhen] = React.useState<Date | null>(
    new Date(2026, 0, 15, 10, 0)
  );
  const pickDay = (day: Date | null) =>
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
    );
  return (
    <Columns>
      <Column isNarrow>
        <Calendar aria-label="Day" value={when} onChange={pickDay} />
      </Column>
      <Column>
        <TimeGrid
          label="Time"
          min="09:00"
          max="12:00"
          value={when}
          onChange={setWhen}
        />
        <Paragraph mt="3">
          {when ? when.toLocaleString('en-US') : 'Nothing picked'}
        </Paragraph>
      </Column>
    </Columns>
  );
}
```

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the picked time as a `Date`, validates it with a schema, and shows the field's error as the control's `color` and `message`.

The form holds a `Date`, since JavaScript has no type for a time of day. Submit this one with
nothing picked, then pick a slot.

```tsx live
import { z } from 'zod';

function VisitForm() {
  const schema = z.object({ at: z.date('Pick a time') });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Visit"
      onSubmit={values => setSaved(values.at.toLocaleTimeString())}
    >
      <TimeGrid bind={form.field('at')} label="Time" min="09:00" max="12:00" />
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Booked for ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### The Date Beside the Time

Only the time of day is the user's answer. The date is the one the value had, or today's in a field
that started empty. Compare hours and minutes in the schema rather than whole dates, and join the
time to a date from another field if you have one.

```tsx live
import { z } from 'zod';

function PickupForm() {
  const schema = z.object({
    day: z.date('Pick a day'),
    at: z.date('Pick a time'),
  });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Pickup"
      onSubmit={({ day, at }) => {
        const when = new Date(day);
        when.setHours(at.getHours(), at.getMinutes(), 0, 0);
        setSaved(when.toLocaleString());
      }}
    >
      <DateInput bind={form.field('day')} label="Day" openOnFocus={false} />
      <TimeGrid
        bind={form.field('at')}
        label="Pickup time"
        data={['10:00', '10:30', '14:00', '14:30']}
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Pickup on ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Slots That Change

The form keeps the time it holds when the slots change under it. A time with no slot shows nothing
picked, and one whose slot is disabled now still shows as picked. Either way it's submitted if the
schema takes it. So when another field changes the slots, clear this one with
`form.setValue(name, null)`, or check the time against the free slots in the schema.

#### Clearing the Pick

With `allowDeselect`, picking the checked slot again clears it and the form holds `null`, so an
optional time is `z.date().nullable()`.

```tsx live
import { z } from 'zod';

function CallbackForm() {
  const schema = z.object({ at: z.date().nullable() });
  const form = useForm({ schema, defaultValues: { at: null } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Callback"
      onSubmit={({ at }) =>
        setSaved(at ? `at ${at.toLocaleTimeString()}` : 'at any time')
      }
    >
      <TimeGrid
        bind={form.field('at')}
        label="Best time to call"
        message="Leave it empty for any time"
        min="13:00"
        max="15:00"
        allowDeselect
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `We'll call ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

---

## Keyboard Navigation

| Key                         | What it does                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| `Tab`                       | Moves into the grid, to the checked slot, or the first one that can be picked, and out again. |
| `ArrowRight` or `ArrowDown` | Moves to the next slot that can be picked and checks it, wrapping at the end.                 |
| `ArrowLeft` or `ArrowUp`    | Moves to the previous slot that can be picked and checks it, wrapping at the start.           |
| `Home` and `End`            | Move to the first and the last slot that can be picked, and check it.                         |
| `Space` or `Enter`          | Checks the focused slot. With `allowDeselect`, clears it when it's the checked one.           |

The arrow keys follow the reading order of the slots, as in any radio group, so `ArrowDown` moves to the next slot, not to the one below.

---

## Accessibility

- The grid is a `role="radiogroup"` and each slot a `<button role="radio">` with `aria-checked`, the markup [`SegmentedControl`](../../components/segmentedcontrol.md) renders, which the grid is built on.
- The `label` names the group through `aria-labelledby`, and so does a labeled `Field` around it. An `aria-label` or `aria-labelledby` of your own wins over both. With none of these the group is named "Choose time", from `labels.chooseTime`, so it's never unnamed.
- The `message` describes the group through `aria-describedby`, after any ids you pass there.
- **Errors:** with a `message`, `color="danger"` marks the group `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. The default `color` doesn't count as one you set.
- The grid is one tab stop, a roving `tabindex`: the checked slot, or the first slot that can be picked while none is checked. On a server-rendered page with nothing checked, that tab stop arrives once the page has rendered in the browser.
- The check follows focus, as in a native radio group, so each arrow key calls `onChange`.
- A slot that `unselectableTimes`, `min` or `max` rules out is a disabled button. It keeps its place and its text, and the arrow keys skip it.
- `disabled` disables every slot and puts `aria-disabled="true"` on the group. A disabled `Fieldset` around the grid does the same.
- The checked slot is filled and carries Bulma's `is-selected`. In forced colors (Windows' contrast themes) the fill is replaced, so bestax's styles draw the checked slot in the system's highlight colors there.
- A slot's name is its text, the time as it's written, so what a screen reader says and what speech input takes are what's on the button. Pass `getSlotLabel` to add context such as why a disabled slot can't be picked, starting the returned name with the shown `label` so speech input still matches what's on screen.

---

## Related Components

- [TimeInput](./timeinput.md) - Any time of day, from wheels in a popover or typed.
- [Calendar](./calendar.md) - The day to go with the time, on the page.
- [DateTimeInput](./datetimeinput.md) - A date and a time in one input.
- [SegmentedControl](../../components/segmentedcontrol.md) - The radio group of buttons the grid is built on.
- [Radios](../radios.md) - A choice of anything else, sent with a form.

---

## Additional Resources

- [Storybook: TimeGrid Stories](https://bestax.io/storybook/?path=/story/form-timegrid)
- [WAI-ARIA Authoring Practices: Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                            | Default     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `React.ReactNode`                                                               | —           | Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` grid: uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —           | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single slot).                                                                                                                                                                                                                                                                                                                           |
| `value`             | `Date` \| `null`                                                                | —           | The picked time, when you hold the state. The slot with its time of day is the checked one, and a time that matches no slot checks none. `null` is nothing picked. The same type `TimeInput` takes, so the two swap.                                                                                                                                                                                                                                                                                                            |
| `defaultValue`      | `Date` \| `null`                                                                | —           | The time picked to begin with, when the grid holds its own state. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                        |
| `onChange`          | `(d: Date \| null) => void`                                                     | —           | Called with the picked time: the slot's time of day on the date `value` holds, or on today's when nothing was picked before. The arrow keys, Home and End pick the slot they move to, so each of those calls it too: the check follows focus, as in a native radio group. With `allowDeselect`, picking the checked slot again calls it with `null`, and the date goes with it: the next pick is on today's date unless `value` is given one again.                                                                             |
| `data`              | `readonly TimeSlot[]`                                                           | —           | The slots to show, in this order, each a 24-hour `'HH:mm'` or `'HH:mm:ss'` string or a `Date`, of which only the time of day is read. Left out, the grid shows `getTimeSlots({ min, max, step })`. An entry that isn't a time is left out, and so is a repeat of an earlier one. Without `enableSeconds` a slot's seconds are dropped, so `'09:00:30'` is `'09:00'`. A slot at a time the clocks skip on the value's date, when daylight saving time starts, shows disabled.                                                    |
| `min`               | `TimeSlot`                                                                      | —           | The earliest time that can be picked: a `Date`, as on `TimeInput`, or an `'HH:mm'` string. Only the time of day is read, where `TimeInput` compares the date as well, and its seconds are dropped without `enableSeconds`. Without `data` it's the first slot, midnight when unset. With `data`, the slots before it show disabled.                                                                                                                                                                                             |
| `max`               | `TimeSlot`                                                                      | —           | The latest time that can be picked, read as `min` is. Without `data` no slot comes after it, and the day's end is the limit when unset. With `data`, the slots after it show disabled.                                                                                                                                                                                                                                                                                                                                          |
| `step`              | `number`                                                                        | `30`        | Minutes between the slots built from `min` and `max`. Does nothing with `data`.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `unselectableTimes` | `(d: Date) => boolean`                                                          | —           | Predicate returning `true` for a time that can't be picked, such as one that's booked. It's given the slot's time on the date `value` holds, or on today's without one. The slot shows disabled, and the arrow keys skip it.                                                                                                                                                                                                                                                                                                    |
| `getSlotLabel`      | `(date: Date, label: string, state: { isDisabled: boolean }) => string`         | —           | Returns a slot's accessible name (`aria-label`). `label` is the slot's visible text, and `state.isDisabled` says whether the slot is disabled (by `disabled`, `min`/`max`, a skipped DST time, or `unselectableTimes`). Start what you return with `label`, so speech input still matches what people see. Left out, a slot is named by its visible text alone.                                                                                                                                                             |
| `allowDeselect`     | `boolean`                                                                       | `false`     | Lets the checked slot be picked again to clear it, by a click or by Space, which calls `onChange` with `null`. A key that moves onto the checked slot doesn't clear it. Without it one slot stays checked once one is, as in a radio group.                                                                                                                                                                                                                                                                                     |
| `disabled`          | `boolean`                                                                       | `false`     | Disables every slot. The grid leaves the tab order and carries `aria-disabled`, and the `name` is no longer sent with a form, as a disabled input's isn't. A disabled `Fieldset` around it does the same.                                                                                                                                                                                                                                                                                                                       |
| `name`              | `string`                                                                        | —           | Form field name. The picked time is sent under it as `HH:mm`, or `HH:mm:ss` with `enableSeconds`, from a hidden input beside the grid, the way an inline `TimeInput` sends it. It sends an empty string while no slot shows as checked, which includes a `value` at a time the grid has no slot for.                                                                                                                                                                                                                            |
| `form`              | `string`                                                                        | —           | The id of the form the `name` is sent with, when the grid sits outside it.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `hourFormat`        | `'12'` \| `'24'`                                                                | `'24'`      | Hour format. `'12'` writes the slots on the 12-hour clock with AM or PM.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `enableSeconds`     | `boolean`                                                                       | `false`     | Writes the slots with their seconds, and keeps apart slots that differ only by seconds.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `format`            | `Intl.DateTimeFormatOptions` \| `string`                                        | —           | Token format string or `Intl.DateTimeFormat` options for a slot's text, as on `TimeInput`. It replaces what `hourFormat` and `enableSeconds` write, though `enableSeconds` still decides whether seconds tell two slots apart.                                                                                                                                                                                                                                                                                                  |
| `locale`            | `string`                                                                        | —           | BCP-47 locale tag for the digits the slots are written in and the words a 12-hour slot shows for AM and PM, and for `Intl` formatting when `format` is `Intl` options. Unset, it is the `locale` of a `LocaleProvider` around the grid, and with neither the slots keep plain digits and AM and PM. A token `format` writes plain digits whatever the locale. Write tags with a hyphen, `"en-US"`.                                                                                                                              |
| `labels`            | `PickerLabels`                                                                  | —           | Optional translatable string overrides. The grid reads `chooseTime`, its name when nothing else names it.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | `'primary'` | The checked slot's fill. The others are plain buttons, so the fill is the difference people see. Takes the colors `SegmentedControl` and `TimeInput` take. Forced colors (Windows' contrast themes) replaces the fill, so there the checked slot is drawn in the system's highlight colors instead, whatever the `color`, which needs bestax's CSS.                                                                                                                                                                             |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                            | —           | Size of every slot, through Bulma's `are-<size>` on the grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `columns`           | `number`                                                                        | —           | How many slots sit in a row. Left out, the grid fits as many as there's room for, each at least `--bulma-time-grid-slot-min-width` wide. That minimum still holds with a count, so a count the grid has no room for runs past its edge: give a narrow viewport a smaller one. The base the viewport props fall back to, which read the way `Carousel`'s `itemsToShow<Viewport>` props do.                                                                                                                                       |
| `columnsMobile`     | `number`                                                                        | —           | The count below Bulma's tablet breakpoint. Falls back to `columns`.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `columnsTablet`     | `number`                                                                        | —           | The count from Bulma's tablet breakpoint up, until a wider viewport's prop takes over. Falls back to `columns`.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `columnsDesktop`    | `number`                                                                        | —           | The count from Bulma's desktop breakpoint up, until a wider viewport's prop takes over. Falls back to `columnsTablet`, then `columns`.                                                                                                                                                                                                                                                                                                                                                                                          |
| `columnsWidescreen` | `number`                                                                        | —           | The count from Bulma's widescreen breakpoint up, until `columnsFullhd` takes over. Falls back to `columnsDesktop`, and on down to `columns`.                                                                                                                                                                                                                                                                                                                                                                                    |
| `columnsFullhd`     | `number`                                                                        | —           | The count from Bulma's fullhd breakpoint up. Falls back to `columnsWidescreen`, and on down to `columns`.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `className`         | `string`                                                                        | —           | Additional CSS classes, on the grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `bind`              | `FieldBinding<Date \| null \| undefined>`                                       | —           | Ties the grid to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `Date`, or `null` for none, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                           |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —           | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `horizontal`        | `boolean`                                                                       | `false`     | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`           | `React.ReactNode`                                                               | —           | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                       |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —           | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName`    | `string`                                                                        | —           | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `aria-label`        | `string`                                                                        | —           | Names the group for a screen reader, in place of `label`. With no name from either, or from a labeled `Field` around it, the group is named `labels.chooseTime`.                                                                                                                                                                                                                                                                                                                                                                |
| `ref`               | `React.Ref<HTMLDivElement>`                                                     | —           | Ref forwarded to the grid's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onFocus`           | `React.FocusEventHandler<HTMLDivElement>`                                       | —           | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the slots.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `onBlur`            | `React.FocusEventHandler<HTMLDivElement>`                                       | —           | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the slots.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `...`               | All standard `<div>` attributes and Bulma helper props                          | —           | See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Types:**

- `FieldBinding`: What a control's `bind` takes: one field of a form. `form.field('email')` from `@allxsmith/bestax-forms` makes one, and so can any other holder of a form's values, such as a store of your own. `connect` returns an element that reads the field and calls `draw` with it. That element is where the field's state lives, so a change to one field renders its control and not the form around it. Its fields:
  - `connect`: `( draw: (field: FieldState<any>) => React.ReactElement, options: FieldBindingOptions ) => React.ReactElement` — **Required.** Returns an element that reads the field and calls `draw` with it.
  - `valueType`: `TValue` — Never set. It carries the type of what the field holds, for TypeScript.
- `FieldBindingOptions`: What a control tells the field it's bound to. Its fields:
  - `disabled`: `boolean` — The control's own `disabled`, for a form that leaves a disabled field out.
- `FieldState`: A field of a form, as whoever holds the form hands it to a control: what the field holds now, how to change it, and its error. It's written in the field's own terms, not in props, so a form library, or a store of your own, needs to know nothing about the control on the other end. The control turns it into its own props: which prop holds the value, what counts as empty, and how an error shows. Its fields:
  - `name`: `string` — **Required.** The field's name, which the control's `name` becomes.
  - `value`: `TValue` | `null` | `undefined` — **Required.** What the field holds. `undefined` and `null` show as the control's empty value.
  - `setValue`: `(value: TValue) => void` — **Required.** Called with the new value, not an event, each time the user changes it.
  - `onBlur`: `() => void` — Called when focus leaves the control as a whole.
  - `ref`: `React.Ref<any>` — Gets the element the control forwards its ref to. In some controls that's an element around the part that takes focus, so focus it with `focusControl`.
  - `disabled`: `boolean` — Disables the control. Left out, the control's own `disabled` stands.
  - `error`: `React.ReactNode` — The field's error, or nothing while it has none. The control turns red, is marked `aria-invalid`, and shows this as its `message` in place of the help text. `true` is an error with nothing to say: the control is marked, and its `message` stays the caller's. A group of checkboxes and an inline picker are never marked, since ARIA doesn't support that on them, so give those an error with words.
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
- `TimeSlot`: `string` | `Date` — A time of day: a 24-hour `'HH:mm'` or `'HH:mm:ss'` string, such as `'09:30'`, or a `Date`, of which only the time of day is read.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`TimeGrid` registers these variables on its own `.time-grid` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

| CSS Variable                           | Sass Variable               | Default                                     |
| -------------------------------------- | --------------------------- | ------------------------------------------- |
| `--bulma-time-grid-gap`                | `$time-grid-gap`            | `0.5rem`                                    |
| `--bulma-time-grid-slot-min-width`     | `$time-grid-slot-min-width` | `6.5em`                                     |
| `--bulma-time-grid-columns`            | `$time-grid-columns`        | `auto-fill`                                 |
| `--bulma-time-grid-columns-mobile`     | —                           | `var(--bulma-time-grid-columns)`            |
| `--bulma-time-grid-columns-tablet`     | —                           | `var(--bulma-time-grid-columns)`            |
| `--bulma-time-grid-columns-desktop`    | —                           | `var(--bulma-time-grid-columns-tablet)`     |
| `--bulma-time-grid-columns-widescreen` | —                           | `var(--bulma-time-grid-columns-desktop)`    |
| `--bulma-time-grid-columns-fullhd`     | —                           | `var(--bulma-time-grid-columns-widescreen)` |
| `--bulma-time-grid-columns-in-view`    | —                           | `var(--bulma-time-grid-columns-mobile)`     |

<!-- /bestax:generated cssvars -->
