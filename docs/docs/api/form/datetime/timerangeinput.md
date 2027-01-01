---
title: TimeRangeInput
sidebar_label: TimeRangeInput
description: The `TimeRangeInput` component is a form input for a start and end time, turned on two sets of wheels in one popover or typed into two segmented inputs.
---

# TimeRangeInput

## Overview

<!-- bestax:generated overview -->

The `TimeRangeInput` component is a form input for a start and end time, turned on two sets of wheels in one popover or typed into two segmented inputs.

<!-- /bestax:generated overview -->

It is built on the same wheels, popover and segmented typing as [`TimeInput`](./timeinput.md), in the two-input field of [`DateRangeInput`](./daterangeinput.md), so opening hours, a shift or a meeting slot needs no second input and no hand-rolled check that the end isn't before the start. Each end has its own set of wheels, the end stays at or after the start unless you let the range run over midnight, and the range submits with a form as two times.

---

## Import

<!-- bestax:generated import -->

```tsx
import { TimeRangeInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic TimeRangeInput

Click either input to open the popover on that end's wheels, or type into the inputs.

```tsx live
function example() {
  return <TimeRangeInput label="Opening hours" placeholder="HH:MM" />;
}
```

---

### Controlled

The value is a `[start, end]` pair of `Date`s, and either end can be `null`. Each end is read for its time of day, as `TimeInput`'s value is. The wheels and typing report each end as it changes, so a range entered halfway arrives as `[start, null]`.

```tsx live
import type { TimeRangeValue } from '@allxsmith/bestax-bulma';

function ControlledRange() {
  const at = (hours: number) => {
    const d = new Date();
    d.setHours(hours, 0, 0, 0);
    return d;
  };
  const [range, setRange] = React.useState<TimeRangeValue>([at(9), at(17)]);
  const [start, end] = range;
  const clock = (d: Date | null) =>
    d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
  return (
    <Block>
      <TimeRangeInput label="Shift" value={range} onChange={setRange} />
      <Paragraph>
        {clock(start)} to {clock(end)}
      </Paragraph>
      <Button size="small" onClick={() => setRange([null, null])}>
        Clear
      </Button>
    </Block>
  );
}
```

---

### How the Ends Are Ordered

The two ends are ordered by time of day alone. The date part of each `Date` is kept as you gave it and never compared, so the ends needn't be on the same day. An end entered into an empty field takes the start's date, or today's with no start.

The end can equal the start, and it can't come before it: the end's wheels skip the times before the start, typing refuses them, and a start moved past the end clears the end, as it does in `DateRangeInput`. A wheel or a typed time passes through values on its way, so the end comes back if the start returns to before it while you're still editing, which is until the popover closes or focus leaves the start. A typed hour is read in the half of the day its end is in, and an empty end starts in the start's. So in a 12-hour picker, after a 9:00 AM start, an end of 5:00 PM is typed P first, or turned on the wheels: 5 alone is 5:00 AM, which is before the start. Without `enableSeconds` the ends are ordered to the minute, and with it to the second.

---

### Overnight Ranges

`allowOvernight` lets the end come before the start, for a range that runs over midnight, such as a night shift. The two ends are then free of each other, and an end at or before the start reads as the next day's. The component adds no day to it: both ends keep the dates they have, so add the day yourself where you need the two as moments.

```tsx live
function NightShift() {
  const at = (hours: number) => {
    const d = new Date();
    d.setHours(hours, 0, 0, 0);
    return d;
  };
  return (
    <TimeRangeInput
      label="Night shift"
      allowOvernight
      defaultValue={[at(22), at(6)]}
    />
  );
}
```

---

### 12-hour Format and Seconds

`hourFormat="12"` adds an AM/PM wheel to each end, and `enableSeconds` a seconds wheel. The inputs' format follows both unless you set `format`.

```tsx live
<Block>
  <TimeRangeInput label="12-hour" hourFormat="12" />
  <TimeRangeInput label="With seconds" enableSeconds />
