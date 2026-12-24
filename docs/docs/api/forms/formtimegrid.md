---
title: FormTimeGrid
sidebar_label: FormTimeGrid
sidebar_position: 54
description: "The `FormTimeGrid` component is a `TimeGrid` bound to a field of a form: the form holds a `Date` whose time of day is the slot picked, or `null` while nothing is, and the field's error shows as its own `color` and `message`."
keywords:
  - time slots
  - booking
  - validation
  - React Hook Form
---

# FormTimeGrid

## Overview

<!-- bestax:generated overview -->

The `FormTimeGrid` component is a `TimeGrid` bound to a field of a form: the form holds a `Date` whose time of day is the slot picked, or `null` while nothing is, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`TimeGrid`](../form/datetime/timegrid.md) with
the wiring done. It takes every prop `TimeGrid` takes except `value` and `defaultValue`, which the
form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormTimeGrid } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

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
      <FormTimeGrid name="at" label="Time" min="09:00" max="12:00" />
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Booked for ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### The Date Beside the Time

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
      <FormDateInput name="day" label="Day" openOnFocus={false} />
      <FormTimeGrid
        name="at"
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

### Slots That Change

The form keeps the time it holds when the slots change under it. A time with no slot shows nothing
picked, and one whose slot is disabled now still shows as picked. Either way it's submitted if the
schema takes it. So when another field changes the slots, clear this one with
`form.setValue(name, null)`, or check the time against the free slots in the schema.

### Clearing the Pick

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
      <FormTimeGrid
        name="at"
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

### Typing the Name

With `control={form.control}`, `name` is held to the form's date fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the group's description.** `TimeGrid` ties its `message` to the
  `role="radiogroup"` element with `aria-describedby`.
- **`aria-invalid` is set on the group while the field has an error.**
- **With nothing picked, the message alone carries the error.** The `color` is the checked slot's
  fill, so the danger color shows on the grid once a slot is checked.
- **A failed submit moves focus into the grid** when it's the first field with an error: to the
  checked slot, or to the first one that can be picked while none is.
- **The field counts as touched once focus leaves the grid,** not as the arrow keys move between
  slots. This needs `@allxsmith/bestax-bulma` 5.93.1 or later.
- Everything on the [`TimeGrid` page](../form/datetime/timegrid.md#accessibility) applies.

---

## Related Components

- [`TimeGrid`](../form/datetime/timegrid.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormTimeInput`](./formtimeinput.md): Any time of day, typed or picked.
- [`FormDateInput`](./formdateinput.md): The day to go with the time.

---

## Additional Resources

- [Storybook: FormTimeGrid Stories](https://bestax.io/storybook/?path=/story/forms-formtimegrid--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                            | Default     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | `FieldPath<TFieldValues>`                                                       | —           | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                             |
| `control`           | `Control<TFieldValues, any, TTransformedValues>`                                | —           | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                              |
| `rules`             | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —           | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                               |
| `defaultValue`      | `FieldPathValue<TFieldValues, TName>`                                           | —           | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                          |
| `shouldUnregister`  | `boolean`                                                                       | `false`     | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `disabled`          | `boolean`                                                                       | `false`     | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                             |
| `label`             | `React.ReactNode`                                                               | —           | Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` grid: uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —           | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single slot).                                                                                                                                                                                                                                                                                                                           |
| `onChange`          | `(d: Date \| null) => void`                                                     | —           | Called with the picked time: the slot's time of day on the date `value` holds, or on today's when nothing was picked before. The arrow keys, Home and End pick the slot they move to, so each of those calls it too: the check follows focus, as in a native radio group. With `allowDeselect`, picking the checked slot again calls it with `null`, and the date goes with it: the next pick is on today's date unless `value` is given one again.                                                                             |
| `data`              | `readonly TimeSlot[]`                                                           | —           | The slots to show, in this order, each a 24-hour `'HH:mm'` or `'HH:mm:ss'` string or a `Date`, of which only the time of day is read. Left out, the grid shows `getTimeSlots({ min, max, step })`. An entry that isn't a time is left out, and so is a repeat of an earlier one. Without `enableSeconds` a slot's seconds are dropped, so `'09:00:30'` is `'09:00'`. A slot at a time the clocks skip on the value's date, when daylight saving time starts, shows disabled.                                                    |
| `min`               | `TimeSlot`                                                                      | —           | The earliest time that can be picked: a `Date`, as on `TimeInput`, or an `'HH:mm'` string. Only the time of day is read, where `TimeInput` compares the date as well, and its seconds are dropped without `enableSeconds`. Without `data` it's the first slot, midnight when unset. With `data`, the slots before it show disabled.                                                                                                                                                                                             |
| `max`               | `TimeSlot`                                                                      | —           | The latest time that can be picked, read as `min` is. Without `data` no slot comes after it, and the day's end is the limit when unset. With `data`, the slots after it show disabled.                                                                                                                                                                                                                                                                                                                                          |
| `step`              | `number`                                                                        | `30`        | Minutes between the slots built from `min` and `max`. Does nothing with `data`.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `unselectableTimes` | `(d: Date) => boolean`                                                          | —           | Predicate returning `true` for a time that can't be picked, such as one that's booked. It's given the slot's time on the date `value` holds, or on today's without one. The slot shows disabled, and the arrow keys skip it.                                                                                                                                                                                                                                                                                                    |
| `allowDeselect`     | `boolean`                                                                       | `false`     | Lets the checked slot be picked again to clear it, by a click or by Space, which calls `onChange` with `null`. A key that moves onto the checked slot doesn't clear it. Without it one slot stays checked once one is, as in a radio group.                                                                                                                                                                                                                                                                                     |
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
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —           | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `horizontal`        | `boolean`                                                                       | `false`     | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`           | `React.ReactNode`                                                               | —           | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                       |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —           | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName`    | `string`                                                                        | —           | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `aria-label`        | `string`                                                                        | —           | Names the group for a screen reader, in place of `label`. With no name from either, or from a labeled `Field` around it, the group is named `labels.chooseTime`.                                                                                                                                                                                                                                                                                                                                                                |
| `ref`               | `React.Ref<HTMLDivElement>`                                                     | —           | Ref forwarded to the grid's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onFocus`           | `React.FocusEventHandler<HTMLDivElement>`                                       | —           | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the slots.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `onBlur`            | `React.FocusEventHandler<HTMLDivElement>`                                       | —           | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the slots.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `...`               | All standard `<div>` attributes and Bulma helper props                          | —           | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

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
