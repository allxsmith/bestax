---
title: DateRangeInput
sidebar_label: DateRangeInput
description: The `DateRangeInput` component is a form input for a start and end date, picked from one popover calendar or typed into two segmented inputs.
---

# DateRangeInput

## Overview

<!-- bestax:generated overview -->

The `DateRangeInput` component is a form input for a start and end date, picked from one popover calendar or typed into two segmented inputs.

<!-- /bestax:generated overview -->

It is built on the same calendar, popover and segmented typing as [`DateInput`](./dateinput.md), so a stay, a report period or a leave request needs no second input and no hand-rolled check that the end isn't before the start. The calendar picks the start and then the end, previewing the range as you move toward the end, and the range stays ordered whichever way it was entered. `min`, `max` and the disabled-date props apply to both ends, a range can't cross a disabled day unless you allow it, and the range submits with a form as two dates.

---

## Import

<!-- bestax:generated import -->

```tsx
import { DateRangeInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic DateRangeInput

Click either input to open the calendar, pick the first day, then the last. Hover a day, or move to it with the arrow keys, to preview the range before you pick it.

```tsx live
function example() {
  return <DateRangeInput label="Stay" placeholder="YYYY-MM-DD" />;
}
```

---

### Controlled

The value is a `[start, end]` pair, and either end can be `null`. The calendar reports a range once it has both ends. Typing reports each end as it changes, so a range typed halfway arrives as `[start, null]`.

```tsx live
import type { DateRangeValue } from '@allxsmith/bestax-bulma';