</Block>
```

---

### Increment Steps

`incrementHours`, `incrementMinutes` and `incrementSeconds` set the wheels' steps, for both ends.

```tsx live
<TimeRangeInput label="Meeting" incrementMinutes={15} />
```

---

### Min, Max and Unselectable Times

`min` and `max` bound both ends, and `unselectableTimes` rules out times neither end can be, on the wheels and as you type. The range can still run over an unselectable time.

```tsx live
function Bounded() {
  const at = (hours: number) => {
    const d = new Date();
    d.setHours(hours, 0, 0, 0);
    return d;
  };
  return (
    <Block>
      <TimeRangeInput
        label="Between 08:00 and 20:00"
        min={at(8)}
        max={at(20)}
      />
      <TimeRangeInput
        label="Not in the lunch hour"
        unselectableTimes={d => d.getHours() === 12}
      />
    </Block>
  );
}
```

`min` and `max` are compared with their dates, as `TimeInput`'s are, so give them the date the range is on. A typed time keeps the date its end already has. An empty end takes the start's date, and with no start to take one from, a typed time lands on today.

---

### Inline

Render both sets of wheels on the page instead of in a popover. There are no inputs, and the form value still submits.

```tsx live
<TimeRangeInput label="Opening hours" inline name="hours" />
```

---

### Typing the Times

Each input has the segmented entry `TimeInput` has. With `openOnFocus={false}` the inputs are for typing, `Tab` moves from the start input to the end input, and the launcher or `Alt+↓` opens the popover; `Alt+↑` closes it. An empty end starts from the start time, so you only type what differs.

```tsx live
<TimeRangeInput
  label="Type the times"
  openOnFocus={false}
  placeholder="HH:MM"
/>
```

---

### Format and Locale

`format`, `parse` and `locale` work as they do on `TimeInput`, for both inputs, and a [`LocaleProvider`](../../helpers/localeprovider.md) around it sets the locale the same way. The `labels` keys `timeRangeStart` and `timeRangeEnd` name the inputs and the two sets of wheels, `rangeSeparator` is the text between the inputs, and `chooseTimeRange` names the launcher and the popover.

```tsx live
<TimeRangeInput
  label="Horaires"
  locale="fr-FR"
  labels={{
    timeRangeStart: 'Ouverture',
    timeRangeEnd: 'Fermeture',
    rangeSeparator: 'à',
    chooseTimeRange: 'Choisir les horaires',
    cancel: 'Annuler',
  }}
/>
```

---

### Mobile Native

With `mobileNative` (`'auto'` by default) a touch device with a small screen gets two native `<input type="time">`s. The end input's `min` follows the start unless `allowOvernight` is set, and a change is held to the same rules as typing. The inputs show no more than the picker does, so under a `min` with seconds, such as `new Date()`, picking the minute it's in gives `min` itself. Pass `true` to force them, or `false` to keep the wheels. What a phone's own time picker does with `min`, `max`, the steps and seconds is covered on [`TimeInput`'s page](./timeinput.md#mobile-native).

```tsx live
<TimeRangeInput label="Opening hours" mobileNative />
```

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value, one end of the range included. It empties both ends, calls `onChange` with `[null, null]`, closes the popover and puts focus on the start input, without opening the popover again under `openOnFocus`.

```tsx live
<TimeRangeInput
  label="Opening hours"
  clearable
  defaultValue={[new Date(2026, 5, 12, 9, 0), new Date(2026, 5, 12, 17, 0)]}
/>
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. A phone's native input gets none either, since its own picker has a control that clears it: Reset on iOS, Clear in Chrome on Android. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. With both `editable={false}` and `popover={false}` nothing can fill it again, so there it doesn't. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Sizes and Colors

`size` and `color` style the field, and `color` also fills the wheels' selection band.

```tsx live
<Block>
  <TimeRangeInput label="Small" size="small" controlSize="small" />
  <TimeRangeInput label="Success" color="success" />
  <TimeRangeInput label="Large" size="large" controlSize="large" />
</Block>
```

---

### Context-Aware Rendering

Like the other form inputs, `TimeRangeInput` renders its own `Field` and `Control` unless it is already inside one.

```tsx live
<Field label="Opening hours">
  <Control iconLeftName="clock">
    <TimeRangeInput />
  </Control>
</Field>
```

