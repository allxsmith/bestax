---
title: DateTimeRangeInput
sidebar_label: DateTimeRangeInput
description: The `DateTimeRangeInput` component is a form input for a range from one date and time to another, picked on a calendar with a set of time wheels for each end, or typed into two segmented inputs.
---

# DateTimeRangeInput

## Overview

<!-- bestax:generated overview -->

The `DateTimeRangeInput` component is a form input for a range from one date and time to another, picked on a calendar with a set of time wheels for each end, or typed into two segmented inputs.

<!-- /bestax:generated overview -->

It is [`DateRangeInput`](./daterangeinput.md)'s field and calendar in [`DateTimeInput`](./datetimeinput.md)'s panel, so a booking, a stay with check-in and check-out times or an outage window needs no second input and no hand-rolled check that the end isn't before the start. The calendar picks the two days, a time button for each end opens its wheels, and the range submits with a form as two date-times.

---

## Import

<!-- bestax:generated import -->

```tsx
import { DateTimeRangeInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic DateTimeRangeInput

Click either input to open the calendar, pick the first day and then the last, and set each end's time with the buttons under the calendar. Or type into the inputs.

```tsx live
function example() {
  return <DateTimeRangeInput label="Booking" />;
}
```

---

### Controlled

The value is a `[start, end]` pair of `Date`s, and either end can be `null`. The calendar reports a finished range of days in one call. Typing and the wheels report each end as it changes, so a range entered halfway arrives as `[start, null]`.

```tsx live
import type { DateTimeRangeValue } from '@allxsmith/bestax-bulma';

function ControlledRange() {
  const at = (day: number, hours: number) =>
    new Date(2026, 5, day, hours, 0, 0, 0);
  const [range, setRange] = React.useState<DateTimeRangeValue>([
    at(10, 15),
    at(13, 11),
  ]);
  const [start, end] = range;
  const moment = (d: Date | null) =>
    d ? d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  return (
    <Block>
      <DateTimeRangeInput label="Stay" value={range} onChange={setRange} />
      <Paragraph>
        {moment(start)} to {moment(end)}
      </Paragraph>
      <Button size="small" onClick={() => setRange([null, null])}>
        Clear
      </Button>
    </Block>
  );
}
```

An end of the range you set after the picker mounts, such as one loaded from a server, turns the calendar to its month. So does a form reset that puts a range back. Clearing one leaves the calendar where it is. With several months on show, a start that isn't among them comes in as the first, and an end that changed alone as the last. The month doesn't move under someone using the calendar: a popover turns once it closes, and an inline calendar once focus leaves it, unless they've started picking another range by then. Safari gives a clicked button no focus, so there an inline calendar can turn while someone pages it with a mouse.

---

### How the Days and the Times Fit Together

The calendar picks days and the wheels pick times, and neither undoes the other. A range of days picked in the calendar keeps the time each end had, so changing a stay's dates leaves its check-in and check-out times alone. A new range starts and ends at midnight until you set its times.

The end can equal the start, and it can't come before it. The two are compared as whole date-times, to the minute, or to the second with `enableSeconds`:

- When both ends are on one day, the end's wheels skip the times before the start.
- Typing an end before the start is refused.
- A start typed or turned past the end clears the end, as it does in `DateRangeInput`. A wheel or a typed value passes through values on its way, so the end comes back if the start returns to before it while you're still editing, which is until the popover or the start's wheels close, or focus leaves the start input.
- When the calendar picks one day for both ends and the end's time is the earlier one, the range ends at the start's time.

A first pick waits in the calendar for its second, and only there. Change the range another way meanwhile, on the wheels or by typing, and the calendar starts over from the range, as it does in `DateRangeInput`.

The popover stays open after the calendar's second pick, since the times are still to set. The ✓ button closes it, and Reset puts back the range it opened with. Pass `closeOnSelect` to close it on that pick instead.

---

### 12-hour Format and Seconds

`hourFormat="12"` adds an AM/PM wheel, and `enableSeconds` a seconds wheel. The inputs' format follows both unless you set `format`.

```tsx live
<Block>
  <DateTimeRangeInput label="12-hour" hourFormat="12" />
  <DateTimeRangeInput label="With seconds" enableSeconds />
</Block>
```

---

### Several Months

`monthsToShow` puts months side by side, as it does on [`DateRangeInput`](./daterangeinput.md#several-months), so a range that crosses a month shows both its ends.

```tsx live
<DateTimeRangeInput label="Stay" monthsToShow={2} position="auto" />
```

`weekNumbers` adds a column of week numbers before the days of each month, numbered as [`DateRangeInput`'s](./daterangeinput.md#week-numbers) are.

---

### Min and Max

`min` and `max` bound both ends as whole date-times. The calendar disables the days outside them, and a day picked on the bound's own day, whose kept time would fall outside, lands on the bound.

```tsx live
function Bounded() {
  const min = new Date();
  min.setHours(9, 0, 0, 0);
  const max = new Date(min);
  max.setDate(max.getDate() + 14);
  max.setHours(18, 0, 0, 0);
  return (
    <DateTimeRangeInput
      label="Within two weeks"
      min={min}
      max={max}
      message="From 09:00 today to 18:00 in two weeks."
    />
  );
}
```

---

### Disabled Dates and Unselectable Times

`shouldDisableDate` and `unselectableDates` rule out days neither end can be, and a range can't run over one unless you pass `allowDisabledInRange`, as in [`DateRangeInput`](./daterangeinput.md#disabled-dates). `unselectableTimes` rules out times neither end can be, on the wheels and as you type. A day picked in the calendar keeps its end's time without asking `unselectableTimes`, which the wheels and typing answer to.

```tsx live
<DateTimeRangeInput
  label="Office hours, weekdays"
  shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
  allowDisabledInRange
  unselectableTimes={d => d.getHours() < 8 || d.getHours() >= 18}
  incrementMinutes={30}