function ControlledRange() {
  const [range, setRange] = React.useState<DateRangeValue>([null, null]);
  const [start, end] = range;
  return (
    <Block>
      <DateRangeInput label="Report period" value={range} onChange={setRange} />
      <Paragraph>
        {start ? start.toDateString() : 'No start'} to{' '}
        {end ? end.toDateString() : 'no end'}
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

### Inline

Render the calendar on the page instead of in a popover. There are no inputs, and the form value still submits.

```tsx live
<DateRangeInput label="Stay" inline name="stay" />
```

On a server-rendered page, an inline calendar marks today once the page hydrates, by the reader's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the reader's can read different months, so give it a date both render the same.

---

### Several Months

`monthsToShow` sets months side by side, in the popover and inline, so a range that crosses a month's end shows both its ends. They wrap to a column where the width runs out. The previous button sits on the first month and the next button on the last, and both move every month by `monthsToShow`. The months start with the range's start as the first, or with an end that has no start as the last. A start typed into the field that isn't on show brings in months with it as the first, so the range runs on from it, and an end brings them in with it as the last. `min` and `max` win: the months stay inside them where they leave room for all of them.

```tsx live
<DateRangeInput label="Stay" monthsToShow={2} />
```

The popover takes the months' width rather than the field's, up to `--bulma-picker-popover-months-max-width`, the window's width less `2rem`, past which they wrap to a column. From a field far from the window's left edge it can reach past the right one: set `position="auto"`, which lines the popover up with the field's right edge when it doesn't fit to the right.

---

### Weeks, Months, Quarters and Years

Set `granularity` to `"week"`, `"month"`, `"quarter"` or `"year"` to pick a range of those instead of days, on the grid [`DateInput`](./dateinput.md#month-and-year-pickers) shows for each.

:::note The end is a first day too
Each end of the value is the **first day of its period**, the end's included. June to August 2026 is `[1 June 2026, 1 August 2026]`: the end is the first day of the last month, not 31 August. To filter by the range, take everything from the start up to, and not including, the first day of the period after the end, as below.
:::

```tsx live
import type { DateRangeValue } from '@allxsmith/bestax-bulma';

function ReportPeriod() {
  const [range, setRange] = React.useState<DateRangeValue>([null, null]);
  const [start, end] = range;
  // The first day after the last month, which the report stops short of.
  const until = end && new Date(end.getFullYear(), end.getMonth() + 1, 1);
  return (
    <Block>
      <DateRangeInput
        label="Report period"
        granularity="month"
        value={range}
        onChange={setRange}
        mobileNative={false}
      />
      <Paragraph>
        Value: {start ? start.toDateString() : 'no start'} to{' '}
        {end ? end.toDateString() : 'no end'}
      </Paragraph>
      <Paragraph>
        {start && until
          ? `Covers ${start.toDateString()} up to, not including, ${until.toDateString()}`
          : 'Pick two months.'}
      </Paragraph>
    </Block>
  );
}
```

A range can start and end in one period, and both its ends are then the same day. A week starts on `firstDayOfWeek`, and picking any of its days picks the week.

```tsx live
<DateRangeInput
  label="Sprints"
  granularity="week"
  firstDayOfWeek={1}
  weekNumbers
  inline
/>
```

`min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole periods: one can be an end while any day in it can, so a `min` of 15 June still allows June, and June's first day comes before that `min`. Only a period with every day disabled stands in a range's way, and `allowDisabledInRange` lets the range cross it.

The inputs read `YYYY-MM`, `YYYY-Q` or `YYYY` by default, and `YYYY-MM-DD` for a week's first day. A month, a quarter or a year types in segments, and a week takes a typed date as free text, read on `Enter` or as you leave the input, as the week holding it. `monthsToShow` works at `"week"` as it does over days, and the other grids show one panel.

---

### Week Numbers

`weekNumbers` adds a column of week numbers before the days of each month. A week that starts on Monday is numbered the ISO 8601 way, where week 1 is the one holding 4 January, and any other from the week holding 1 January.

```tsx live
<DateRangeInput
  label="Stay"
  inline
  weekNumbers
  firstDayOfWeek={1}
  defaultValue={[null, null]}
/>
```

---

### Min and Max

`min` and `max` bound both ends, in the calendar and as you type. `min` counts in whole days, so a `min` of `new Date()` lets a range start today.

```tsx live
function NextMonth() {
  const today = new Date();
  const inAMonth = new Date();
  inAMonth.setMonth(inAMonth.getMonth() + 1);
  return (
    <DateRangeInput label="Within the next month" min={today} max={inAMonth} />
  );
}
```

---

### Disabled Dates

`shouldDisableDate` and `unselectableDates` disable days for both ends. By default a range can't include a disabled day either. In the calendar, a pick that can't end the range starts a new one: a day before the start, or one past a disabled day. Typing refuses such an end, and a start typed past the end, or with a disabled day before it, clears the end.

`allowDisabledInRange` lets a range cross disabled days, for cases such as a stay over a night with no check-ins. Its ends still can't be disabled days.

```tsx live
function Weekdays() {
  const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
  return (
    <Block>
      <DateRangeInput label="Weekdays only" shouldDisableDate={weekend} />
      <DateRangeInput
        label="Over weekends"
        shouldDisableDate={weekend}
        allowDisabledInRange
      />
    </Block>
  );
}
```

---

### Presets

`presets` lists ready-made ranges beside the calendar, above it on a narrow screen. The `value` of each is a `[start, end]` pair, start first, and a click picks both ends in one `onChange` call and closes the popover, unless `closeOnSelect` is off. One with a single end, `[start, null]`, leaves the popover open for the other. `[null, null]` clears the field. With `granularity`, an end anywhere in a month, say, picks that month, and `onChange` gets each one's first day. A range the calendar couldn't pick, by `min`, `max` or a disabled day in it, is disabled.

Give `value` a function for a range that moves with the day. It runs again on the click.

```tsx live
import type { DateRangeValue } from '@allxsmith/bestax-bulma';

function ReportDates() {
  const lastDays = (count: number) => (): DateRangeValue => {
    const start = new Date();
    start.setDate(start.getDate() - count + 1);
    return [start, new Date()];
  };
  return (
    <DateRangeInput
      label="Report dates"
      mobileNative={false}
      presets={[
        { label: 'Last 7 days', value: lastDays(7) },
        { label: 'Last 30 days', value: lastDays(30) },
        { label: 'Any time', value: [null, null] },
      ]}
    />
  );
}
```

A phone's native inputs don't show the presets. Pass `mobileNative={false}`, as above, to have them there too.

---

### Typing the Dates

Each input has the segmented entry `DateInput` has. With `openOnFocus={false}` the inputs are for typing, `Tab` moves from the start input to the end input, and the launcher or `Alt+↓` opens the calendar; `Alt+↑` closes it. An empty end starts from the start date, so you only type what differs.

```tsx live
<DateRangeInput
  label="Type the dates"
  openOnFocus={false}
  placeholder="YYYY-MM-DD"
/>
```

---

### Format and Locale

`format`, `parse` and `locale` work as they do on `DateInput`, for both inputs, and a [`LocaleProvider`](../../helpers/localeprovider.md) around it sets the locale and first day of the week the same way. The `labels` keys `rangeStart` and `rangeEnd` name the inputs and the range's ends in the calendar, `rangePreviewEnd` describes the day a pending range would end on, `rangeSeparator` is the text between the inputs, and `chooseDateRange` names the launcher.

```tsx live
<DateRangeInput
  label="Séjour"
  locale="fr-FR"
  firstDayOfWeek={1}
  format="DD/MM/YYYY"
  labels={{
    rangeStart: 'Arrivée',
    rangeEnd: 'Départ',
    rangePreviewEnd: 'Choisir comme départ',
    rangeSeparator: 'au',
    chooseDateRange: 'Choisir les dates',
  }}
/>
```

---

### Mobile Native

With `mobileNative` (`'auto'` by default) a touch device with a small screen gets two native `<input type="date">`s. The end input's `min` follows the start, and a change is held to the same rules as typing. Pass `true` to force them, or `false` to keep the calendar.

At `granularity="month"` they're two `<input type="month">`s, and at `"week"` two `<input type="week">`s when the week starts on Monday, as that input's does, where the browser implements them. HTML has no quarter or year input, so those keep the calendar. Desktop Safari accepts the month type without drawing a month control, so `mobileNative={true}` there shows two plain text boxes.

```tsx live
<DateRangeInput label="Stay" mobileNative />
```

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value, one end of the range included. It empties both ends, calls `onChange` with `[null, null]`, closes the popover and puts focus on the start input, without opening the popover again under `openOnFocus`.

```tsx live
<DateRangeInput
  label="Stay"
  clearable
  defaultValue={[new Date(2026, 5, 12), new Date(2026, 5, 15)]}
/>
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. A phone's native input gets none either, since its own picker has a control that clears it: Reset on iOS, Clear in Chrome on Android. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. With both `editable={false}` and `popover={false}` nothing can fill it again, so there it doesn't. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Sizes and Colors

`size` and `color` style the field, and `color` also fills the range's ends in the calendar and tints the band between them.

```tsx live
<Block>
  <DateRangeInput label="Small" size="small" controlSize="small" />
  <DateRangeInput label="Success" color="success" />
  <DateRangeInput label="Large" size="large" controlSize="large" />
</Block>
```

---

### Context-Aware Rendering

Like the other form inputs, `DateRangeInput` renders its own `Field` and `Control` unless it is already inside one.

```tsx live
<Field label="Leave">
  <Control iconLeftName="calendar-alt">
    <DateRangeInput />
  </Control>
</Field>
```

Inside a `Control`, `DateRangeInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its default left icon is left out there too, without a warning, since you did not set it. An `inline` picker renders no `Control` anywhere, so these props do nothing on it inside a `Control` or out, and it warns about them too.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the two dates, validates them with a schema, and shows the field's error as the control's `color` and `message`.

The form holds `[start, end]`. Submit this one empty, then pick two days.

```tsx live
import { z } from 'zod';

function StayForm() {
  const schema = z.object({
    stay: z.tuple(
      [z.date('Pick the first night'), z.date('Pick the last night')],
      'Pick your nights'
    ),
  });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Booking"
      onSubmit={values =>
        setSaved(values.stay.map(day => day.toLocaleDateString()).join(' to '))
      }
    >
      <DateRangeInput
        bind={form.field('stay')}
        label="Stay"
        openOnFocus={false}
      />
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Booked ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

`openOnFocus={false}` is there for the error. A failed submit focuses the first invalid field, and
by default focus opens the popover, which covers the message under the input. With it off, the
launcher opens the popover, and the message stays in view.

The tuple takes three messages, and each has its moment. The last one is for a field with no pair at
all, which is how this form starts. The first two are for a pair with one date missing, which a
user can leave by typing only one. The error of either date shows on the control as a whole.

#### Checking the Range

The dates arrive in order, so a schema has only the rules of your own to check, such as a shortest
stay.

```tsx live
import { z } from 'zod';

function LongStayForm() {
  const day = 24 * 60 * 60 * 1000;
  const schema = z.object({
    stay: z
      .tuple(
        [z.date('Pick the first night'), z.date('Pick the last night')],
        'Pick your nights'
      )
      .refine(
        ([start, end]) =>
          Math.round((end.getTime() - start.getTime()) / day) >= 3,
        'Stay at least three nights'
      ),
  });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Long stay" onSubmit={() => {}}>
      <DateRangeInput
        bind={form.field('stay')}
        label="Stay"
        message="Three nights or more"
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}
```

A pick in the calendar reaches the form once both dates are picked, and typing reaches it one date at
a time.

#### Required With No Schema

`required` asks only that the field holds something, and `[null, null]` is something. In a form with
no schema, check both dates with `validate`.

```tsx live
function PlainStayForm() {
  const form = useForm<{ stay: [Date | null, Date | null] }>({
    defaultValues: { stay: [null, null] },
  });

  return (
    <Form form={form} aria-label="Plain booking" onSubmit={() => {}}>
      <DateRangeInput
        bind={form.field('stay', {
          rules: {
            validate: stay => (stay[0] && stay[1] ? true : 'Pick both dates'),
          },
        })}
        label="Stay"
        openOnFocus={false}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}
```

#### An Empty Range

An empty range is `[null, null]`, and a field the form holds as `undefined` or `null` shows as one.
For an optional range make both dates nullable,
`z.tuple([z.date().nullable(), z.date().nullable()])`, and start it at `[null, null]`. The text
fields have no way to go back to empty once a date is in them
([#2927](https://github.com/allxsmith/bestax/issues/2927)), so give the form a button that sets the
field to `[null, null]`.

---

## Keyboard Navigation

### On the inputs

Each input takes the keys of [`DateInput`'s segmented entry](./dateinput.md#on-the-input-segmented-entry), so `Alt+↓` opens the popover and `Alt+↑` closes it. Each takes a pasted date the way `DateInput` does. Moving between the inputs leaves the popover as it is; arriving in the field opens it under `openOnFocus`, and so does a click on either input.

### On the calendar

Movement is the same as on `DateInput`'s calendar. Picking takes two steps.

| Key                   | Action                                                                       |
| --------------------- | ---------------------------------------------------------------------------- |
| `Enter` / `Space`     | Set the start, then the end. A day that can't end the range starts a new one |
| `Escape`              | Take back a start picked in the calendar; with none, close the popover       |
| `Alt+↑`               | Close the popover                                                            |
| `←` / `→`             | Move focus by ±1 day, moving the preview with it                             |
| `↑` / `↓`             | Move focus by ±1 week                                                        |
| `PageUp` / `PageDown` | Move focus by ±1 month                                                       |
| `Shift+PageUp/Down`   | Move focus by ±1 year                                                        |
| `Home` / `End`        | Jump to the start / end of the week                                          |

With `monthsToShow`, the arrow keys cross from one month's grid into the next, and a key that takes focus past the months on show brings that month in: as the first month moving forward, and as the last moving back, as far as `min` and `max` leave room. A start picked in the calendar stays while you change month or year, so the end can be in another month. When the range has a start and no end, the calendar opens with that start already picked and the next pick sets the end. That start came from the value rather than from a pick, so `Escape` closes the popover.

The other grids that `granularity` shows move as [`DateInput`'s](./dateinput.md#on-the-month-grid-granularitymonth) do, and pick in the same two steps.

---

## Form Submission

Give it a `name` and two hidden inputs submit the range as `YYYY-MM-DD`, named `name[start]` and `name[end]`. They are there in every mode: popover, inline and native, and they submit even while the picker is `disabled`. Rails, PHP and `qs` read those names as a nested object, and `FormData` has them as two entries. `startName` and `endName` name either one yourself. The visible inputs carry no name, so the displayed text never submits.

At `granularity="month"` the two inputs submit `YYYY-MM`, and at `"year"` `YYYY`. A week or a quarter submits its first day as `YYYY-MM-DD`, the end's too, so read the end as the period it starts.

| Prop        | Description                                                                  |
| ----------- | ---------------------------------------------------------------------------- |
| `name`      | Names the hidden inputs `name[start]` and `name[end]`.                       |
| `startName` | Name of the hidden input carrying the start, in place of `name[start]`.      |
| `endName`   | Name of the hidden input carrying the end, in place of `name[end]`.          |
| `form`      | Id of the form the hidden inputs belong to.                                  |
| `required`  | Marks both visible inputs required. An inline calendar has no input to mark. |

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
      <DateRangeInput label="Stay" name="stay" required />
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

- The root is a `role="group"` named by `label` through `aria-labelledby`, since the label names two inputs rather than one. Inside a labeled `Field`, that `Field`'s label names the group the same way, whether the `Field` holds `DateRangeInput` or a `DateRangeInputBase` you composed in a `Control` yourself, `inline` or not. An `aria-label` or `aria-labelledby` you give the group wins over either label.
- Each input is a `role="combobox"` with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`, and its own name: "Start date" or "End date", from the `labels` keys `rangeStart` and `rangeEnd`. The separator between them is hidden from assistive technology.
- `aria-invalid` and `aria-errormessage` go on both inputs, marking the range as a whole, while the other attributes you pass go on the group, so a screen reader hears an input is invalid when it takes focus. An `inline` picker has no input, and they stay on its group.
- The popover is a `role="dialog"` named "Choose date range" (`labels.chooseDateRange`). Opening it puts focus on the calendar's focused day, and closing it returns focus to the input you were last in, or to the start input.
- With `monthsToShow`, each month is a grid of its own, named by its month and year, and the calendar keeps one tab stop across them.
- With `weekNumbers`, each week's row starts with a `role="rowheader"` named by the `week` label and its number ("Week 51"), and the column has a `role="columnheader"` named by that label. The numbers aren't buttons and take no focus. A week with no day on show has no number.
- A day the grid leaves blank, a nearby month's day with `nearbyMonthDays` off or one whose month is on show beside it, draws nothing. A week left with no day on show keeps its place, so the grid keeps its height and months side by side line up, and is hidden from assistive technology rather than read as an empty row. A blank day is still a cell of its week, an empty one with no name, so the days after it keep their weekday's column.
- The day grid is `aria-multiselectable`, and its days sit in a `role="row"` per week. Every day of the range is `aria-selected`, both ends included. While the end is still being picked, only the start is: the preview is not a selection.
- In forced colors (Windows' contrast themes), the fill and the band that mark the range are replaced, so bestax's styles draw every day of a picked range, both ends included, and the year the header's year list is on, in the system's highlight colors there, or in the system's color for a disabled control when it's disabled. While the end is still being picked, only the start is filled, and the day the range would end on keeps its dashed edge.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors, a disabled day, month or year, a disabled month or arrow button in the header, and a disabled launcher draw in the system's color for a disabled control, at full strength rather than faded.
- In forced colors, while an input that can't be typed in, with `readOnly` or `editable={false}`, is focused, the field around the two inputs draws an outline in Bulma's focus style and width, painted in a system color, since the field's focus ring is a shadow, which doesn't show there.
- A `disabled` inline calendar puts `aria-disabled="true"` on its grid and disables every button in it. A `readOnly` one puts `aria-readonly="true"` there instead, keeps its tab stop and keys, and picks nothing.
- The month and quarter grids `granularity` shows are `aria-multiselectable` in the same way, and so is the year list, a `role="listbox"`. At `"week"` every day of the picked weeks is `aria-selected`, and every day of the first and last week says which end it is, since focus can be on any of them.
- The start and end days are described as "Start date" and "End date", so moving onto either says which it is. At a coarser `granularity` the cells for the first and last period are, and `labels.rangeStart` and `labels.rangeEnd` change the words. While the end is still being picked, the day the range would end on is described as "Choose as end date" (`labels.rangePreviewEnd`).
- A polite live region in the calendar states the range in words, such as "Start date: June 10, 2024, End date: June 13, 2024", and announces each pick. It names a month, a quarter or a year as the grid does ("June 2026", "Q3 2026"), and a week by its number and first day. The grid points at it too, so moving into the grid reads the current range.
- Everything else is the calendar `DateInput` uses: a roving `tabindex`, weekday column headers named in full (or by your `dayNames`), `aria-disabled` on disabled days, `aria-current="date"` on today, and focus back on the grid as the year list closes.
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the end input and the launcher. Pressing it puts focus on the start input, so focus isn't lost as the button goes away.
- On a right-to-left page the launcher sits at the end of the line and the calendar icon at the start, and the previous-month chevron points right.
- A panel that would run past the left or right edge of the screen, as on a phone with the
  field mid-row, keeps its corner and moves sideways just far enough to fit, or, wider than
  the screen, to the edge its text starts from.
- The `message` describes the group through `aria-describedby`, after any ids you pass there, as the label names it.
- **Errors:** with a `message`, `color="danger"` marks both inputs `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.
- `presets` are a list named "Presets" (`labels.presets`), each one a `button`, so a screen reader says how many there are. The list comes before the calendar in the tab order, though opening the popover still puts focus on the calendar. A preset that can't be picked is `disabled`, and in forced colors it draws in the system's color for a disabled control.

---

## Related Components

- [DateInput](./dateinput.md) - A single date, month or year.
- [MultiDateInput](./multidateinput.md) - Several dates that don't run together.
- [DateTimeInput](./datetimeinput.md) - A date and a time of day.
- [Field](../field.md) - Label, help text and layout for any input.

---

## Additional Resources

- [Storybook: DateRangeInput Stories](https://bestax.io/storybook/?path=/story/form-daterangeinput)

---

## Props

<!-- bestax:generated props -->

| Prop                   | Type                                                                             | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                | `React.ReactNode`                                                                | —                | Field label naming the whole range. Associated through `aria-labelledby` on the `role="group"` root, since it names two inputs rather than one; uses your `labelProps.id` when provided, otherwise a generated one. Each input keeps its own name, "Start date" or "End date" (`labels.rangeStart` / `labels.rangeEnd`). Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `labelSize`            | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labelProps`           | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                | Props for the label element. An `htmlFor` here is dropped, since the label names the group rather than one input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `horizontal`           | `boolean`                                                                        | `false`          | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `iconLeft`             | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the field in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `iconRight`            | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the field in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `iconRightName`        | `string`                                                                         | —                | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeftSize`         | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `iconRightSize`        | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `hasIconsLeft`         | `boolean`                                                                        | `false`          | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasIconsRight`        | `boolean`                                                                        | `false`          | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isLoading`            | `boolean`                                                                        | `false`          | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `triggerIcon`          | `boolean`                                                                        | `true`           | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a spinner shows at the same right edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isExpanded`           | `boolean`                                                                        | `false`          | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `controlSize`          | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`              | `React.ReactNode`                                                                | —                | Help or validation text under the field. It describes the group through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so both inputs are also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `messageColor`         | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fieldClassName`       | `string`                                                                         | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `controlClassName`     | `string`                                                                         | —                | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `bind`                 | `FieldBinding<DateRangeValue \| null \| undefined>`                              | —                | Ties the range to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `[start, end]` pair, each a `Date` or `null`, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `value`                | `DateRangeValue`                                                                 | —                | Controlled range, start first. Either end may be `null`, and `[null, null]` is empty. With `granularity`, an end anywhere in a week, month, quarter or year reads as that period. A typed change you turn down, by leaving `value` as it was, stays on show while the user is in that input, and the input shows its end of `value` again once they leave it. Moving to the other input counts as leaving it, though that isn't a blur of the range. When focus leaves the range from an input, the text is put right after `onBlur` has run, so the input still holds the typed text in a blur handler. Go by the `value` you hold there. The calendar turns to an end of the range you set later, or once the user has left the calendar if they're in it then.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `defaultValue`         | `DateRangeValue`                                                                 | —                | Initial range for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onChange`             | `(range: DateRangeValue) => void`                                                | —                | Fired when the range changes, with the start first. Typing commits one end at a time, so a range half typed arrives as `[start, null]`. The calendar commits only a finished range: its first pick marks the start inside the calendar and its second commits both ends in one call. The range stays ordered, so the end is never before the start. With `granularity`, each end is the first day of its period, the end's too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onOpen`               | `() => void`                                                                     | —                | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onClose`              | `() => void`                                                                     | —                | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `min`                  | `Date`                                                                           | —                | Earliest selectable date, for either end. Its time of day doesn't count, so `min={new Date()}` allows today, which commits as today at midnight. A `min` before year 1 is raised to 1 January of year 1, where the range starts without one too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `max`                  | `Date`                                                                           | —                | Latest selectable date, for either end.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `disabled`             | `boolean`                                                                        | `false`          | Disable both inputs and the launcher, or an `inline` calendar's days and header buttons. The hidden inputs still submit the range, in every mode, where a disabled input submits nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `readOnly`             | `boolean`                                                                        | `false`          | Make both inputs read-only and keep the popover closed. An `inline` calendar still moves through the dates by key and by its header, but a click, Enter or Space picks nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `placeholder`          | `string`                                                                         | —                | Placeholder text, shown in both inputs while they are empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `granularity`          | `'day'` \| `'week'` \| `'month'` \| `'quarter'` \| `'year'`                      | `'day'`          | What each end of the range is: a day, a `'week'`, a `'month'`, a `'quarter'` or a `'year'`, picked on the grid `DateInput` shows for it. **Each end of the value is the first day of its period, at local midnight, and that goes for the end too.** June to August 2026 is `[new Date(2026, 5, 1), new Date(2026, 7, 1)]`, so the end is 1 August, the first day of the last month, not 31 August, the range's last day. To filter by the range, take everything before the period after the end. A range can start and end in one period, and its two ends are then the same day. A week starts on `firstDayOfWeek`. `min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole periods: one can be an end while any day in it can, so a `min` of 15 June still allows June, whose first day is earlier than that `min`, and only a period with every day disabled stands in a range's way. The default `format` follows the granularity, as `DateInput`'s does, and typing skips any finer part of a custom one. A week is written as its first day, and its inputs take a typed date as free text, read on Enter or as the input is left, as the week holding that date. `monthsToShow`, `weekNumbers` and the other day-grid props work at `'day'` and `'week'`, and the other grids show one panel. |
| `format`               | `Intl.DateTimeFormatOptions` \| `string`                                         | `'YYYY-MM-DD'`   | Token format string or `Intl.DateTimeFormat` options, used by both inputs. Defaults to `'YYYY-MM-DD'`, or to `'YYYY-MM'` / `'YYYY-Q'` / `'YYYY'` when `granularity` is `'month'` / `'quarter'` / `'year'`. At `'quarter'` the `Q` token writes the quarter with its letter, `Q3`, the `quarter` label, and at any other granularity `Q` is the letter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `parse`                | `(s: string) => Date \| null`                                                    | —                | Custom parser (use when `format` is `Intl.DateTimeFormatOptions`). Enter and leaving an input call it only if the user changed its text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `locale`               | `string`                                                                         | —                | BCP-47 locale tag for day/month names, the digits the calendar numbers its days and years in, and Intl formatting. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the calendar numbers its days and years in plain digits. On a server render that locale is the server's, so an `inline` calendar rendered there names its days in the server's language and the browser's own render names them in the browser's: give it a locale, here or through a `LocaleProvider`, where the two can differ. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `inline`               | `boolean`                                                                        | `false`          | Render the calendar inline, with no inputs and no popover. The hidden form inputs still carry the range. On a server-rendered page it marks today once the page hydrates, by the browser's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the browser's can read different months, so give it a date both render the same.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `mobileNative`         | `boolean` \| `'auto'`                                                            | `'auto'`         | Use two native `<input type="date">`s on coarse-pointer, small-viewport devices (`'auto'`), always (`true`) or never (`false`). The end input's `min` follows the start, and a change goes through the same rules as typing. At `granularity="month"` they're `<input type="month">`s, and at `"week"`, when the week starts on Monday, `<input type="week">`s, where the browser implements them. Elsewhere, and at `"quarter"` and `"year"`, which HTML has no input for, the picker renders its own calendar. Desktop Safari accepts the month type but draws no month control, so forcing `true` there shows two plain text boxes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `editable`             | `boolean`                                                                        | `true`           | Allow segmented keyboard typing in both inputs. `false` makes the field picker-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `popover`              | `boolean`                                                                        | `true`           | Whether the calendar popover exists. `false` makes the field input-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `openOnFocus`          | `boolean`                                                                        | `true`           | Open the popover when focus arrives in the field. Moving focus between the two inputs, or back from the launcher, leaves it closed, and so does the focus a closing popover hands back. A click on either input opens it. With it off, the launcher or Alt+ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `closeOnSelect`        | `boolean`                                                                        | `true`           | Close the popover once the range is picked. The first pick, which only marks the start, never closes it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `presets`              | `PickerPreset<DateRangeValue>[]`                                                 | —                | Ready-made ranges to pick from a list of buttons, such as "This week". The `value` of each is a `[start, end]` pair, start first. They sit in the popover, or beside an `inline` calendar, and above it on a narrow screen, so native inputs (`mobileNative`) have none. A click picks both ends at once: it goes through `onChange` and follows `closeOnSelect`. One with a single end leaves the popover open for the other. `[null, null]` clears the field. With `granularity`, an end anywhere in a period picks that period. One the calendar can't pick, with an end outside `min` and `max` or a disabled day the range can't include, is disabled. Give `value` a function for a range that moves, so it's worked out on the click.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `position`             | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`  | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `appendToBody`         | `boolean`                                                                        | `false`          | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `color`                | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Bulma color modifier for the field, also carried by the calendar, where it colors the range's ends and the band between them. Forced colors (Windows' contrast themes) replaces both, so there every day of a picked range is drawn in the system's highlight colors instead, whatever the color, which needs bestax's CSS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `size`                 | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isRounded`            | `boolean`                                                                        | `false`          | Render the field with rounded corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `shouldDisableDate`    | `(d: Date) => boolean`                                                           | —                | Predicate to disable specific dates (e.g. weekends). A disabled day can be neither end, typing rejects it, and a range can't include one unless `allowDisabledInRange` is set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `unselectableDates`    | `Date[]`                                                                         | —                | Convenience array of disabled dates; merged with `shouldDisableDate`. Matched by calendar day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `allowDisabledInRange` | `boolean`                                                                        | `false`          | Let a range include days that `shouldDisableDate` or `unselectableDates` disable, such as a stay over a night with no check-ins. Its ends still can't be such days. Off, a pick in the calendar past a disabled day starts a new range there, typing refuses an end past one, and a start typed with one before the end clears the end. Finding one walks the days between, so off, a span too long to walk is refused as well. At a coarser `granularity` it's the periods with every day disabled that count.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `firstDayOfWeek`       | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                    | `0`              | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it is the first day of the week in the picker's locale, its own `locale` or else the provider's, such as Monday for `"de"`. Elsewhere, with no locale from either, or with seven `dayNames` of your own, it is Sunday: set it with `dayNames` to start the week on another day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `dayNames`             | `string[]`                                                                       | —                | Override the 7 day-name labels (in calendar order, post-rotation). They are shown exactly as given, from the first column, so they have to start on the day the week does. With them, an unset `firstDayOfWeek` stays Sunday even inside a `LocaleProvider`, so names written Sunday first keep matching their columns; to start on the locale's day, set `firstDayOfWeek` too and list the names from that day. They also name the columns for assistive technology. Without them each column is named by its full weekday in the picker's locale, which a server-rendered calendar adds once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `monthNames`           | `string[]`                                                                       | —                | Override the 12 month-name labels. With them the day grid's heading reads the name, a space and the year, whatever order the locale writes a month and its year in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `nearbyMonthDays`      | `boolean`                                                                        | `true`           | Show dimmed dates from adjacent months in the grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `weekNumbers`          | `boolean`                                                                        | `false`          | Add a column of week numbers before the days. A week that starts on Monday is numbered as ISO 8601 numbers it, where week 1 is the one holding 4 January, so the first days of January can fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `monthsToShow`         | `number`                                                                         | `1`              | How many months the calendar shows side by side, in the popover and `inline`, so a range that crosses a month's end shows both its ends. They wrap to a column where the width runs out, one previous and next pair moves them all by this many, and the arrow keys cross from one month into the next. They start with the range's start as the first month, or an end with no start as the last, and a start typed into the field that isn't on show brings in months with it as the first, an end with it as the last. The month, quarter and year grids show one panel whatever it is. `min` and `max` win: the months stay inside them where they leave room for all of them. The popover takes the months' width rather than the field's, up to the window's width less 2rem, so from a field far from the window's left edge it can reach past the right one: set `position="auto"`, which lines the popover up with the field's right edge when it doesn't fit to the right.                                                                                                                                                                                                                                                                                                                                 |
| `iconLeftName`         | `string`                                                                         | `'calendar'`     | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `clearable`            | `boolean`                                                                        | `false`          | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `[null, null]`, closes the popover and puts focus on the start input. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`, and a native mobile input gets none. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `triggerIconName`      | `string`                                                                         | `'chevron-down'` | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `labels`               | `PickerLabels`                                                                   | —                | Optional translatable string overrides. `rangeStart` and `rangeEnd` name the two inputs and the range's ends in the calendar, `rangePreviewEnd` describes the day a pending range would end on, `rangeSeparator` sits between the inputs, and `chooseDateRange` names the launcher and the popover.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `name`                 | `string`                                                                         | —                | Form field name. Two hidden inputs submit the range as `YYYY-MM-DD`, named `name[start]` and `name[end]`, in every mode. At `granularity="month"` they submit `YYYY-MM` and at `"year"` `YYYY`, as an inline `DateInput` does, and a week or a quarter submits its first day. The visible inputs carry no name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `startName`            | `string`                                                                         | —                | Name of the hidden input carrying the start, in place of `name[start]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `endName`              | `string`                                                                         | —                | Name of the hidden input carrying the end, in place of `name[end]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `form`                 | `string`                                                                         | —                | Form id the hidden inputs belong to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `required`             | `boolean`                                                                        | `false`          | Mark both visible inputs required, so a form won't submit with either end empty. An `inline` calendar has no visible input, so it is not checked there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `id`                   | `React.HTMLAttributes<HTMLElement>['id']`                                        | —                | Id of the start input. The end input takes `${id}-end`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `className`            | `string`                                                                         | —                | Additional CSS classes for the root, the `role="group"` that holds the two inputs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `ref`                  | `React.Ref<HTMLInputElement>`                                                    | —                | Forwarded to the start `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onFocus`              | `React.FocusEventHandler<HTMLDivElement>`                                        | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: both inputs, the button and the popover, or the inline calendar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onBlur`               | `React.FocusEventHandler<HTMLDivElement>`                                        | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: both inputs, the button and the popover, or the inline calendar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `...`                  | All standard `<div>` attributes and Bulma helper props                           | —                | Helper props go on the root `.daterangeinput` `<div>`, with `className` and the other attributes, except that the background helpers go on the `.input` `<div>` that draws the field around the two `<input>`s, since Bulma's `.input` sets its own background. The text helpers go on the root and on both `<input>`s too, which take no alignment or case from around them. Inline they all go on the root. See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**Types:**

- `DateRangeValue`: `[Date | null, Date | null]` — A range of days, start first. Either end may be `null` while the range is half filled, and `[null, null]` is empty. A picker whose `granularity` is a week, month, quarter or year gives each end as the first day of its period, the end's too, so the range runs on to the end of that last period.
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

`DateRangeInput` registers these variables on its own `.daterangeinput` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

| CSS Variable                                       | Sass Variable                             | Default                                                                                                                  |
| -------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-calendar-months-gap`                      | `$calendar-months-gap`                    | `var(--bulma-block-spacing)`                                                                                             |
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
| `--bulma-daterangeinput-gap`                       | `$daterangeinput-gap`                     | `0.5em`                                                                                                                  |
| `--bulma-daterangeinput-separator-color`           | `$daterangeinput-separator-color`         | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-picker-popover-z-index` ‡                 | `$picker-popover-z-index`                 | `30`                                                                                                                     |
| `--bulma-picker-popover-background` ‡              | `$picker-popover-background`              | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-picker-popover-radius` ‡                  | `$picker-popover-radius`                  | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-picker-popover-shadow` ‡                  | `$picker-popover-shadow`                  | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-picker-popover-border-color` ‡            | `$picker-popover-border-color`            | `var(--bulma-border)`                                                                                                    |
| `--bulma-picker-popover-padding` ‡                 | `$picker-popover-padding`                 | `0.75rem`                                                                                                                |
| `--bulma-picker-popover-offset` ‡                  | `$picker-popover-offset`                  | `4px`                                                                                                                    |
| `--bulma-picker-popover-animation-duration` ‡      | `$picker-popover-animation-duration`      | `0.15s`                                                                                                                  |
| `--bulma-picker-popover-months-max-width` ‡        | `$picker-popover-months-max-width`        | `calc(100vw - 2rem)`                                                                                                     |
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