Inside a `Control`, `TimeRangeInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its default left icon is left out there too, without a warning, since you did not set it. An `inline` picker renders no `Control` anywhere, so these props do nothing on it inside a `Control` or out, and it warns about them too.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the two times, validates them with a schema, and shows the field's error as the control's `color` and `message`.

The form holds `[start, end]`, each a `Date`, since JavaScript has no type for a time of day. Submit
this one empty, then enter two times.

```tsx live
import { z } from 'zod';

function HoursForm() {
  const schema = z.object({
    hours: z.tuple(
      [z.date('Pick an opening time'), z.date('Pick a closing time')],
      'Pick your hours'
    ),
  });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Shop"
      onSubmit={values =>
        setSaved(
          values.hours.map(time => time.toLocaleTimeString()).join(' to ')
        )
      }
    >
      <TimeRangeInput
        bind={form.field('hours')}
        label="Opening hours"
        openOnFocus={false}
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Open ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

`openOnFocus={false}` is there for the error. A failed submit focuses the first invalid field, and
by default focus opens the popover, which covers the message under the input. With it off, the
launcher opens the popover, and the message stays in view.

The tuple takes three messages, and each has its moment. The last one is for a field with no pair at
all, which is how this form starts. The first two are for a pair with one time missing, since each
time reaches the form as it changes. The error of either time shows on the control as a whole.

#### Checking the Range

Compare times of day, not the `Date`s themselves. Their date parts aren't the user's answer, and the
two can be on different dates. The control holds a user to an end at or after the start, so a
schema has only the rules of your own to check, such as a shortest range.

```tsx live
import { z } from 'zod';

function MeetingForm() {
  const minutes = (time: Date) => time.getHours() * 60 + time.getMinutes();
  const schema = z.object({
    slot: z
      .tuple([z.date('Pick a start'), z.date('Pick an end')], 'Pick a slot')
      .refine(
        ([start, end]) => minutes(end) - minutes(start) >= 30,
        'Book at least half an hour'
      ),
  });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Meeting" onSubmit={() => {}}>
      <TimeRangeInput
        bind={form.field('slot')}
        label="Meeting"
        message="Half an hour or more"
        incrementMinutes={15}
        openOnFocus={false}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}
```

With `allowOvernight` the end can come before the start, and reads as the next day's. Neither `Date`
moves to that day, so a check on the length adds the day itself.

#### Required With No Schema

`required` asks only that the field holds something, and `[null, null]` is something. In a form with
no schema, check both times with `validate`.

```tsx live
function PlainHoursForm() {
  const form = useForm<{ hours: [Date | null, Date | null] }>({
    defaultValues: { hours: [null, null] },
  });

  return (
    <Form form={form} aria-label="Plain hours" onSubmit={() => {}}>
      <TimeRangeInput
        bind={form.field('hours', {
          rules: {
            validate: hours =>
              hours[0] && hours[1] ? true : 'Pick both times',
          },
        })}
        label="Opening hours"
        openOnFocus={false}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### An Empty Range

An empty range is `[null, null]`, and a field the form holds as `undefined` or `null` shows as one.
For an optional range make both times nullable,
`z.tuple([z.date().nullable(), z.date().nullable()])`, and start it at `[null, null]`. The text
fields have no way to go back to empty once a time is in them
([#2927](https://github.com/allxsmith/bestax/issues/2927)), so give the form a button that sets the
field to `[null, null]`.

---

## Keyboard Navigation

### On the inputs

Each input takes the keys of [`TimeInput`'s segmented entry](./timeinput.md#on-the-input-segmented-entry), so `Alt+↓` opens the popover and `Alt+↑` closes it. Each takes a pasted time the way `TimeInput` does. Moving between the inputs leaves the popover as it is; arriving in the field opens it under `openOnFocus`, and so does a click on either input.

### On the wheels

Each wheel takes the keys of [`TimeInput`'s wheels](./timeinput.md#on-a-wheel-column-when-the-popover-is-open). `Tab` moves through the start's wheels, then the end's, then the footer. `←` and `→` move between the wheels of one end.

| Key       | Action                                                        |
| --------- | ------------------------------------------------------------- |
| `↑` / `↓` | Turn the focused wheel by one step, skipping what it can't be |
| `Enter`   | Close the popover, keeping the range                          |
| `Escape`  | Close the popover, keeping the range                          |
| `Alt+↑`   | Close the popover                                             |

The footer's Cancel button puts back the range the popover opened with.

---

## Form Submission

Give it a `name` and two hidden inputs submit the range as `HH:mm`, or `HH:mm:ss` with `enableSeconds`, named `name[start]` and `name[end]`. They are there in every mode: popover, inline and native. A `disabled` picker disables them too, so it submits nothing, as a disabled input does. Rails, PHP and `qs` read those names as a nested object, and `FormData` has them as two entries. `startName` and `endName` name either one yourself. The visible inputs carry no name, so the displayed text never submits.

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
      <TimeRangeInput label="Opening hours" name="hours" required />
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

- The root is a `role="group"` named by `label` through `aria-labelledby`, since the label names two inputs rather than one. Inside a labeled `Field`, that `Field`'s label names the group the same way, whether the `Field` holds `TimeRangeInput` or a `TimeRangeInputBase` you composed in a `Control` yourself, `inline` or not. An `aria-label` or `aria-labelledby` you give the group wins over either label.
- Each input is a `role="combobox"` with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`, and its own name: "Start time" or "End time", from the `labels` keys `timeRangeStart` and `timeRangeEnd`. The separator between them is hidden from assistive technology.
- `aria-invalid` and `aria-errormessage` go on both inputs, marking the range as a whole, while the other attributes you pass go on the group, so a screen reader hears an input is invalid when it takes focus. An `inline` picker has no input, and they stay on its group.
- The popover is a `role="dialog"` named "Choose time range" (`labels.chooseTimeRange`). Opening it puts focus on the hours wheel of the input you were last in, the start's when you open it from the launcher first, and closing it returns focus to that input.
- Each end's wheels sit in a `role="group"` named by the visible heading above them, "Start time" or "End time", so two wheels named "hours" read as the start's and the end's.
- Each wheel is the `role="spinbutton"` `TimeInput` has, with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`. A `readOnly` inline picker puts `aria-readonly="true"` on each and keeps them in the tab order, and a `disabled` one puts `aria-disabled="true"` on each and takes them out of it.
- A wheel turned to a time its end can't take goes back to the value, so its `aria-valuetext` says the time the field holds. The end's wheels dim the times before the start, AM or PM included, as they dim what `unselectableTimes` blocks.
- An empty end's wheels rest on the start's time, and an empty start's on midnight, and that end stays empty until one of its wheels turns: Enter, OK and Done keep the range as it is. To end the range at the start's time, turn a wheel away and back, or type the time.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors (Windows' contrast themes), the wheels draw their selection band and focus ring in the system's highlight colors, as `TimeInput`'s do, and while an input that can't be typed in, with `readOnly` or `editable={false}`, is focused, the field around the two inputs draws an outline in Bulma's focus style and width, painted in a system color.
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the end input and the launcher. Pressing it puts focus on the start input, so focus isn't lost as the button goes away.
- On a right-to-left page the launcher sits at the end of the line and the clock icon at the start, and the start's wheels come first in the reading direction. Each set of wheels keeps `dir="ltr"`, so hours stay to the left of minutes.
- Where the two sets of wheels don't fit side by side, as on a phone, they wrap to a column, start above end, so each keeps its width.
- Honors `prefers-reduced-motion`, as `TimeInput` does.
- The `message` describes the group through `aria-describedby`, after any ids you pass there, as the label names it.
- **Errors:** with a `message`, `color="danger"` marks both inputs `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.

---

## Related Components

- [TimeInput](./timeinput.md) - A single time of day.
- [DateRangeInput](./daterangeinput.md) - A start and end date.
- [Field](../field.md) - Label, help text and layout for any input.

---

## Additional Resources

- [Storybook: TimeRangeInput Stories](https://bestax.io/storybook/?path=/story/form-timerangeinput)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `React.ReactNode`                                                                | —                | Field label naming the whole range. Associated through `aria-labelledby` on the `role="group"` root, since it names two inputs rather than one; uses your `labelProps.id` when provided, otherwise a generated one. Each input keeps its own name, "Start time" or "End time" (`labels.timeRangeStart` / `labels.timeRangeEnd`). Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own. |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                | Props for the label element. An `htmlFor` here is dropped, since the label names the group rather than one input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `horizontal`        | `boolean`                                                                        | `false`          | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `iconLeft`          | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the field in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconRight`         | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the field in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconRightName`     | `string`                                                                         | —                | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `iconLeftSize`      | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconRightSize`     | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `hasIconsLeft`      | `boolean`                                                                        | `false`          | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `hasIconsRight`     | `boolean`                                                                        | `false`          | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isLoading`         | `boolean`                                                                        | `false`          | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `triggerIcon`       | `boolean`                                                                        | `true`           | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a spinner shows at the same right edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isExpanded`        | `boolean`                                                                        | `false`          | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `controlSize`       | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `message`           | `React.ReactNode`                                                                | —                | Help or validation text under the field. It describes the group through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so both inputs are also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `fieldClassName`    | `string`                                                                         | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `controlClassName`  | `string`                                                                         | —                | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `bind`              | `FieldBinding<TimeRangeValue \| null \| undefined>`                              | —                | Ties the range to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `[start, end]` pair, each a `Date` or `null`, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                               |
| `value`             | `TimeRangeValue`                                                                 | —                | Controlled range, start first. Either end may be `null`, and `[null, null]` is empty. Each end is a `Date` whose time of day is the time, as `TimeInput`'s value is. The date part of each is kept and never compared: the two ends are ordered by time of day alone, so they needn't be on the same day. A typed change you turn down, by leaving `value` as it was, stays on show while the user is in that input, and the input shows its end of `value` again once they leave it. Moving to the other input counts as leaving it, though that isn't a blur of the range. When focus leaves the range from an input, the text is put right after `onBlur` has run, so the input still holds the typed text in a blur handler. Go by the `value` you hold there.     |
| `defaultValue`      | `TimeRangeValue`                                                                 | —                | Initial range for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `onChange`          | `(range: TimeRangeValue) => void`                                                | —                | Fired when the range changes, with the start first. Typing and the wheels commit one end at a time, so a range half entered arrives as `[start, null]`. An end entered into an empty field takes the start's date, or today's with no start. The end never comes before the start in the day unless `allowOvernight` is set, so a start moved past the end clears the end. A wheel or a typed time passes through values on its way, so that can report `[start, null]` and then the end again: the end comes back when the start returns to before it, until the popover closes or focus leaves the start's input or wheels.                                                                                                                                          |
| `onOpen`            | `() => void`                                                                     | —                | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onClose`           | `() => void`                                                                     | —                | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `min`               | `Date`                                                                           | —                | Earliest selectable time, for either end, compared with its date as `TimeInput`'s is. A `min` before year 1 is raised to midnight on 1 January of year 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `max`               | `Date`                                                                           | —                | Latest selectable time, for either end, compared with its date.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disabled`          | `boolean`                                                                        | `false`          | Disable both inputs and the launcher. An `inline` picker's wheels leave the tab order and carry `aria-disabled`, and nothing turns them. The hidden inputs are disabled too, so a disabled picker submits nothing, in every mode.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `readOnly`          | `boolean`                                                                        | `false`          | Make both inputs read-only and keep the popover closed. An `inline` picker's wheels keep their tab stops and carry `aria-readonly`, but no key, scroll, drag or click turns them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `placeholder`       | `string`                                                                         | —                | Placeholder text, shown in both inputs while they are empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `format`            | `Intl.DateTimeFormatOptions` \| `string`                                         | `'HH:mm'`        | Token format string or `Intl.DateTimeFormat` options, used by both inputs. Unset, it follows `hourFormat` and `enableSeconds`: `'HH:mm'`, `'hh:mm A'`, `'HH:mm:ss'` or `'hh:mm:ss A'`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `parse`             | `(s: string) => Date \| null`                                                    | —                | Custom parser (use when `format` is `Intl.DateTimeFormatOptions`). Enter and leaving an input call it only if the user changed its text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `locale`            | `string`                                                                         | —                | BCP-47 locale tag for Intl formatting, the digits the wheels write their hours, minutes and seconds in, and the words a 12-hour wheel shows for AM and PM. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the wheels keep plain digits and AM and PM. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                                                                                                               |
| `inline`            | `boolean`                                                                        | `false`          | Render the two sets of wheels inline, with no inputs and no popover. The hidden form inputs still carry the range.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `mobileNative`      | `boolean` \| `'auto'`                                                            | `'auto'`         | Use two native `<input type="time">`s on coarse-pointer, small-viewport devices (`'auto'`), always (`true`) or never (`false`). The end input's `min` follows the start unless `allowOvernight` is set, and a change goes through the same rules as typing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `editable`          | `boolean`                                                                        | `true`           | Allow segmented keyboard typing in both inputs. `false` makes the field picker-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `popover`           | `boolean`                                                                        | `true`           | Whether the popover with the wheels exists. `false` makes the field input-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `openOnFocus`       | `boolean`                                                                        | `true`           | Open the popover when focus arrives in the field. Moving focus between the two inputs, or back from the launcher, leaves it closed, and so does the focus a closing popover hands back. A click on either input opens it. With it off, the launcher or Alt+ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`  | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                             |
| `appendToBody`      | `boolean`                                                                        | `false`          | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`. On a narrow screen an in-place popover spans the bottom of the viewport, while a portaled one stays on its `position` corner.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Bulma color modifier for the field, also carried by the wheels, where it colors the selection band, as in `TimeInput`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `isRounded`         | `boolean`                                                                        | `false`          | Render the field with rounded corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `hourFormat`        | `'12'` \| `'24'`                                                                 | `'24'`           | Hour format. `'12'` adds an AM/PM column to each set of wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `enableSeconds`     | `boolean`                                                                        | `false`          | Show a seconds column, and order the two ends to the second. Without it they are ordered to the minute, so an end in the same minute as the start is never before it. iOS Safari's native time picker has no seconds wheel; pass `mobileNative={false}` if you need one there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `incrementHours`    | `number`                                                                         | `1`              | Hour step for the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `incrementMinutes`  | `number`                                                                         | `1`              | Minute step. Combine with `min`/`max` for slot-style pickers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `incrementSeconds`  | `number`                                                                         | `1`              | Second step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `unselectableTimes` | `(d: Date) => boolean`                                                           | —                | Predicate returning `true` for times neither end can be. The wheels skip them and typing rejects them. The range may still run over one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `allowOvernight`    | `boolean`                                                                        | `false`          | Let the end come before the start in the day, for a range that runs over midnight, such as a 22:00 to 06:00 shift. Off, an end before the start is refused: the end wheels skip those times, typing rejects them, and a start moved past the end clears it. A typed hour is read in the half of the day the end is in, an empty end's in the start's, so in a 12-hour picker the P comes before an afternoon hour that would fall before the start in the morning. On, the two ends are free of each other, and an end at or before the start reads as the next day's. The component adds no day to it: both ends keep the dates they have.                                                                                                                            |
| `iconLeftName`      | `string`                                                                         | `'clock'`        | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `clearable`         | `boolean`                                                                        | `false`          | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `[null, null]`, closes the popover and puts focus on the start input. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`, and a native mobile input gets none. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                        |
| `triggerIconName`   | `string`                                                                         | `'chevron-down'` | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `labels`            | `PickerLabels`                                                                   | —                | Optional translatable string overrides. `timeRangeStart` and `timeRangeEnd` name the two inputs and the two sets of wheels, `rangeSeparator` sits between the inputs, and `chooseTimeRange` names the launcher and the popover.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `audioTick`         | `boolean`                                                                        | `false`          | Play a short audible click on each wheel-item crossing, as in `TimeInput`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `haptics`           | `boolean`                                                                        | `false`          | Auto-route platform-appropriate feedback, as in `TimeInput`: an audio tick where the runtime can't vibrate. `audioTick={true}` always wins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `name`              | `string`                                                                         | —                | Form field name. Two hidden inputs submit the range as `HH:mm`, or `HH:mm:ss` with `enableSeconds`, named `name[start]` and `name[end]`, in every mode. The visible inputs carry no name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `startName`         | `string`                                                                         | —                | Name of the hidden input carrying the start, in place of `name[start]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `endName`           | `string`                                                                         | —                | Name of the hidden input carrying the end, in place of `name[end]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `form`              | `string`                                                                         | —                | Form id the hidden inputs belong to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `required`          | `boolean`                                                                        | `false`          | Mark both visible inputs required, so a form won't submit with either end empty. An `inline` picker has no visible input, so it is not checked there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `id`                | `React.HTMLAttributes<HTMLElement>['id']`                                        | —                | Id of the start input. The end input takes `${id}-end`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `className`         | `string`                                                                         | —                | Additional CSS classes for the root, the `role="group"` that holds the two inputs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ref`               | `React.Ref<HTMLInputElement>`                                                    | —                | Forwarded to the start `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onFocus`           | `React.FocusEventHandler<HTMLDivElement>`                                        | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: both inputs, the button and the popover, or the inline wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onBlur`            | `React.FocusEventHandler<HTMLDivElement>`                                        | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: both inputs, the button and the popover, or the inline wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`               | All standard `<div>` attributes and Bulma helper props                           | —                | Helper props go on the root `.timerangeinput` `<div>`, with `className` and the other attributes, except that the background helpers go on the `.input` `<div>` that draws the field around the two `<input>`s, since Bulma's `.input` sets its own background. The text helpers go on the root and on both `<input>`s too, which take no alignment or case from around them. Inline they all go on the root. See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                     |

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
- `TimeRangeValue`: `[Date | null, Date | null]` — A range of times, start first. Each end is a `Date` read for its time of day. Either end may be `null` while the range is half filled, and `[null, null]` is empty.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`TimeRangeInput` registers these variables on its own `.timerangeinput` element, and declares them again on `.timerangeinput-panel.is-portal`, which takes nothing from it. Override them on `.timerangeinput` with inline `style`, or with a class via `className` whose rule loads after the library styles, and set them on `.timerangeinput-panel.is-portal` too, with a selector that matches it and loads after the library styles, or one that exceeds it. A value set on an ancestor is only inherited, and loses to both declarations. See [Theme](../../helpers/theme.md).

| CSS Variable                                  | Sass Variable                        | Default                                                                                                                  |
| --------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-daterangeinput-gap` ‡                | `$daterangeinput-gap`                | `0.5em`                                                                                                                  |
| `--bulma-daterangeinput-separator-color` ‡    | `$daterangeinput-separator-color`    | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-picker-popover-z-index` ‡            | `$picker-popover-z-index`            | `30`                                                                                                                     |
| `--bulma-picker-popover-background` ‡         | `$picker-popover-background`         | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-picker-popover-radius` ‡             | `$picker-popover-radius`             | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-picker-popover-shadow` ‡             | `$picker-popover-shadow`             | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-picker-popover-border-color` ‡       | `$picker-popover-border-color`       | `var(--bulma-border)`                                                                                                    |
| `--bulma-picker-popover-padding` ‡            | `$picker-popover-padding`            | `0.75rem`                                                                                                                |
| `--bulma-picker-popover-offset` ‡             | `$picker-popover-offset`             | `4px`                                                                                                                    |
| `--bulma-picker-popover-animation-duration` ‡ | `$picker-popover-animation-duration` | `0.15s`                                                                                                                  |
| `--bulma-picker-popover-months-max-width` ‡   | `$picker-popover-months-max-width`   | `calc(100vw - 2rem)`                                                                                                     |
| `--bulma-timeinput-wheel-width` ‡             | `$timeinput-wheel-width`             | `3rem`                                                                                                                   |
| `--bulma-timeinput-wheel-item-height` ‡       | `$timeinput-wheel-item-height`       | `2rem`                                                                                                                   |
| `--bulma-timeinput-wheel-gap` ‡               | `$timeinput-wheel-gap`               | `0.4rem`                                                                                                                 |
| `--bulma-timeinput-wheel-bg` ‡                | `$timeinput-wheel-bg`                | `transparent`                                                                                                            |
| `--bulma-timeinput-wheel-color` ‡             | `$timeinput-wheel-color`             | `var(--bulma-text)`                                                                                                      |
| `--bulma-timeinput-wheel-dim-color` ‡         | `$timeinput-wheel-dim-color`         | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-timeinput-wheel-hover-bg` ‡          | `$timeinput-wheel-hover-bg`          | `hsla(0, 0%, 50%, 0.13)`                                                                                                 |
| `--bulma-timeinput-wheel-selected-bg` ‡       | `$timeinput-wheel-selected-bg`       | `var(--bulma-primary)`                                                                                                   |
| `--bulma-timeinput-wheel-selected-color` ‡    | `$timeinput-wheel-selected-color`    | `var(--bulma-primary-invert)`                                                                                            |
| `--bulma-timeinput-wheel-radius` ‡            | `$timeinput-wheel-radius`            | `var(--bulma-radius)`                                                                                                    |
| `--bulma-timeinput-wheel-mask` ‡              | `$timeinput-wheel-mask`              | `linear-gradient(180deg, transparent 0, black 18%, black 82%, transparent 100%)`                                         |
| `--bulma-timeinput-separator-color` ‡         | `$timeinput-separator-color`         | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-timeinput-separator-size` ‡          | `$timeinput-separator-size`          | `var(--bulma-size-5)`                                                                                                    |
| `--bulma-timeinput-footer-padding` ‡          | `$timeinput-footer-padding`          | `0.5rem 0 0`                                                                                                             |
| `--bulma-timerangeinput-ends-gap`             | `$timerangeinput-ends-gap`           | `1.5rem`                                                                                                                 |
| `--bulma-timerangeinput-heading-color`        | `$timerangeinput-heading-color`      | `var(--bulma-text)`                                                                                                      |
| `--bulma-timerangeinput-heading-size`         | `$timerangeinput-heading-size`       | `var(--bulma-size-7)`                                                                                                    |
| `--bulma-timerangeinput-heading-weight`       | `$timerangeinput-heading-weight`     | `var(--bulma-weight-semibold)`                                                                                           |
| `--bulma-timerangeinput-heading-gap`          | `$timerangeinput-heading-gap`        | `0.25rem`                                                                                                                |
| `--bulma-input-h` ‡                           | `$input-h`                           | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s` ‡                           | `$input-s`                           | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l` ‡                           | `$input-l`                           | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style` ‡                | `$input-border-style`                | `solid`                                                                                                                  |
| `--bulma-input-border-width` ‡                | `$input-border-width`                | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l` ‡                    | `$input-border-l`                    | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-border-l-delta` ‡              | `$input-border-l-delta`              | `0%`                                                                                                                     |
| `--bulma-input-border-color` ‡                | `$input-border-color`                | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta` ‡        | `$input-hover-border-l-delta`        | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta` ‡       | `$input-active-border-l-delta`       | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h` ‡                     | `$input-focus-h`                     | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s` ‡                     | `$input-focus-s`                     | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l` ‡                     | `$input-focus-l`                     | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size` ‡           | `$input-focus-shadow-size`           | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha` ‡          | `$input-focus-shadow-alpha`          | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l` ‡                     | `$input-color-l`                     | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l` ‡                | `$input-background-l`                | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta` ‡          | `$input-background-l-delta`          | `0%`                                                                                                                     |
| `--bulma-input-height` ‡                      | `$input-height`                      | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow` ‡                      | `$input-shadow`                      | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color` ‡           | `$input-placeholder-color`           | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color` ‡              | `$input-disabled-color`              | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color` ‡   | `$input-disabled-background-color`   | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color` ‡       | `$input-disabled-border-color`       | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color` ‡  | `$input-disabled-placeholder-color`  | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow` ‡                       | `$input-arrow`                       | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color` ‡                  | `$input-icon-color`                  | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color` ‡            | `$input-icon-hover-color`            | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color` ‡            | `$input-icon-focus-color`            | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius` ‡                      | `$input-radius`                      | `var(--bulma-radius)`                                                                                                    |

‡ declared on a constituent element: values set via `className`, the `style` prop, or an ancestor are only inherited and lose — target the declaring element in your CSS.

<!-- /bestax:generated cssvars -->