/>
```

---

### Inline

Render the calendar and its two time buttons on the page instead of in a popover. There are no inputs, and the form value still submits. Reset and ✓ belong to the popover, so an inline picker has neither.

```tsx live
<DateTimeRangeInput label="Stay" inline name="stay" />
```

---

### Typing the Range

Each input has the segmented entry `DateTimeInput` has. With `openOnFocus={false}` the inputs are for typing, `Tab` moves from the start input to the end input, and the launcher or `Alt+↓` opens the popover; `Alt+↑` closes it. An empty end starts from the start, so you only type what differs.

```tsx live
<DateTimeRangeInput
  label="Type the range"
  openOnFocus={false}
  placeholder="YYYY-MM-DD HH:MM"
/>
```

---

### Format and Locale

`format`, `parse`, `locale` and `firstDayOfWeek` work as they do on `DateTimeInput`, for both inputs, and a [`LocaleProvider`](../../helpers/localeprovider.md) around it sets the locale the same way. The `labels` keys `rangeStart` and `rangeEnd` name the inputs, `timeRangeStart` and `timeRangeEnd` the two time buttons and the wheels each opens, `rangeSeparator` is the text between the inputs, and `chooseDateTimeRange` names the launcher and the popover.

```tsx live
<DateTimeRangeInput
  label="Aufenthalt"
  locale="de-DE"
  format="DD.MM.YYYY HH:mm"
  labels={{
    rangeStart: 'Anreise',
    rangeEnd: 'Abreise',
    timeRangeStart: 'Anreise um',
    timeRangeEnd: 'Abreise um',
    rangeSeparator: 'bis',
    chooseDateTimeRange: 'Zeitraum wählen',
    reset: 'Zurücksetzen',
    done: 'Fertig',
  }}
/>
```

---

### Mobile Native

With `mobileNative` (`'auto'` by default) a touch device with a small screen gets two native `<input type="datetime-local">`s. The end input's `min` follows the start, and a change is held to the same rules as typing. The inputs show no more than the picker does, so under a `min` with seconds, such as `new Date()`, picking the minute it's in gives `min` itself. Pass `true` to force them, or `false` to keep the calendar. What a phone's own picker does with `min`, `max`, the steps and seconds is covered on [`DateTimeInput`'s page](./datetimeinput.md#mobile-native).

```tsx live
<DateTimeRangeInput label="Stay" mobileNative />
```

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value, one end of the range included. It empties both ends, calls `onChange` with `[null, null]`, closes the popover and puts focus on the start input, without opening the popover again under `openOnFocus`.

```tsx live
<DateTimeRangeInput
  label="Booking"
  clearable
  defaultValue={[new Date(2026, 5, 12, 15, 0), new Date(2026, 5, 15, 11, 0)]}
/>
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. A phone's native input gets none either, since its own picker has a control that clears it: Reset on iOS, Clear in Chrome on Android. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. With both `editable={false}` and `popover={false}` nothing can fill it again, so there it doesn't. Once it's empty its calendar goes back to today's month, as an empty picker opens. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Sizes and Colors

`size` and `color` style the field, and `color` also fills the calendar's range and the wheels' selection band.

```tsx live
<Block>
  <DateTimeRangeInput label="Small" size="small" controlSize="small" />
  <DateTimeRangeInput label="Success" color="success" />
  <DateTimeRangeInput label="Large" size="large" controlSize="large" />
</Block>
```

---

### Context-Aware Rendering

Like the other form inputs, `DateTimeRangeInput` renders its own `Field` and `Control` unless it is already inside one.

```tsx live
<Field label="Stay">
  <Control iconLeftName="calendar-alt">
    <DateTimeRangeInput />
  </Control>
</Field>
```

Inside a `Control`, `DateTimeRangeInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its default left icon is left out there too, without a warning, since you did not set it. An `inline` picker renders no `Control` anywhere, so these props do nothing on it inside a `Control` or out, and it warns about them too.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the two dates and times, validates them with a schema, and shows the field's error as the control's `color` and `message`.

The form holds `[start, end]`. Submit this one empty, then pick or type both ends.

```tsx live
import { z } from 'zod';

