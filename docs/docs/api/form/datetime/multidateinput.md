---
title: MultiDateInput
sidebar_label: MultiDateInput
description: The `MultiDateInput` component is a form input for a list of separate dates, picked one click at a time from a popover calendar.
---

# MultiDateInput

## Overview

<!-- bestax:generated overview -->

The `MultiDateInput` component is a form input for a list of separate dates, picked one click at a time from a popover calendar.

<!-- /bestax:generated overview -->

It's built on the same calendar and popover as [`DateInput`](./dateinput.md), for picks that don't run together: days off, shifts, the dates of a class. A click adds a day and another takes it out, and the value is a plain `Date[]`, sorted. For days that do run together, use [`DateRangeInput`](./daterangeinput.md). For the calendar on the page with content in each day, use [`Calendar`](./calendar.md#picking-several-days) with `selectionMode="multiple"`.

---

## Import

<!-- bestax:generated import -->

```tsx
import { MultiDateInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic MultiDateInput

Click the field to open the calendar, then click each day you want. A click on a picked day takes it out. The popover stays open so you can pick several in one go, and `Escape` or a click outside closes it.

```tsx live
function example() {
  return <MultiDateInput label="Days off" placeholder="Pick your days" />;
}
```

---

### Controlled

`value` and `onChange` hold the list. `onChange` gets the whole new list after each pick, earliest first, whatever order the days were picked in, and each date is at local midnight.

```tsx live
function ControlledDays() {
  const [days, setDays] = React.useState<Date[]>([]);
  return (
    <Block>
      <MultiDateInput label="Days off" value={days} onChange={setDays} />
      <Paragraph>
        {days.length
          ? days.map(day => day.toDateString()).join(', ')
          : 'Nothing picked'}
      </Paragraph>
      <Button size="small" onClick={() => setDays([])}>
        Clear
      </Button>
    </Block>
  );
}
```

A date you add to `value` after the picker mounts, such as one loaded from a server, turns the calendar to its month, and taking one away leaves it where it is. A form reset that puts dates back turns it to the first of them. The month doesn't move under someone using the calendar: a popover turns once it closes, and an inline calendar once focus leaves it, unless they've picked another by then. Safari gives a clicked button no focus, so there an inline calendar can turn while someone pages it with a mouse.

---

### A Limit

`maxSelected` caps the list. With that many picked, the other days show disabled until you take one out. The calendar says how many are picked to a screen reader, not on screen, so put the limit in the `message`.

```tsx live
<MultiDateInput
  label="Preferred dates"
  message="Pick up to three."
  maxSelected={3}
/>
```

---

### Inline

Render the calendar on the page instead of in a popover. There's no field, and the dates still submit.

```tsx live
<MultiDateInput label="Days off" inline name="days" />
```

---

### Weeks, Months, Quarters and Years

`granularity` picks whole periods, as on `DateInput`. The list holds the first day of each one, and a week's is the day it starts on by `firstDayOfWeek`.

```tsx live
<Block>
  <MultiDateInput
    label="Sprint weeks"
    granularity="week"
    firstDayOfWeek={1}
    weekNumbers
  />
  <MultiDateInput label="Billing months" granularity="month" />
</Block>
```

---

### Min, Max and Disabled Dates

`min`, `max`, `shouldDisableDate` and `unselectableDates` rule days out of the calendar, as on `DateInput`. A `value` you pass is shown as given, so a date in it that they rule out stays in the list, and the calendar can't take it out. It counts toward `maxSelected` too, so leave room for it there.

```tsx live
function Weekdays() {
  return (
    <MultiDateInput
      label="Weekdays from today"
      min={new Date()}
      shouldDisableDate={day => day.getDay() % 6 === 0}
    />
  );
}
```

---

### Presets

`presets` lists ready-made sets of dates beside the calendar, above it on a narrow screen. A click takes the place of what's picked rather than adding to it, and `[]` clears the field. One with a date that can't be picked, or with more than `maxSelected`, is disabled. With `granularity`, that counts periods: two dates in one month are one month.

Give `value` a function for dates that move. It runs on each render and again on the click, so keep it quick, with no side effects.

```tsx live
function Shifts() {
  const thisMonth = (weekday: number) => () => {
    const now = new Date();
    const days: Date[] = [];
    const day = new Date(now.getFullYear(), now.getMonth(), 1);
    while (day.getMonth() === now.getMonth()) {
      if (day.getDay() === weekday) days.push(new Date(day));
      day.setDate(day.getDate() + 1);
    }
    return days;
  };
  return (
    <MultiDateInput
      label="Shifts"
      presets={[
        { label: 'Mondays this month', value: thisMonth(1) },
        { label: 'Fridays this month', value: thisMonth(5) },
        { label: 'None', value: [] },
      ]}
    />
  );
}
```

---

### Format and Locale

`format` writes each date, as a token string or `Intl.DateTimeFormat` options, and `locale`, or a [`LocaleProvider`](../../helpers/localeprovider.md) around it, sets the language and the first day of the week. `labels.dateSeparator` goes between the dates, so change it for a format with commas of its own. `labels.chooseDates` names the launcher and the popover, and `labels.selectedDates` goes before the count a screen reader hears.

```tsx live
<MultiDateInput
  label="Jours de congé"
  locale="fr-FR"
  firstDayOfWeek={1}
  format="DD/MM/YYYY"
  labels={{
    chooseDates: 'Choisir les dates',
    selectedDates: 'Dates choisies',
    dateSeparator: ' ; ',
  }}
/>
```

A list longer than the field ends in an ellipsis. Where people need to see every date, list the value yourself under the field, as in [Controlled](#controlled).

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value. It empties the list, calls `onChange` with `[]`, closes the popover and puts focus on the field, without opening the popover again under `openOnFocus`.

```tsx live
<MultiDateInput
  label="Days off"
  clearable
  defaultValue={[new Date(2026, 5, 12), new Date(2026, 5, 19)]}
/>
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Sizes and Colors

`size` and `color` style the field, and `color` also fills the picked days.

```tsx live
<Block>
  <MultiDateInput label="Small" size="small" controlSize="small" />
  <MultiDateInput label="Success" color="success" />
  <MultiDateInput label="Large" size="large" controlSize="large" />
</Block>
```

---

### Context-Aware Rendering

Like the other form inputs, `MultiDateInput` renders its own `Field` and `Control` unless it is already inside one.

```tsx live
<Field label="Days off">
  <Control>
    <MultiDateInput />
  </Control>
</Field>
```

Inside a `Control`, `MultiDateInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Put them on your `Control` instead.

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the dates, validates them with a schema, and shows the field's error as the control's `color` and `message`.

Each pick gives the form a plain `Date[]`, earliest first, with every date at local midnight. A
default list stays as you wrote it until the first pick. Submit this one empty, then pick a few
days.

```tsx live
import { z } from 'zod';

function TimeOffForm() {
  const schema = z.object({
    days: z.array(z.date()).min(1, 'Pick at least one day'),
  });
  const form = useForm({ schema, defaultValues: { days: [] } });
  const [asked, setAsked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Time off"
      onSubmit={values =>
        setAsked(values.days.map(day => day.toDateString()).join(', '))
      }
    >
      <MultiDateInput
        bind={form.field('days')}
        label="Days off"
        openOnFocus={false}
      />
      <FormSubmit>Request</FormSubmit>
      <Paragraph mt="3" role="status">
        {asked && `You asked for ${asked}.`}
      </Paragraph>
    </Form>
  );
}
```

`openOnFocus={false}` is there for the error. A failed submit focuses the first invalid field, and
by default focus opens the popover, which covers the message under the input. With it off, the
launcher opens the popover, and the message stays in view.

Start the field at `[]`. With no default the form holds `undefined`, which isn't an array, so the
schema's own message for that shows instead of the one on `min`.

#### How Many Dates

`maxSelected` is the calendar's: with that many picked, the other days show disabled. The calendar
has no smallest number, so the schema checks that one. Put both in the `message`, since the calendar
doesn't write them on screen.

```tsx live
import { z } from 'zod';

function InterviewForm() {
  const schema = z.object({
    dates: z.array(z.date()).min(2, 'Pick at least two dates').max(3),
  });
  const form = useForm({ schema, defaultValues: { dates: [] } });

  return (
    <Form form={form} aria-label="Interview" onSubmit={() => {}}>
      <MultiDateInput
        bind={form.field('dates')}
        label="Dates that suit you"
        message="Pick two or three"
        maxSelected={3}
        min={new Date()}
        openOnFocus={false}
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

A rule on each date goes on the `z.date()` in the array. Its error shows on the control as a whole,
and with more than one, the first one found shows.

#### Required With No Schema

In a form with no schema, `required` refuses an empty list. For any other count use `validate`,
since `minLength` and `maxLength` read text.

```tsx live
function PlainDaysForm() {
  const form = useForm({ defaultValues: { days: [] } });

  return (
    <Form form={form} aria-label="Plain time off" onSubmit={() => {}}>
      <MultiDateInput
        bind={form.field('days', {
          rules: { required: 'Pick at least one day' },
        })}
        label="Days off"
        openOnFocus={false}
      />
      <FormSubmit>Request</FormSubmit>
    </Form>
  );
}
```

#### An Empty List

An empty list is `[]`, and a field the form holds as `undefined` or `null` shows no dates. Taking
out the last date in the calendar gets back to `[]`. For an optional field leave `min` off the
schema.

---

## Keyboard Navigation

### In the field

The field shows the dates and takes no typing, since a list of dates has no one format to type.

| Key                 | Action                                    |
| ------------------- | ----------------------------------------- |
| `↓` / `Alt+↓`       | Open the calendar                         |
| `Escape` / `Alt+↑`  | Close the calendar                        |
| `Tab` / `Shift+Tab` | Move to the launcher, or out of the field |

Focus arriving in the field opens the calendar too, unless you pass `openOnFocus={false}`.

### On the calendar

Movement is the same as on `DateInput`'s calendar.

| Key                   | Action                                             |
| --------------------- | -------------------------------------------------- |
| `Enter` / `Space`     | Add the focused day, or take it out if it's picked |
| `Escape` / `Alt+↑`    | Close the popover                                  |
| `←` / `→`             | Move focus by ±1 day                               |
| `↑` / `↓`             | Move focus by ±1 week                              |
| `PageUp` / `PageDown` | Move focus by ±1 month                             |
| `Shift+PageUp/Down`   | Move focus by ±1 year                              |
| `Home` / `End`        | Jump to the start / end of the week                |

The month grid, the quarter grid and the year list take the keys of [`DateInput`'s](./dateinput.md#on-the-month-grid-granularitymonth).

---

## Form Submission

Give it a `name` and a hidden input submits each date under it, so `FormData`'s `getAll` reads the list. They're there `inline` too. With nothing picked the form gets no entry, and a `disabled` field submits nothing, as with a native control. The visible input carries no name, so the text it shows never submits.

A day or a week submits as `YYYY-MM-DD`, the week as its first day, a month as `YYYY-MM`, a quarter as its first day and a year as `YYYY`.

`required` stops the form while nothing is picked, and the browser's message points at the field. An `inline` calendar has no field to check.

```tsx live
function DaysFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(data.getAll('days'), null, 2));
      }}
    >
      <MultiDateInput label="Days off" name="days" required />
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

- The field is a `role="combobox"` named by `label`, with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`. Its value is the list of dates as shown, so a screen reader reads every one, including those past the ellipsis.
- The field takes no typing, so it's a read-only `<input>`. With `required` it's a plain one that drops what's typed and has `aria-readonly="true"` instead, since browsers don't check a read-only input, and `inputmode="none"` keeps an on-screen keyboard away.
- The popover is a `role="dialog"` named "Choose dates" (`labels.chooseDates`), and so is the launcher. Opening it puts focus on the calendar's focused day, and closing it returns focus to the field.
- The grid is `aria-multiselectable`, and each picked day is `aria-selected`. The month grid, the quarter grid and the year list are too, at their granularities.
- A polite live region in the calendar says how many dates are picked ("Selected dates: 2", or "Selected dates: 2 / 3" with `maxSelected`) after each pick, and describes the grid, so moving into it reads the count.
- With `maxSelected` picked, the other days are `aria-disabled` rather than `disabled`, so the arrow keys still reach them and a screen reader hears why nothing happens on `Enter`.
- An `inline` calendar with a `label`, in a labeled `Field`, or with an `aria-label` or `aria-labelledby` of its own, is a `role="group"` with that name.
- `aria-invalid` and `aria-errormessage` go on the input, and the other attributes you pass on the container. Inline, where there is no input, they all go on the container.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors (Windows' contrast themes), bestax's styles draw the picked days in the system's highlight colors, and the disabled ones in the system's color for a disabled control.
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the field and the launcher. Pressing it puts focus on the field, so focus isn't lost as the button goes away.
- The `message` describes the field through `aria-describedby`, or the group when `inline`.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.
- Everything else is the calendar [`DateInput`](./dateinput.md#accessibility) uses.
- `presets` are a list named "Presets" (`labels.presets`), each one a `button`, so a screen reader says how many there are. The list comes before the calendar in the tab order, though opening the popover still puts focus on the calendar. A preset that can't be picked is `disabled`, and in forced colors it draws in the system's color for a disabled control.

---

## Related Components

- [DateInput](./dateinput.md) - A single date, week, month, quarter or year.
- [DateRangeInput](./daterangeinput.md) - A start and end date.
- [Calendar](./calendar.md) - The calendar on the page, with content in each day.
- [Field](../field.md) - Label, help text and layout for any input.

---

## Additional Resources

- [Storybook: MultiDateInput Stories](https://bestax.io/storybook/?path=/story/form-multidateinput)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bind`              | `FieldBinding<Date[] \| null \| undefined>`                                      | —                | Ties the dates to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds an array of `Date`s, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `clearable`         | `boolean`                                                                        | `false`          | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `[]`, closes the popover and puts focus on the field. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                                                                                                                             |
| `value`             | `Date[]`                                                                         | —                | The picked dates when you hold the state, in any order. `[]` is empty. A date given twice counts once. The calendar turns to a date you add later, or once the user has left the calendar if they're in it then.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `defaultValue`      | `Date[]`                                                                         | —                | The dates picked to begin with, when the field holds its own state. A reset of the control's form puts the list back to these, and calls `onChange` with it when that changes the list. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onChange`          | `(dates: Date[]) => void`                                                        | —                | Called with the whole new list after each pick, earliest first and each at local midnight. A pick of a date in the list takes it out.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `maxSelected`       | `number`                                                                         | —                | How many dates can be picked. Once that many are, the others show disabled and can't be picked, though the keys still move through them, until one is taken out. A `value` with more keeps them all. A picked date that `min`, `max` or a disabled-date prop rules out counts too, and can't be taken out here, so leave room for any your `value` starts with.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `granularity`       | `'day'` \| `'week'` \| `'month'` \| `'quarter'` \| `'year'`                      | `'day'`          | What the calendar shows and what a pick takes, as on `DateInput`: a day, a whole week, a month, a quarter or a year. The list holds the first day of each period, and for a week the day it starts on by `firstDayOfWeek`. `min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole periods, so one can be picked while any day in it can.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `format`            | `Intl.DateTimeFormatOptions` \| `string`                                         | `'YYYY-MM-DD'`   | How the field writes each date: a token string or `Intl.DateTimeFormat` options. Defaults to `'YYYY-MM-DD'`, or to `'YYYY-MM'` / `'YYYY-Q'` / `'YYYY'` when `granularity` is `'month'` / `'quarter'` / `'year'`, where `Q` writes the quarter with its letter, `Q3`, from `labels.quarter`. `labels.dateSeparator` goes between the dates, so change that too for a format that has commas of its own.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `min`               | `Date`                                                                           | —                | Earliest date that can be picked, whatever its time of day, so `new Date()` allows today. One before year 1, or none, counts as the start of year 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `max`               | `Date`                                                                           | —                | Latest date that can be picked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disabled`          | `boolean`                                                                        | `false`          | Disable the field, or an `inline` calendar's days and header buttons. The dates aren't submitted with a form then, `inline` or not.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `readOnly`          | `boolean`                                                                        | `false`          | Keep the popover closed, so the dates can be read but not changed. An `inline` calendar still moves through the dates by key and by its header, but a click, Enter or Space picks nothing. The dates still submit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `placeholder`       | `string`                                                                         | —                | What the field shows while nothing is picked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `openOnFocus`       | `boolean`                                                                        | `true`           | Open the popover when focus arrives in the field. Focus that a closing popover hands back to the field leaves it closed. With it off, the launcher or ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `closeOnSelect`     | `boolean`                                                                        | `false`          | Close the popover after each pick. Off by default, unlike on `DateInput`, so several dates can be picked in one go.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `presets`           | `PickerPreset<Date[]>[]`                                                         | —                | Ready-made lists of dates to pick from a list of buttons, such as "Every Monday this month". A click takes the place of what is picked rather than adding to it: it goes through `onChange` and follows `closeOnSelect`. `[]` clears the field. One with a date the calendar can't pick, or more than `maxSelected`, counted by period, is disabled. They sit in the popover, or beside an `inline` calendar, and above it on a narrow screen. Give `value` a function for dates that move, so they're worked out on the click.                                                                                                                                                                                                                                                                                        |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Bulma color modifier for the field, also carried by the calendar, where it colors the picked dates. Forced colors (Windows' contrast themes) replaces the fill, so there they are drawn in the system's highlight colors instead, whatever the color, which needs bestax's CSS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `shouldDisableDate` | `(d: Date) => boolean`                                                           | —                | Rules dates out, such as weekends. They show disabled and can't be picked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `unselectableDates` | `Date[]`                                                                         | —                | Dates that can't be picked, matched by calendar day. Merged with `shouldDisableDate`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labels`            | `PickerLabels`                                                                   | —                | Optional translatable string overrides. `chooseDates` names the launcher and the popover, `dateSeparator` goes between the dates in the field, and `selectedDates` goes before how many are picked, which a screen reader hears after each pick.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `name`              | `string`                                                                         | —                | Form field name. One hidden input per date submits it, all under this name, as `YYYY-MM-DD`, or as `YYYY-MM` / `YYYY` when `granularity` is `'month'` / `'year'`. Read them with `FormData`'s `getAll`. With nothing picked the form gets no entry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `form`              | `string`                                                                         | —                | Form id the field and its hidden inputs belong to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `required`          | `boolean`                                                                        | `false`          | A date is needed: the browser won't submit the form while none is picked, and points its message at the field. An `inline` calendar has no field, so it is not checked there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `label`             | `React.ReactNode`                                                                | —                | Field label (component auto-wraps in a `Field` if not already inside). Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In `inline` mode, where there's no input, it names the picker instead, which is then a `role="group"`, through `aria-labelledby`, unless `labelProps.htmlFor` wires it by hand. An `aria-label` or `aria-labelledby` you set names the picker over it, and an `aria-labelledby` key counts even when undefined. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Inline, that `Field`'s label names the picker's group whatever the `id`.                                   |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `horizontal`        | `boolean`                                                                        | `false`          | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `iconLeft`          | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconRight`         | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconRightName`     | `string`                                                                         | —                | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `iconLeftSize`      | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconRightSize`     | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `hasIconsLeft`      | `boolean`                                                                        | `false`          | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `hasIconsRight`     | `boolean`                                                                        | `false`          | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isLoading`         | `boolean`                                                                        | `false`          | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `isExpanded`        | `boolean`                                                                        | `false`          | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `controlSize`       | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `message`           | `React.ReactNode`                                                                | —                | Help or validation text under the input. It describes the input through `aria-describedby`; inline, with no input, it describes the picker's group when something names it. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `fieldClassName`    | `string`                                                                         | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `controlClassName`  | `string`                                                                         | —                | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onOpen`            | `() => void`                                                                     | —                | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onClose`           | `() => void`                                                                     | —                | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `locale`            | `string`                                                                         | —                | BCP-47 locale tag for day/month names, the digits the calendar numbers its days and years in, and Intl formatting. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the calendar numbers its days and years in plain digits. On a server render that locale is the server's, so an `inline` calendar rendered there names its days in the server's language and the browser's own render names them in the browser's: give it a locale, here or through a `LocaleProvider`, where the two can differ. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`. |
| `inline`            | `boolean`                                                                        | `false`          | Render the calendar inline (no popover). On a server-rendered page it marks today once the page hydrates, by the browser's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the browser's can read different months, so give it a date both render the same. Inline, the root is a `role="group"` when something names it: a labeled `Field` around it that isn't `grouped` or `hasAddons` and has no `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give it. The `message` of a wrapper around it describes it then.                                                                                                                                                                  |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`  | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                                                                             |
| `appendToBody`      | `boolean`                                                                        | `false`          | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `isRounded`         | `boolean`                                                                        | `false`          | Render the input with rounded corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `firstDayOfWeek`    | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                    | `0`              | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it is the first day of the week in the picker's locale, its own `locale` or else the provider's, such as Monday for `"de"`. Elsewhere, with no locale from either, or with seven `dayNames` of your own, it is Sunday: set it with `dayNames` to start the week on another day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `dayNames`          | `string[]`                                                                       | —                | Override the 7 day-name labels (in calendar order, post-rotation). They are shown exactly as given, from the first column, so they have to start on the day the week does. With them, an unset `firstDayOfWeek` stays Sunday even inside a `LocaleProvider`, so names written Sunday first keep matching their columns; to start on the locale's day, set `firstDayOfWeek` too and list the names from that day. They also name the columns for assistive technology. Without them each column is named by its full weekday in the picker's locale, which a server-rendered calendar adds once the page hydrates.                                                                                                                                                                                                      |
| `monthNames`        | `string[]`                                                                       | —                | Override the 12 month-name labels. With them the day grid's heading reads the name, a space and the year, whatever order the locale writes a month and its year in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `nearbyMonthDays`   | `boolean`                                                                        | `true`           | Show dimmed dates from adjacent months in the grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `weekNumbers`       | `boolean`                                                                        | `false`          | Add a column of week numbers before the day grid's days, at any granularity that shows it. A week that starts on Monday is numbered as ISO 8601 numbers it, where week 1 is the one holding 4 January, so the first days of January can fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons: at `'week'` granularity a week is picked by any of its days.                                                                                                                                                                                                                                                                                                                                                                                          |
| `iconLeftName`      | `string`                                                                         | `'calendar'`     | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `triggerIcon`       | `boolean`                                                                        | `true`           | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a `Control` it sits in shows its `isLoading` spinner, which shares that right edge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `triggerIconName`   | `string`                                                                         | `'chevron-down'` | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `className`         | `string`                                                                         | —                | Additional CSS classes for the root `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ref`               | `React.Ref<HTMLInputElement>`                                                    | —                | Forwarded to the `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onFocus`           | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `onBlur`            | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `...`               | All standard `<input>` attributes and Bulma helper props                         | —                | Helper props go on the root `.multidateinput` `<div>`, with `className` and the other attributes, except that the background helpers go on the `<input>`, and the text helpers on both, since Bulma's `.input` sets its own background and font. Inline they all go on the `<div>`. Among the other attributes, `aria-label`, `aria-labelledby` and `aria-describedby` go on the `<div>` too, so they don't name or describe the `<input>`. Name it with `MultiDateInput`'s `label`, with a labeled `Field` around it, or with an `id` and a `<label htmlFor>` of your own. See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                       |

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

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`MultiDateInput` registers these variables on its constituent elements, where the themed declarations live. A value set via `className`, the `style` prop, or any ancestor is only inherited and loses to the element's own declaration — override by targeting the declaring element in your CSS. See [Theme](../../helpers/theme.md).

| CSS Variable                                     | Sass Variable                             | Default                                                                                                                  |
| ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-dateinput-min-width`                    | `$dateinput-min-width`                    | `16rem`                                                                                                                  |
| `--bulma-dateinput-cell-size`                    | `$dateinput-cell-size`                    | `2.25rem`                                                                                                                |
| `--bulma-dateinput-cell-radius`                  | `$dateinput-cell-radius`                  | `var(--bulma-radius-small)`                                                                                              |
| `--bulma-dateinput-cell-color`                   | `$dateinput-cell-color`                   | `var(--bulma-text)`                                                                                                      |
| `--bulma-dateinput-cell-hover-bg`                | `$dateinput-cell-hover-bg`                | `hsla(0, 0%, 50%, 0.13)`                                                                                                 |
| `--bulma-dateinput-cell-selected-bg`             | `$dateinput-cell-selected-bg`             | `var(--bulma-primary)`                                                                                                   |
| `--bulma-dateinput-cell-selected-color`          | `$dateinput-cell-selected-color`          | `var(--bulma-primary-invert)`                                                                                            |
| `--bulma-dateinput-cell-today-color`             | `$dateinput-cell-today-color`             | `var(--bulma-primary-on-scheme)`                                                                                         |
| `--bulma-dateinput-focus-ring-color`             | `$dateinput-focus-ring-color`             | `var(--bulma-primary-on-scheme)`                                                                                         |
| `--bulma-dateinput-cell-disabled-color`          | `$dateinput-cell-disabled-color`          | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-dateinput-cell-other-month-color`       | `$dateinput-cell-other-month-color`       | `color-mix(in srgb, var(--bulma-text-weak), var(--bulma-text))`                                                          |
| `--bulma-dateinput-header-padding`               | `$dateinput-header-padding`               | `0.5rem 0`                                                                                                               |
| `--bulma-dateinput-day-name-color`               | `$dateinput-day-name-color`               | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-dateinput-day-name-size`                | `$dateinput-day-name-size`                | `var(--bulma-size-7)`                                                                                                    |
| `--bulma-dateinput-nav-button-size`              | `$dateinput-nav-button-size`              | `1.75rem`                                                                                                                |
| `--bulma-dateinput-cell-range-bg`                | `$dateinput-cell-range-bg`                | `color-mix(in srgb, var(--bulma-dateinput-cell-selected-bg) 18%, transparent)`                                           |
| `--bulma-dateinput-cell-range-preview-bg`        | `$dateinput-cell-range-preview-bg`        | `color-mix(in srgb, var(--bulma-dateinput-cell-selected-bg) 9%, transparent)`                                            |
| `--bulma-dateinput-cell-content-color`           | `$dateinput-cell-content-color`           | `color-mix(in srgb, var(--bulma-text-weak), var(--bulma-text))`                                                          |
| `--bulma-dateinput-cell-content-size`            | `$dateinput-cell-content-size`            | `var(--bulma-size-7)`                                                                                                    |
| `--bulma-dateinput-cell-content-loading-opacity` | `$dateinput-cell-content-loading-opacity` | `0.4`                                                                                                                    |
| `--bulma-dateinput-presets-gap`                  | `$dateinput-presets-gap`                  | `0.75rem`                                                                                                                |
| `--bulma-dateinput-preset-color`                 | `$dateinput-preset-color`                 | `var(--bulma-text)`                                                                                                      |
| `--bulma-dateinput-preset-hover-bg`              | `$dateinput-preset-hover-bg`              | `$dateinput-cell-hover-bg`                                                                                               |
| `--bulma-dateinput-preset-padding`               | `$dateinput-preset-padding`               | `0.375em 0.75em`                                                                                                         |
| `--bulma-dateinput-preset-radius`                | `$dateinput-preset-radius`                | `var(--bulma-radius-small)`                                                                                              |
| `--bulma-dateinput-preset-disabled-color`        | `$dateinput-preset-disabled-color`        | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-dateinput-preset-focus-ring-color`      | `$dateinput-preset-focus-ring-color`      | `var(--bulma-primary-on-scheme)`                                                                                         |
| `--bulma-picker-popover-z-index`                 | `$picker-popover-z-index`                 | `30`                                                                                                                     |
| `--bulma-picker-popover-background`              | `$picker-popover-background`              | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-picker-popover-radius`                  | `$picker-popover-radius`                  | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-picker-popover-shadow`                  | `$picker-popover-shadow`                  | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-picker-popover-border-color`            | `$picker-popover-border-color`            | `var(--bulma-border)`                                                                                                    |
| `--bulma-picker-popover-padding`                 | `$picker-popover-padding`                 | `0.75rem`                                                                                                                |
| `--bulma-picker-popover-offset`                  | `$picker-popover-offset`                  | `4px`                                                                                                                    |
| `--bulma-picker-popover-animation-duration`      | `$picker-popover-animation-duration`      | `0.15s`                                                                                                                  |
| `--bulma-picker-popover-months-max-width`        | `$picker-popover-months-max-width`        | `calc(100vw - 2rem)`                                                                                                     |
| `--bulma-input-h`                                | `$input-h`                                | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s`                                | `$input-s`                                | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l`                                | `$input-l`                                | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style`                     | `$input-border-style`                     | `solid`                                                                                                                  |
| `--bulma-input-border-width`                     | `$input-border-width`                     | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l`                         | `$input-border-l`                         | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-border-l-delta`                   | `$input-border-l-delta`                   | `0%`                                                                                                                     |
| `--bulma-input-border-color`                     | `$input-border-color`                     | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta`             | `$input-hover-border-l-delta`             | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta`            | `$input-active-border-l-delta`            | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h`                          | `$input-focus-h`                          | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s`                          | `$input-focus-s`                          | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l`                          | `$input-focus-l`                          | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size`                | `$input-focus-shadow-size`                | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha`               | `$input-focus-shadow-alpha`               | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l`                          | `$input-color-l`                          | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l`                     | `$input-background-l`                     | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta`               | `$input-background-l-delta`               | `0%`                                                                                                                     |
| `--bulma-input-height`                           | `$input-height`                           | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow`                           | `$input-shadow`                           | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color`                | `$input-placeholder-color`                | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color`                   | `$input-disabled-color`                   | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color`        | `$input-disabled-background-color`        | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color`            | `$input-disabled-border-color`            | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color`       | `$input-disabled-placeholder-color`       | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow`                            | `$input-arrow`                            | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color`                       | `$input-icon-color`                       | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color`                 | `$input-icon-hover-color`                 | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color`                 | `$input-icon-focus-color`                 | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius`                           | `$input-radius`                           | `var(--bulma-radius)`                                                                                                    |

<!-- /bestax:generated cssvars -->