function CarHireForm() {
  const schema = z.object({
    hire: z.tuple(
      [z.date('Pick when you collect it'), z.date('Pick when you return it')],
      'Pick when you need the car'
    ),
  });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Car hire"
      onSubmit={values =>
        setSaved(values.hire.map(end => end.toLocaleString()).join(' to '))
      }
    >
      <DateTimeRangeInput
        bind={form.field('hire')}
        label="Hire"
        openOnFocus={false}
      />
      <FormSubmit>Reserve</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Reserved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

`openOnFocus={false}` is there for the error. A failed submit focuses the first invalid field, and
by default focus opens the popover, which covers the message under the input. With it off, the
launcher opens the popover, and the message stays in view.

An empty range is `[null, null]`, and a field the form holds as `undefined` or `null` shows as one.
The error of either end shows on the control as a whole.

---

## Keyboard Navigation

### On the inputs

Each input takes the keys of [`DateTimeInput`'s segmented entry](./datetimeinput.md#on-the-input-segmented-entry), so `Alt+↓` opens the popover and `Alt+↑` closes it. Each takes a pasted date and time the way `DateTimeInput` does. Moving between the inputs leaves the popover as it is; arriving in the field opens it under `openOnFocus`, and so does a click on either input.

### On the calendar

The calendar takes the keys of [`DateRangeInput`'s calendar](./daterangeinput.md#on-the-calendar): `Enter` or `Space` sets the start and then the end, and `Escape` takes back a start picked in the calendar before it closes the popover. `Tab` moves on to the Start time and End time buttons, then Reset and ✓.

### On the wheels

A time button opens its end's wheels over the calendar and puts focus on the hours wheel. Each wheel takes the keys of [`TimeInput`'s wheels](./timeinput.md#on-a-wheel-column-when-the-popover-is-open).

| Key       | Action                                                         |
| --------- | -------------------------------------------------------------- |
| `↑` / `↓` | Turn the focused wheel by one step, skipping what it can't be  |
| `←` / `→` | Move between the wheels                                        |
| `Enter`   | Close the popover, keeping the range. Inline, close the wheels |
| `Escape`  | Close the wheels, and put focus back on their time button      |
| `Alt+↑`   | Close the popover                                              |

---

## Form Submission

Give it a `name` and two hidden inputs submit the range as `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DDTHH:mm:ss` with `enableSeconds`, named `name[start]` and `name[end]`. They are there in every mode: popover, inline and native. A `disabled` picker disables them too, so it submits nothing, as a disabled input does. Rails, PHP and `qs` read those names as a nested object, and `FormData` has them as two entries. `startName` and `endName` name either one yourself. The visible inputs carry no name, so the displayed text never submits. The values are local times with no zone, as `datetime-local` gives them.

| Prop        | Description                                                                |
| ----------- | -------------------------------------------------------------------------- |
| `name`      | Names the hidden inputs `name[start]` and `name[end]`.                     |
| `startName` | Name of the hidden input carrying the start, in place of `name[start]`.    |
| `endName`   | Name of the hidden input carrying the end, in place of `name[end]`.        |
| `form`      | Id of the form the hidden inputs belong to.                                |
| `required`  | Marks both visible inputs required. An inline picker has no input to mark. |

```tsx live
function RangeFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(data.entries()), null, 2));
      }}
    >
      <DateTimeRangeInput label="Booking" name="booking" required />
      <Button type="submit" color="primary">
        Submit
      </Button>
      {submitted && <Pre mt="3">{submitted}</Pre>}
    </form>
  );
}
```

---

## Accessibility

- The root is a `role="group"` named by `label` through `aria-labelledby`, since the label names two inputs rather than one. Inside a labeled `Field`, that `Field`'s label names the group the same way, whether the `Field` holds `DateTimeRangeInput` or a `DateTimeRangeInputBase` you composed in a `Control` yourself, `inline` or not. An `aria-label` or `aria-labelledby` you give the group wins over either label.
- Each input is a `role="combobox"` with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`, and its own name: "Start date" or "End date", from the `labels` keys `rangeStart` and `rangeEnd`. The separator between them is hidden from assistive technology.
- `aria-invalid` and `aria-errormessage` go on both inputs, marking the range as a whole, while the other attributes you pass go on the group, so a screen reader hears an input is invalid when it takes focus. An `inline` picker has no input, and they stay on its group.
- **Errors:** with a `message`, `color="danger"` marks both inputs `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.
- The popover is a `role="dialog"` named "Choose date and time range" (`labels.chooseDateTimeRange`). Opening it puts focus on the calendar's focused day, and closing it returns focus to the input you were last in.
- The calendar is the `role="grid"` `DateRangeInput` has, and names the range's ends and the days between them the same way.
- With `weekNumbers`, each week's row starts with a `role="rowheader"` named by the `week` label and its number, and the column has a `role="columnheader"` named by that label. The numbers aren't buttons and take no focus.
- Each time button is named by its label and the time beside it, "Start time 15:00", and says with `aria-expanded` whether its wheels are open. While they are, `aria-controls` points at them, the calendar under them is inert, and they sit in a `role="group"` named "Start time" or "End time", so the wheel named "hours" reads as that end's.
- Each wheel is the `role="spinbutton"` `TimeInput` has. A wheel turned to a time its end can't take goes back to the value, so its `aria-valuetext` says the time the range holds. On the start's day, the end's wheels dim the times before the start, as they dim what `unselectableTimes` blocks.
- An empty end's wheels rest on the start's time and an empty start's on midnight, and that end stays empty until a wheel turns. The time button beside the wheels shows a dash until then.
- `Escape` on the wheels closes them and returns focus to the button that opened them. The next `Escape` closes the popover.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors (Windows' contrast themes), the calendar and the wheels draw their picked values in the system's highlight colors, as `DateTimeInput`'s do, and while an input that can't be typed in, with `readOnly` or `editable={false}`, is focused, the field around the two inputs draws an outline in Bulma's focus style and width, painted in a system color.
- On a small viewport the two inputs stack, the start over the end, so neither date and time is cut off, and the separator between them is left out. The reading and tab order stay start, then end.
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the end input and the launcher. Pressing it puts focus on the start input, so focus isn't lost as the button goes away.
- On a right-to-left page the launcher sits at the end of the line and the calendar icon at the start. The wheels keep `dir="ltr"`, so hours stay to the left of minutes.
- Honors `prefers-reduced-motion`, as `DateTimeInput` does.
- The `message` describes the group through `aria-describedby`, after any ids you pass there, as the label names it.

---

## Related Components

- [DateRangeInput](./daterangeinput.md) - A start and end date.
- [TimeRangeInput](./timerangeinput.md) - A start and end time of day.
- [DateTimeInput](./datetimeinput.md) - A single date and time.
- [Field](../field.md) - Label, help text and layout for any input.

---

## Additional Resources

- [Storybook: DateTimeRangeInput Stories](https://bestax.io/storybook/?path=/story/form-datetimerangeinput)

---

## Props

<!-- bestax:generated props -->

| Prop                   | Type                                                                             | Default              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label`                | `React.ReactNode`                                                                | —                    | Field label naming the whole range. Associated through `aria-labelledby` on the `role="group"` root, since it names two inputs rather than one; uses your `labelProps.id` when provided, otherwise a generated one. Each input keeps its own name, "Start date" or "End date" (`labels.rangeStart` / `labels.rangeEnd`). Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own.                                                                                                                                                                                                                       |
| `labelSize`            | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                    | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labelProps`           | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                    | Props for the label element. An `htmlFor` here is dropped, since the label names the group rather than one input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `horizontal`           | `boolean`                                                                        | `false`              | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `iconLeft`             | `IconProps` \| `React.ReactNode`                                                 | —                    | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the field in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `iconRight`            | `IconProps` \| `React.ReactNode`                                                 | —                    | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the field in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `iconRightName`        | `string`                                                                         | —                    | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeftSize`         | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `iconRightSize`        | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `hasIconsLeft`         | `boolean`                                                                        | `false`              | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasIconsRight`        | `boolean`                                                                        | `false`              | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isLoading`            | `boolean`                                                                        | `false`              | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `triggerIcon`          | `boolean`                                                                        | `true`               | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a spinner shows at the same right edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isExpanded`           | `boolean`                                                                        | `false`              | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `controlSize`          | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`              | `React.ReactNode`                                                                | —                    | Help or validation text under the field. It describes the group through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so both inputs are also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `messageColor`         | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                    | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fieldClassName`       | `string`                                                                         | —                    | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `controlClassName`     | `string`                                                                         | —                    | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `bind`                 | `FieldBinding<DateTimeRangeValue \| null \| undefined>`                          | —                    | Ties the range to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `[start, end]` pair, each a `Date` or `null`, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `value`                | `DateTimeRangeValue`                                                             | —                    | Controlled range, start first, each end a date and time. Either end may be `null`, and `[null, null]` is empty. A typed change you turn down, by leaving `value` as it was, stays on show while the user is in that input, and the input shows its end of `value` again once they leave it. Moving to the other input counts as leaving it, though that isn't a blur of the range. When focus leaves the range from an input, the text is put right after `onBlur` has run, so the input still holds the typed text in a blur handler. Go by the `value` you hold there. The calendar turns to an end of the range you set later, or once the user has left the calendar if they're in it then.                                                                                                                                                                                                                                                                                      |
| `defaultValue`         | `DateTimeRangeValue`                                                             | —                    | Initial range for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onChange`             | `(range: DateTimeRangeValue) => void`                                            | —                    | Fired when the range changes, with the start first. Typing and the time wheels commit one end at a time, so a range half entered arrives as `[start, null]`. The calendar commits only a finished range of days: its first pick marks the start inside the calendar and its second commits both ends in one call, each day with the time its end had, or midnight. The end never comes before the start, so a start moved past the end clears the end, and where both ends fall on one day with the end's time first, the calendar's pick ends the range at the start's time. A wheel or a typed value passes through values on its way, so a cleared end comes back when the start returns to before it, until the popover closes, the start's wheels close or focus leaves the start input.                                                                                                                                                                                        |
| `min`                  | `Date`                                                                           | —                    | Earliest selectable date and time, for either end. A `min` before year 1 is raised to 1 January of year 1. A day picked in the calendar whose time would fall before it starts at it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `max`                  | `Date`                                                                           | —                    | Latest selectable date and time, for either end. A day picked in the calendar whose time would fall after it ends at it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `format`               | `Intl.DateTimeFormatOptions` \| `string`                                         | `'YYYY-MM-DD HH:mm'` | Token format string or `Intl.DateTimeFormat` options, used by both inputs. An explicit format decides the hour cycle of the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `inline`               | `boolean`                                                                        | `false`              | Render the calendar and its time buttons inline, with no inputs and no popover. The hidden form inputs still carry the range. An inline picker has no Reset or Done, which belong to the popover. On a server-rendered page it marks today once the page hydrates, by the browser's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the browser's can read different months, so give it a date both render the same.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `mobileNative`         | `boolean` \| `'auto'`                                                            | `'auto'`             | Use two native `<input type="datetime-local">`s on coarse-pointer, small-viewport devices (`'auto'`), always (`true`) or never (`false`). The end input's `min` follows the start, and a change goes through the same rules as typing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `disabled`             | `boolean`                                                                        | `false`              | Disable both inputs and the launcher, or an `inline` calendar's days and header buttons, and the time buttons with them. The hidden inputs are disabled too, so a disabled picker submits nothing, in every mode. `DateRangeInput`'s hidden inputs still submit while it is disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `closeOnSelect`        | `boolean`                                                                        | `false`              | Close the popover once the calendar has picked the range's days. Off by default, as in `DateTimeInput`, since the times are still to set: Done closes it. The first pick, which only marks the start, never closes it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hourFormat`           | `'12'` \| `'24'`                                                                 | `'24'`               | Hour format. `'12'` adds an AM/PM column to the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `enableSeconds`        | `boolean`                                                                        | `false`              | Show a seconds column, and order the two ends to the second. Without it they are ordered to the minute, so an end in the same minute as the start is never before it. iOS Safari's native picker has no seconds wheel; pass `mobileNative={false}` if you need one there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `incrementHours`       | `number`                                                                         | `1`                  | Hour step for the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `incrementMinutes`     | `number`                                                                         | `1`                  | Minute step for the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `incrementSeconds`     | `number`                                                                         | `1`                  | Second step for the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `unselectableTimes`    | `(d: Date) => boolean`                                                           | —                    | Predicate returning `true` for times neither end can be. It's given the whole date and time an end would have, by typing and by the wheels. The wheels skip them and typing rejects them. A day picked in the calendar keeps the time its end had without asking.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `audioTick`            | `boolean`                                                                        | `false`              | Play a low thunk on each wheel tick, where the Web Audio API is available. See `TimeInput`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `haptics`              | `boolean`                                                                        | `false`              | Tactile feedback on each wheel tick where the browser can vibrate, and the audio tick where it can't. See `TimeInput`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `labels`               | `PickerLabels`                                                                   | —                    | Optional translatable string overrides. `rangeStart` and `rangeEnd` name the two inputs and the range's ends in the calendar, `timeRangeStart` and `timeRangeEnd` the two time buttons under it and the wheels each opens, `rangeSeparator` sits between the inputs, and `chooseDateTimeRange` names the launcher and the popover.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `name`                 | `string`                                                                         | —                    | Form field name. Two hidden inputs submit the range as `YYYY-MM-DDTHH:mm` (`YYYY-MM-DDTHH:mm:ss` with `enableSeconds`), named `name[start]` and `name[end]`, in every mode. The visible inputs carry no name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onOpen`               | `() => void`                                                                     | —                    | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onClose`              | `() => void`                                                                     | —                    | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `readOnly`             | `boolean`                                                                        | `false`              | Make both inputs read-only and keep the popover closed. An `inline` calendar still moves through the dates by key and by its header, but a click, Enter or Space picks nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `placeholder`          | `string`                                                                         | —                    | Placeholder text, shown in both inputs while they are empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `parse`                | `(s: string) => Date \| null`                                                    | —                    | Custom parser (use when `format` is `Intl.DateTimeFormatOptions`). Enter and leaving an input call it only if the user changed its text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `locale`               | `string`                                                                         | —                    | BCP-47 locale tag for day/month names, the digits the calendar numbers its days and years in, and Intl formatting. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the calendar numbers its days and years in plain digits. On a server render that locale is the server's, so an `inline` calendar rendered there names its days in the server's language and the browser's own render names them in the browser's: give it a locale, here or through a `LocaleProvider`, where the two can differ. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                                                                               |
| `editable`             | `boolean`                                                                        | `true`               | Allow segmented keyboard typing in both inputs. `false` makes the field picker-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `popover`              | `boolean`                                                                        | `true`               | Whether the calendar popover exists. `false` makes the field input-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `openOnFocus`          | `boolean`                                                                        | `true`               | Open the popover when focus arrives in the field. Moving focus between the two inputs, or back from the launcher, leaves it closed, and so does the focus a closing popover hands back. A click on either input opens it. With it off, the launcher or Alt+ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `position`             | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`      | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `appendToBody`         | `boolean`                                                                        | `false`              | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `color`                | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                    | Bulma color modifier for the field, also carried by the calendar, where it colors the range's ends and the band between them. Forced colors (Windows' contrast themes) replaces both, so there every day of a picked range is drawn in the system's highlight colors instead, whatever the color, which needs bestax's CSS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `size`                 | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isRounded`            | `boolean`                                                                        | `false`              | Render the field with rounded corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `shouldDisableDate`    | `(d: Date) => boolean`                                                           | —                    | Predicate to disable specific dates (e.g. weekends). A disabled day can be neither end, typing rejects it, and a range can't include one unless `allowDisabledInRange` is set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `unselectableDates`    | `Date[]`                                                                         | —                    | Convenience array of disabled dates; merged with `shouldDisableDate`. Matched by calendar day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `allowDisabledInRange` | `boolean`                                                                        | `false`              | Let a range include days that `shouldDisableDate` or `unselectableDates` disable, such as a stay over a night with no check-ins. Its ends still can't be such days. Off, a pick in the calendar past a disabled day starts a new range there, typing refuses an end past one, and a start typed with one before the end clears the end. Finding one walks the days between, so off, a span too long to walk is refused as well. At a coarser `granularity` it's the periods with every day disabled that count.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `firstDayOfWeek`       | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                    | `0`                  | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it is the first day of the week in the picker's locale, its own `locale` or else the provider's, such as Monday for `"de"`. Elsewhere, with no locale from either, or with seven `dayNames` of your own, it is Sunday: set it with `dayNames` to start the week on another day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `dayNames`             | `string[]`                                                                       | —                    | Override the 7 day-name labels (in calendar order, post-rotation). They are shown exactly as given, from the first column, so they have to start on the day the week does. With them, an unset `firstDayOfWeek` stays Sunday even inside a `LocaleProvider`, so names written Sunday first keep matching their columns; to start on the locale's day, set `firstDayOfWeek` too and list the names from that day. They also name the columns for assistive technology. Without them each column is named by its full weekday in the picker's locale, which a server-rendered calendar adds once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                    |
| `monthNames`           | `string[]`                                                                       | —                    | Override the 12 month-name labels. With them the day grid's heading reads the name, a space and the year, whatever order the locale writes a month and its year in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `nearbyMonthDays`      | `boolean`                                                                        | `true`               | Show dimmed dates from adjacent months in the grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `weekNumbers`          | `boolean`                                                                        | `false`              | Add a column of week numbers before the days. A week that starts on Monday is numbered as ISO 8601 numbers it, where week 1 is the one holding 4 January, so the first days of January can fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `monthsToShow`         | `number`                                                                         | `1`                  | How many months the calendar shows side by side, in the popover and `inline`, so a range that crosses a month's end shows both its ends. They wrap to a column where the width runs out, one previous and next pair moves them all by this many, and the arrow keys cross from one month into the next. They start with the range's start as the first month, or an end with no start as the last, and a start typed into the field that isn't on show brings in months with it as the first, an end with it as the last. The month, quarter and year grids show one panel whatever it is. `min` and `max` win: the months stay inside them where they leave room for all of them. The popover takes the months' width rather than the field's, up to the window's width less 2rem, so from a field far from the window's left edge it can reach past the right one: set `position="auto"`, which lines the popover up with the field's right edge when it doesn't fit to the right. |
| `iconLeftName`         | `string`                                                                         | `'calendar-alt'`     | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `clearable`            | `boolean`                                                                        | `false`              | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `[null, null]`, closes the popover and puts focus on the start input. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`, and a native mobile input gets none. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `triggerIconName`      | `string`                                                                         | `'chevron-down'`     | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `startName`            | `string`                                                                         | —                    | Name of the hidden input carrying the start, in place of `name[start]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `endName`              | `string`                                                                         | —                    | Name of the hidden input carrying the end, in place of `name[end]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `form`                 | `string`                                                                         | —                    | Form id the hidden inputs belong to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `required`             | `boolean`                                                                        | `false`              | Mark both visible inputs required, so a form won't submit with either end empty. An `inline` calendar has no visible input, so it is not checked there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `id`                   | `React.HTMLAttributes<HTMLElement>['id']`                                        | —                    | Id of the start input. The end input takes `${id}-end`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `className`            | `string`                                                                         | —                    | Additional CSS classes for the root, the `role="group"` that holds the two inputs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `ref`                  | `React.Ref<HTMLInputElement>`                                                    | —                    | Forwarded to the start `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onFocus`              | `React.FocusEventHandler<HTMLDivElement>`                                        | —                    | Called once, as focus comes into the control from outside it, and not as it moves between its parts: both inputs, the button and the popover, or the inline picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onBlur`               | `React.FocusEventHandler<HTMLDivElement>`                                        | —                    | Called once, as focus leaves the control as a whole, and not as it moves between its parts: both inputs, the button and the popover, or the inline picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`                  | All standard `<div>` attributes and Bulma helper props                           | —                    | Helper props go on the root `.datetimerangeinput` `<div>`, with `className` and the other attributes, except that the background helpers go on the `.input` `<div>` that draws the field around the two `<input>`s, since Bulma's `.input` sets its own background. The text helpers go on the root and on both `<input>`s too, which take no alignment or case from around them. Inline they all go on the root. See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

- `DateTimeRangeValue`: `[Date | null, Date | null]` — A range from one date and time to another, start first. Either end may be `null` while the range is half filled, and `[null, null]` is empty.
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

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`DateTimeRangeInput` registers these variables on its own `.datetimerangeinput` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

| CSS Variable                                       | Sass Variable                             | Default                                                                                                                  |
| -------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-calendar-months-gap` ‡                    | `$calendar-months-gap`                    | `var(--bulma-block-spacing)`                                                                                             |
| `--bulma-dateinput-min-width` ‡                    | `$dateinput-min-width`                    | `16rem`                                                                                                                  |
| `--bulma-dateinput-cell-size` ‡                    | `$dateinput-cell-size`                    | `2.25rem`                                                                                                                |
| `--bulma-dateinput-cell-radius` ‡                  | `$dateinput-cell-radius`                  | `var(--bulma-radius-small)`                                                                                              |
| `--bulma-dateinput-cell-color` ‡                   | `$dateinput-cell-color`                   | `var(--bulma-text)`                                                                                                      |
| `--bulma-dateinput-cell-hover-bg` ‡                | `$dateinput-cell-hover-bg`                | `hsla(0, 0%, 50%, 0.13)`                                                                                                 |
| `--bulma-dateinput-cell-selected-bg` ‡             | `$dateinput-cell-selected-bg`             | `var(--bulma-primary)`                                                                                                   |
| `--bulma-dateinput-cell-selected-color` ‡          | `$dateinput-cell-selected-color`          | `var(--bulma-primary-invert)`                                                                                            |
| `--bulma-dateinput-cell-today-color` ‡             | `$dateinput-cell-today-color`             | `var(--bulma-primary-on-scheme)`                                                                                         |
| `--bulma-dateinput-focus-ring-color` ‡             | `$dateinput-focus-ring-color`             | `var(--bulma-primary-on-scheme)`                                                                                         |
| `--bulma-dateinput-cell-disabled-color` ‡          | `$dateinput-cell-disabled-color`          | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-dateinput-cell-other-month-color` ‡       | `$dateinput-cell-other-month-color`       | `color-mix(in srgb, var(--bulma-text-weak), var(--bulma-text))`                                                          |
| `--bulma-dateinput-header-padding` ‡               | `$dateinput-header-padding`               | `0.5rem 0`                                                                                                               |
| `--bulma-dateinput-day-name-color` ‡               | `$dateinput-day-name-color`               | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-dateinput-day-name-size` ‡                | `$dateinput-day-name-size`                | `var(--bulma-size-7)`                                                                                                    |
| `--bulma-dateinput-nav-button-size` ‡              | `$dateinput-nav-button-size`              | `1.75rem`                                                                                                                |
| `--bulma-dateinput-cell-range-bg` ‡                | `$dateinput-cell-range-bg`                | `color-mix(in srgb, var(--bulma-dateinput-cell-selected-bg) 18%, transparent)`                                           |
| `--bulma-dateinput-cell-range-preview-bg` ‡        | `$dateinput-cell-range-preview-bg`        | `color-mix(in srgb, var(--bulma-dateinput-cell-selected-bg) 9%, transparent)`                                            |
| `--bulma-dateinput-cell-content-color` ‡           | `$dateinput-cell-content-color`           | `color-mix(in srgb, var(--bulma-text-weak), var(--bulma-text))`                                                          |
| `--bulma-dateinput-cell-content-size` ‡            | `$dateinput-cell-content-size`            | `var(--bulma-size-7)`                                                                                                    |
| `--bulma-dateinput-cell-content-loading-opacity` ‡ | `$dateinput-cell-content-loading-opacity` | `0.4`                                                                                                                    |
| `--bulma-dateinput-presets-gap` ‡                  | `$dateinput-presets-gap`                  | `0.75rem`                                                                                                                |
| `--bulma-dateinput-preset-color` ‡                 | `$dateinput-preset-color`                 | `var(--bulma-text)`                                                                                                      |
| `--bulma-dateinput-preset-hover-bg` ‡              | `$dateinput-preset-hover-bg`              | `$dateinput-cell-hover-bg`                                                                                               |
| `--bulma-dateinput-preset-padding` ‡               | `$dateinput-preset-padding`               | `0.375em 0.75em`                                                                                                         |
| `--bulma-dateinput-preset-radius` ‡                | `$dateinput-preset-radius`                | `var(--bulma-radius-small)`                                                                                              |
| `--bulma-dateinput-preset-disabled-color` ‡        | `$dateinput-preset-disabled-color`        | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-dateinput-preset-focus-ring-color` ‡      | `$dateinput-preset-focus-ring-color`      | `var(--bulma-primary-on-scheme)`                                                                                         |
| `--bulma-daterangeinput-gap` ‡                     | `$daterangeinput-gap`                     | `0.5em`                                                                                                                  |
| `--bulma-daterangeinput-separator-color` ‡         | `$daterangeinput-separator-color`         | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-datetimeinput-gap` ‡                      | `$datetimeinput-gap`                      | `0.75rem`                                                                                                                |
| `--bulma-datetimeinput-time-card-background` ‡     | `$datetimeinput-time-card-background`     | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-datetimeinput-time-card-border-color` ‡   | `$datetimeinput-time-card-border-color`   | `var(--bulma-border)`                                                                                                    |
| `--bulma-datetimeinput-time-card-radius` ‡         | `$datetimeinput-time-card-radius`         | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-datetimeinput-time-card-shadow` ‡         | `$datetimeinput-time-card-shadow`         | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-datetimeinput-time-card-padding` ‡        | `$datetimeinput-time-card-padding`        | `0.5rem 0.75rem`                                                                                                         |
| `--bulma-datetimeinput-time-overlay-background` ‡  | `$datetimeinput-time-overlay-background`  | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), 0.55)`                                   |
| `--bulma-datetimeinput-time-overlay-blur` ‡        | `$datetimeinput-time-overlay-blur`        | `3px`                                                                                                                    |
| `--bulma-datetimerangeinput-stacked-gap`           | `$datetimerangeinput-stacked-gap`         | `0.25em`                                                                                                                 |
| `--bulma-picker-popover-z-index` ‡                 | `$picker-popover-z-index`                 | `30`                                                                                                                     |
| `--bulma-picker-popover-background` ‡              | `$picker-popover-background`              | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-picker-popover-radius` ‡                  | `$picker-popover-radius`                  | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-picker-popover-shadow` ‡                  | `$picker-popover-shadow`                  | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-picker-popover-border-color` ‡            | `$picker-popover-border-color`            | `var(--bulma-border)`                                                                                                    |
| `--bulma-picker-popover-padding` ‡                 | `$picker-popover-padding`                 | `0.75rem`                                                                                                                |
| `--bulma-picker-popover-offset` ‡                  | `$picker-popover-offset`                  | `4px`                                                                                                                    |
| `--bulma-picker-popover-animation-duration` ‡      | `$picker-popover-animation-duration`      | `0.15s`                                                                                                                  |
| `--bulma-picker-popover-months-max-width` ‡        | `$picker-popover-months-max-width`        | `calc(100vw - 2rem)`                                                                                                     |
| `--bulma-timeinput-wheel-width` ‡                  | `$timeinput-wheel-width`                  | `3rem`                                                                                                                   |
| `--bulma-timeinput-wheel-item-height` ‡            | `$timeinput-wheel-item-height`            | `2rem`                                                                                                                   |
| `--bulma-timeinput-wheel-gap` ‡                    | `$timeinput-wheel-gap`                    | `0.4rem`                                                                                                                 |
| `--bulma-timeinput-wheel-bg` ‡                     | `$timeinput-wheel-bg`                     | `transparent`                                                                                                            |
| `--bulma-timeinput-wheel-color` ‡                  | `$timeinput-wheel-color`                  | `var(--bulma-text)`                                                                                                      |
| `--bulma-timeinput-wheel-dim-color` ‡              | `$timeinput-wheel-dim-color`              | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-timeinput-wheel-hover-bg` ‡               | `$timeinput-wheel-hover-bg`               | `hsla(0, 0%, 50%, 0.13)`                                                                                                 |
| `--bulma-timeinput-wheel-selected-bg` ‡            | `$timeinput-wheel-selected-bg`            | `var(--bulma-primary)`                                                                                                   |
| `--bulma-timeinput-wheel-selected-color` ‡         | `$timeinput-wheel-selected-color`         | `var(--bulma-primary-invert)`                                                                                            |
| `--bulma-timeinput-wheel-radius` ‡                 | `$timeinput-wheel-radius`                 | `var(--bulma-radius)`                                                                                                    |
| `--bulma-timeinput-wheel-mask` ‡                   | `$timeinput-wheel-mask`                   | `linear-gradient(180deg, transparent 0, black 18%, black 82%, transparent 100%)`                                         |
| `--bulma-timeinput-separator-color` ‡              | `$timeinput-separator-color`              | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-timeinput-separator-size` ‡               | `$timeinput-separator-size`               | `var(--bulma-size-5)`                                                                                                    |
| `--bulma-timeinput-footer-padding` ‡               | `$timeinput-footer-padding`               | `0.5rem 0 0`                                                                                                             |
| `--bulma-input-h` ‡                                | `$input-h`                                | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s` ‡                                | `$input-s`                                | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l` ‡                                | `$input-l`                                | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style` ‡                     | `$input-border-style`                     | `solid`                                                                                                                  |
| `--bulma-input-border-width` ‡                     | `$input-border-width`                     | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l` ‡                         | `$input-border-l`                         | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-border-l-delta` ‡                   | `$input-border-l-delta`                   | `0%`                                                                                                                     |
| `--bulma-input-border-color` ‡                     | `$input-border-color`                     | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta` ‡             | `$input-hover-border-l-delta`             | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta` ‡            | `$input-active-border-l-delta`            | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h` ‡                          | `$input-focus-h`                          | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s` ‡                          | `$input-focus-s`                          | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l` ‡                          | `$input-focus-l`                          | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size` ‡                | `$input-focus-shadow-size`                | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha` ‡               | `$input-focus-shadow-alpha`               | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l` ‡                          | `$input-color-l`                          | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l` ‡                     | `$input-background-l`                     | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta` ‡               | `$input-background-l-delta`               | `0%`                                                                                                                     |
| `--bulma-input-height` ‡                           | `$input-height`                           | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow` ‡                           | `$input-shadow`                           | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color` ‡                | `$input-placeholder-color`                | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color` ‡                   | `$input-disabled-color`                   | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color` ‡        | `$input-disabled-background-color`        | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color` ‡            | `$input-disabled-border-color`            | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color` ‡       | `$input-disabled-placeholder-color`       | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow` ‡                            | `$input-arrow`                            | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color` ‡                       | `$input-icon-color`                       | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color` ‡                 | `$input-icon-hover-color`                 | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color` ‡                 | `$input-icon-focus-color`                 | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius` ‡                           | `$input-radius`                           | `var(--bulma-radius)`                                                                                                    |

‡ declared on a constituent element: values set via `className`, the `style` prop, or an ancestor are only inherited and lose — target the declaring element in your CSS.

<!-- /bestax:generated cssvars -->
