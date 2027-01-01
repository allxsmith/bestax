---
title: DateTimeInput
sidebar_label: DateTimeInput
description: The `DateTimeInput` combines a calendar and a time **wheel spinner** in a single popover — an iOS-style layout.
---

# DateTimeInput

## Overview

<!-- bestax:generated overview -->

The `DateTimeInput` combines a calendar and a time **wheel spinner** in a single popover — an iOS-style layout.

<!-- /bestax:generated overview -->

The popover opens to the **calendar** with an iOS-style footer: the selected **time** as a tappable value, a **Reset** button (reverts your edits to the value the popover opened with), and a circular **✓** confirm button. **Clicking the time floats the wheel spinner over the calendar** (hours, minutes, and optionally seconds — the same wheels the `TimeInput` uses), so the popover never grows or scrolls; clicking the time again, clicking outside the wheel card, or pressing `Escape` hides it. It supports the full prop surface of both `DateInput` and `TimeInput`, plus a native `<input type="datetime-local">` fallback for touch devices. A launcher at the end of the line opens the popover, and the calendar icon sits at the start. On a left-to-right page that is the right and the left. You can type directly in the field with segmented keyboard entry. The time wheels stay left to right.

---

## Import

<!-- bestax:generated import -->

```tsx
import { DateTimeInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic DateTimeInput

The popover opens to the calendar with an iOS-style footer — the selected time, a **Reset** button, and a circular **✓** to confirm. Click the time value to float the wheel spinner over the calendar.

```tsx live
<DateTimeInput label="Appointment" placeholder="YYYY-MM-DD HH:MM" />
```

**Typing-first** — the same example with `openOnFocus={false}`: focusing or clicking the field lets you type; open the popover with the launcher icon (or press `Alt+↓`).

```tsx live
<DateTimeInput
  label="Appointment"
  placeholder="YYYY-MM-DD HH:MM"
  openOnFocus={false}
/>
```

---

### Controlled

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(new Date());
  return (
    <Block>
      <DateTimeInput label="Meeting" value={v} onChange={setV} />
      <Paragraph mt="2">Selected: {v ? v.toString() : '—'}</Paragraph>
    </Block>
  );
}
```

**Typing-first** — the same controlled example with `openOnFocus={false}` added: click in and type freely, and reach for the launcher icon (or `Alt+↓`) when you want the popover.

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(new Date());
  return (
    <Block>
      <DateTimeInput
        label="Meeting"
        value={v}
        onChange={setV}
        openOnFocus={false}
      />
      <Paragraph mt="2">Selected: {v ? v.toString() : '—'}</Paragraph>
    </Block>
  );
}
```

A `value` you set after the picker mounts, such as a date loaded from a server, turns the calendar to its month. So does a form reset that puts a date back. The month doesn't move under someone using the calendar: a popover turns once it closes, and an inline calendar once focus leaves it, unless they've picked another date by then. Safari gives a clicked button no focus, so there an inline calendar can turn while someone pages it with a mouse. Clearing the value leaves the calendar on its month.

---

### 12-hour Format

```tsx live
<DateTimeInput
  label="12-hour"
  hourFormat="12"
  defaultValue={new Date()}
  mobileNative={false}
/>
```

:::note Forced to the custom popover
The OS-native pickers use the device clock setting, so `hourFormat` is ignored there. This example forces `mobileNative={false}` so the 12-hour format shows on touch devices too.
:::

**Typing-first** — the same 12-hour field with `openOnFocus={false}`: type across the segments (press `a` / `p` on the trailing meridiem) and open the popover with the launcher icon or `Alt+↓`.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="12-hour entry"
      hourFormat="12"
      defaultValue={new Date(2024, 5, 7, 13, 45)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### With Seconds

```tsx live
<DateTimeInput
  label="With seconds"
  enableSeconds
  defaultValue={new Date()}
  mobileNative={false}
/>
```

:::caution iOS Safari has no seconds wheel (Android Chrome shows one with caveats)
This example forces `mobileNative={false}` so the seconds wheel shows on every device.
**Android Chrome** generally renders a seconds component in its native datetime-local picker when `step < 60` (with [some long-standing quirks](https://bugs.chromium.org/p/chromium/issues/detail?id=461718) — exact seconds-spinner behavior varies by Android version). **iOS Safari** has no seconds wheel under any circumstances. If you need a guaranteed seconds wheel, pass `mobileNative={false}` to force the custom wheel popover. See [Mobile Native](#mobile-native) below for the full iOS-vs-Android picker support matrix.
:::

**Typing-first** — the same seconds-enabled field with `openOnFocus={false}`: the typed walk gains a seconds segment (year → month → day → hours → minutes → seconds), and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="With a seconds segment"
      enableSeconds
      defaultValue={new Date(2024, 5, 7, 13, 45, 30)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### 12-hour with Seconds

Combine `hourFormat="12"` with `enableSeconds` for an `hh:mm:ss A` field — the wheel gains hours, minutes, seconds, and AM/PM columns.

```tsx live
<DateTimeInput
  label="12-hour with seconds"
  hourFormat="12"
  enableSeconds
  defaultValue={new Date()}
  mobileNative={false}
/>
```

:::note Forced to the custom popover
The OS-native pickers honor neither half: `hourFormat` follows the device clock setting, and iOS Safari has no seconds wheel at all. This example forces `mobileNative={false}` so the 12-hour seconds wheel shows on every device.
:::

**Typing-first** — the full segment set with `openOnFocus={false}`: type through date, `hh`, `mm`, `ss`, set the trailing meridiem with `a` / `p`, and open the popover via the launcher icon or `Alt+↓`.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="12-hour with seconds and AM/PM"
      hourFormat="12"
      enableSeconds
      defaultValue={new Date(2024, 5, 7, 13, 45, 30)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Formats

The `format` prop takes a token string or `Intl.DateTimeFormatOptions` spanning the whole date-time. Padded token formats keep the field segmented-typeable; `Intl` formats are display-only unless you add a custom `parse`.

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput
    label="YYYY-MM-DD HH:mm (default)"
    defaultValue={new Date(2026, 4, 30, 13, 45)}
    mobileNative={false}
  />
  <DateTimeInput
    label="MM/DD/YYYY hh:mm A"
    format="MM/DD/YYYY hh:mm A"
    defaultValue={new Date(2026, 4, 30, 13, 45)}
    mobileNative={false}
  />
  <DateTimeInput
    label="DD.MM.YYYY HH:mm"
    format="DD.MM.YYYY HH:mm"
    defaultValue={new Date(2026, 4, 30, 13, 45)}
    mobileNative={false}
  />
  <DateTimeInput
    label="Intl — display only"
    format={{ dateStyle: 'medium', timeStyle: 'short' }}
    editable={false}
    defaultValue={new Date(2026, 4, 30, 13, 45)}
    mobileNative={false}
  />
</Block>
```

:::note Forced to the custom popover
`format` is ignored by the OS-native pickers (they use the device locale), so these examples set `mobileNative={false}` to show the formats on touch devices too.
:::

**Typing-first** — a custom `DD.MM.YYYY HH:mm` format with `openOnFocus={false}`: segments follow the format order (day first) and typing `.`, space, or `:` jumps the separators — so `25.12.2026 09:30` flows straight through — with the launcher icon (or `Alt+↓`) opening the popover.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="DD.MM.YYYY HH:mm with dot separators"
      format="DD.MM.YYYY HH:mm"
      defaultValue={new Date(2024, 5, 7, 13, 45)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Launcher Icon

A clickable launcher sits on the **right** and toggles the popover — handy for input-mode (`openOnFocus={false}`) where you type the value and click the icon to open the picker. Override its glyph with `triggerIconName`, or hide it with `triggerIcon={false}` (the popover still opens on focus / click). The decorative **left** icon is independent: it shows by default, takes its glyph from `iconLeftName`, and is hidden with `iconLeftName=""`.

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput label="Default (left icon + right launcher)" />
  <DateTimeInput
    label="Custom launcher glyph"
    triggerIconName="calendar-check"
  />
  <DateTimeInput label="No launcher" triggerIcon={false} />
  <DateTimeInput label="Left icon hidden" iconLeftName="" />
</Block>
```

**Typing-first** — the same group with `openOnFocus={false}` on every instance, so clicking a field just lets you type and the launcher icon opens the popover; note the `triggerIcon={false}` instance has no launcher, leaving its popover keyboard-only via `Alt+↓`.

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput
    label="Default (left icon + right launcher)"
    openOnFocus={false}
  />
  <DateTimeInput
    label="Custom launcher glyph"
    triggerIconName="calendar-check"
    openOnFocus={false}
  />
  <DateTimeInput
    label="No launcher (popover via Alt+↓ only)"
    triggerIcon={false}
    openOnFocus={false}
  />
  <DateTimeInput label="Left icon hidden" iconLeftName="" openOnFocus={false} />
</Block>
```

The launcher gives way to a loading spinner at the same right edge, whether the `DateTimeInput`'s own `isLoading` draws it or a `Control` it sits in does. Inside your own `Control`, set `isLoading` on that `Control`: the `DateTimeInput` renders no `Control` of its own there, so its `isLoading` draws nothing and warns in development.

```tsx live
<Field label="When">
  <Control iconLeftName="calendar-alt" isLoading>
    <DateTimeInput placeholder="YYYY-MM-DD HH:MM" />
  </Control>
</Field>
```

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value. It empties the picker, calls `onChange` with `null`, closes the popover and puts focus on the field, without opening the popover again under `openOnFocus`.

```tsx live
<DateTimeInput
  label="Reminder"
  clearable
  defaultValue={new Date(2026, 5, 12, 9, 0)}
/>
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. A phone's native input gets none either, since its own picker has a control that clears it: Reset on iOS, Clear in Chrome on Android. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. With both `editable={false}` and `popover={false}` nothing can fill it again, so there it doesn't. Once it's empty its calendar goes back to today's month, as an empty picker opens. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Min and Max

Bounds apply to the combined date-time. The calendar allows the day `min` falls on, and picking it at a time before `min` takes `min`'s time instead, so with `min={new Date()}` an empty field picks today at the time `min` was made. Nothing before year 1 is in range, as HTML's datetime-local input holds no earlier year: without a `min` the year list stops there, and a `min` before it counts as midnight on 1 January of year 1.

```tsx live
function example() {
  const today = new Date();
  const min = new Date(today);
  min.setHours(9, 0, 0, 0);
  const max = new Date(today);
  max.setHours(17, 0, 0, 0);
  return <DateTimeInput label="Office hours today" min={min} max={max} />;
}
```

:::note iOS native does not enforce `min`/`max` in the picker
On iOS Safari the picker UI lets the user pick any value; `min`/`max` only fire at form-submission validation ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open). Pass `mobileNative={false}` for iOS-side enforcement. Android Chrome's native picker does honor them.
:::

**Typing-first** — the same bounds with `openOnFocus={false}`: keystrokes and `↑` / `↓` arrows never produce a value outside `min`/`max`, and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  const now = new Date();
  const min = new Date(now);
  min.setHours(9, 0, 0, 0);
  const max = new Date(now);
  max.setHours(17, 0, 0, 0);
  const noon = new Date(now);
  noon.setHours(12, 0, 0, 0);
  return (
    <DateTimeInput
      label="Office hours today only — typed entry too"
      min={min}
      max={max}
      defaultValue={noon}
      openOnFocus={false}
    />
  );
}
```

---

### Disabled Dates

Blocked dates are disabled in the calendar and rejected during manual typing, the same way `min`/`max` are enforced.

```tsx live
<DateTimeInput
  label="No weekend appointments"
  shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
  mobileNative={false}
/>
```

:::note Forced to the custom popover
HTML has no predicate equivalent, so the OS-native pickers can't block any dates. This example forces `mobileNative={false}` so the rule works on touch devices; in your app keep `mobileNative="auto"` and also validate in `onChange`.
:::

**Typing-first** — the same predicate with `openOnFocus={false}`: a keystroke or arrow that lands on a blocked date is rejected (matching the disabled calendar cells), and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="Weekends rejected while typing"
      shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
      defaultValue={new Date(2024, 5, 7, 13, 45)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Unselectable Times

Blocked times are skipped by the wheels and rejected during manual typing.

The rule gets a whole `Date`: each time on the value's day, or with no value on the day the calendar is on.

```tsx live
<DateTimeInput
  label="Lunch hour blocked"
  unselectableTimes={d => d.getHours() === 12}
  defaultValue={new Date()}
  mobileNative={false}
/>
```

:::note Forced to the custom popover
Same as Disabled Dates — the OS-native pickers can't evaluate predicates. This example forces `mobileNative={false}` so the blocked hour works on touch devices too.
:::

**Typing-first** — the same blocked hour with `openOnFocus={false}`: setting the hour segment to a blocked hour is vetoed by the `unselectableTimes` predicate (just as the wheels skip it), and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="Lunch hour rejected while typing"
      unselectableTimes={d => d.getHours() === 12}
      defaultValue={new Date(2024, 5, 7, 11, 30)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Presets

`presets` lists ready-made dates and times beside the calendar, above it on a narrow screen. Each is picked with its own time of day, as you give it, through `onChange`. The popover stays open for a change to either half unless you set `closeOnSelect`, and `null` clears the field. One that `min`, `max`, a disabled day or `unselectableTimes` rules out is disabled.

Give `value` a function for a time that moves. It runs again on the click.

```tsx live
function Reminder() {
  return (
    <DateTimeInput
      label="Remind me"
      mobileNative={false}
      presets={[
        {
          label: 'In an hour',
          value: () => new Date(Date.now() + 60 * 60 * 1000),
        },
        {
          label: 'Tomorrow at 9',
          value: () => {
            const day = new Date();
            day.setDate(day.getDate() + 1);
            day.setHours(9, 0, 0, 0);
            return day;
          },
        },
        { label: 'Never', value: null },
      ]}
    />
  );
}
```

A phone's native input doesn't show the presets. Pass `mobileNative={false}`, as above, to have them there too.

---

### Inline

```tsx live
<DateTimeInput label="Inline" inline defaultValue={new Date()} />
```

An inline panel has no popover to open, so Reset goes back to the value the picker mounted with. A controlled one moves that on to each `value` its parent sets, but not to its own commits echoed back through `onChange`, so Reset never brings back a value the app has moved past. The ✓ has no popover to close, so it does nothing here.

On a server-rendered page, an inline calendar marks today once the page hydrates, by the reader's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the reader's can read different months, so give it a date both render the same.

---

### First Day of Week

```tsx live
<DateTimeInput
  label="Monday-first"
  firstDayOfWeek={1}
  defaultValue={new Date()}
  mobileNative={false}
/>
```

:::note Forced to the custom popover
The OS-native calendars use the device locale for the week start, so `firstDayOfWeek` is ignored there. This example forces `mobileNative={false}` so the Monday-first grid shows on touch devices too.
:::

**Typing-first** — the same Monday-first example with `openOnFocus={false}`: type in the field directly and bring up the popover with the launcher icon (or `Alt+↓`) to see the week start.

```tsx live
<DateTimeInput
  label="Monday-first"
  firstDayOfWeek={1}
  defaultValue={new Date()}
  mobileNative={false}
  openOnFocus={false}
/>
```

---

### Week Numbers

`weekNumbers` adds a column of week numbers before the calendar's days. A week that starts on Monday is numbered the ISO 8601 way, where week 1 is the one holding 4 January, and any other from the week holding 1 January.

```tsx live
<DateTimeInput
  label="Meeting"
  weekNumbers
  firstDayOfWeek={1}
  mobileNative={false}
/>
```

---

### Mobile Native

By default `mobileNative='auto'`: on touch devices with a small viewport (`(pointer: coarse)` and `(max-width: 768px)`) the input swaps to a plain `<input type="datetime-local">` so the OS-native picker handles the interaction. Pass `true` or `false` to override.

```tsx live
<DateTimeInput label="Native datetime-local" mobileNative={true} />
```

:::caution Native picker support varies — iOS lags Android
The OS-native fallback is just a `<input type="datetime-local">`, so it inherits each platform's behavior. The custom popover (`mobileNative={false}`) honors every prop on every device.

**Honored on Android Chrome but NOT on iOS Safari:**

- **`min` / `max`** — Android Chrome dims out-of-range values in the picker; iOS lets the user pick any value, only firing the constraint at form-submission validation. ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open as of 2026.)
- **`incrementMinutes`, `incrementHours`** — Android Chrome respects `step` (e.g. only 0/15/30/45 minutes selectable when `step=900`). iOS shows every value regardless.
- **`enableSeconds`** — Android Chrome shows a seconds component when `step < 60` (with [some long-standing quirks for `datetime-local`](https://bugs.chromium.org/p/chromium/issues/detail?id=461718)). iOS has no seconds wheel under any circumstances.

**Ignored on BOTH iOS Safari and Android Chrome (HTML-spec gaps):**

- **`shouldDisableDate`, `unselectableDates`, `unselectableTimes`** — HTML has no predicate/array equivalent; native pickers can't evaluate functions.
- **`firstDayOfWeek`, `dayNames`, `monthNames`, `nearbyMonthDays`** — both use the device's system locale.
- **`hourFormat`** — both use the device's system clock setting (12h/24h).
- **`format`, `locale`** — both use the device's system locale; per-input overrides are ignored.
- **`placeholder`** — neither renders placeholder text.

If any of these matter, pass `mobileNative={false}` to force the custom popover (works on every device), or duplicate the constraint in `onChange` / server-side validation.
:::

---

### Locale

`locale` names the calendar's days and months, numbers its days and years and the time wheels' hours, minutes and seconds, names a 12-hour wheel's AM and PM, and drives an `Intl` `format`, as on `DateInput`. The field and the footer's time pill keep their formats. A [`LocaleProvider`](../../helpers/localeprovider.md) around the picker gives it the provider's locale when it has none of its own, and starts the week on that locale's first day.

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput
    label="ja-JP"
    locale="ja-JP"
    defaultValue={new Date()}
    mobileNative={false}
  />
  <DateTimeInput
    label="fr-FR"
    locale="fr-FR"
    defaultValue={new Date()}
    mobileNative={false}
  />
</Block>
```

:::note Forced to the custom popover
The OS-native pickers always use the device's system locale, so these examples set `mobileNative={false}` to show the per-input `locale` on touch devices too.
:::

**Typing-first** — the same locales with `openOnFocus={false}` on each instance: focus to type the localized value, and use the launcher icon (or `Alt+↓`) to open the popover.

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput
    label="ja-JP"
    locale="ja-JP"
    defaultValue={new Date()}
    mobileNative={false}
    openOnFocus={false}
  />
  <DateTimeInput
    label="fr-FR"
    locale="fr-FR"
    defaultValue={new Date()}
    mobileNative={false}
    openOnFocus={false}
  />
</Block>
```

---

### Sizes

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput label="Small" controlSize="small" size="small" />
  <DateTimeInput label="Default" />
  <DateTimeInput label="Medium" controlSize="medium" size="medium" />
  <DateTimeInput label="Large" controlSize="large" size="large" />
</Block>
```

**Typing-first** — every size with `openOnFocus={false}`: clicking any field lets you type straight away, with the launcher icon (or `Alt+↓`) opening the popover.

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput
    label="Small"
    controlSize="small"
    size="small"
    openOnFocus={false}
  />
  <DateTimeInput label="Default" openOnFocus={false} />
  <DateTimeInput
    label="Medium"
    controlSize="medium"
    size="medium"
    openOnFocus={false}
  />
  <DateTimeInput
    label="Large"
    controlSize="large"
    size="large"
    openOnFocus={false}
  />
</Block>
```

---

### Colors

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput label="Primary" color="primary" />
  <DateTimeInput label="Info" color="info" />
  <DateTimeInput label="Success" color="success" />
  <DateTimeInput label="Warning" color="warning" />
  <DateTimeInput label="Danger" color="danger" />
</Block>
```

**Typing-first** — the same colors with `openOnFocus={false}` on every instance: type directly in any field and open the popover with the launcher icon (or `Alt+↓`).

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput label="Primary" color="primary" openOnFocus={false} />
  <DateTimeInput label="Info" color="info" openOnFocus={false} />
  <DateTimeInput label="Success" color="success" openOnFocus={false} />
  <DateTimeInput label="Warning" color="warning" openOnFocus={false} />
  <DateTimeInput label="Danger" color="danger" openOnFocus={false} />
</Block>
```

**Inline:** rendered inline, the panel shows the color without opening a popover. The calendar takes it on the selected date, today's date and its keyboard focus ring; open the time row and the wheels take it on their selection band. The footer's time pill and Done button don't take the color.

```tsx live
<DateTimeInput label="Danger" color="danger" inline defaultValue={new Date()} />
```

---

### States

```tsx live
<Block display="flex" flexDirection="column">
  <DateTimeInput label="Disabled" disabled />
  <DateTimeInput label="Read only" readOnly defaultValue={new Date()} />
  <DateTimeInput label="Loading" isLoading />
</Block>
```

An `inline` panel takes both too. `disabled` disables its days, header buttons, Time, Reset and ✓. `readOnly` keeps the calendar's tab stop, so the keys and the header still move through the dates, but a click, `Enter` or `Space` picks nothing, and Time and Reset are disabled, so the time can't change either.

---

### Context-Aware Rendering

#### Default (with label)

```tsx live
<DateTimeInput label="When" placeholder="YYYY-MM-DD HH:MM" />
```

---

#### With Field Wrapper

A labeled `Field` that holds the DateTimeInput directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the DateTimeInput in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="When" labelProps={{ htmlFor: 'when-field' }}>
      <Field.Body>
        <Field>
          <DateTimeInput id="when-field" placeholder="YYYY-MM-DD HH:MM" />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="When"
      labelProps={{ htmlFor: 'when-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="calendar-alt">
            <DateTimeInput
              id="when-field-control"
              placeholder="YYYY-MM-DD HH:MM"
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control`, `DateTimeInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its default left icon is left out there too, without a warning, since you did not set it. An `inline` picker renders no `Control` anywhere, so these props do nothing on it inside a `Control` or out, and it warns about them too.

Inside a `Control` with no `Field` around it, `DateTimeInput` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### Manual Keyboard Entry

The single input spans the whole date-time: year → month → day → hours → minutes (plus seconds / AM-PM when enabled). Focus highlights the **year**; `↑` / `↓` adjust a segment, `→` / `←` move between them, digits overwrite with auto-advance, and typing a `-`, space, or `:` jumps across the separators. Segment mode activates whenever `format` is a token string with padded tokens (`YYYY`, `MM`, `DD`, `HH`/`hh`, `mm`, `ss`, `A`); `Intl.DateTimeFormatOptions` formats and single-character tokens fall back to free-form text.

These examples use `openOnFocus={false}` so the popover doesn't cover the input.

:::tip Opening the picker vs. typing
With `openOnFocus={false}` (used here), **clicking the field just lets you type** — the popover does not appear on focus or click. Open the picker by clicking the **launcher icon on the right** (or pressing `Alt+↓`). With the default `openOnFocus={true}`, focusing or clicking the field opens the popover immediately (you can still type while it's open).
:::

#### Basic

```tsx live
function example() {
  return (
    <DateTimeInput
      label="Type across date and time"
      defaultValue={new Date(2024, 5, 7, 13, 45)}
      openOnFocus={false}
    />
  );
}
```

---

#### Controlled with live value

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(() => new Date(2024, 5, 7, 13, 45));
  return (
    <Block>
      <DateTimeInput
        label="Arrow or type — value updates live"
        value={v}
        onChange={setV}
        openOnFocus={false}
      />
      <Paragraph mt="2">Selected: {v ? v.toString() : '—'}</Paragraph>
    </Block>
  );
}
```

---

#### Free-form fallback

An `Intl.DateTimeFormatOptions` format has no segment map, so entry is free-form: focusing does not highlight a segment.

```tsx live
function example() {
  return (
    <DateTimeInput
      label="Free-form (Intl format)"
      format={{ dateStyle: 'medium', timeStyle: 'short' }}
      defaultValue={new Date(2024, 5, 7, 13, 45)}
      openOnFocus={false}
    />
  );
}
```

---

### Picker vs Input Modes

`editable` controls whether segmented typing is allowed; `popover` controls whether the calendar + time panel exists. Both default to `true`.

| `editable` | `popover` | Behavior                                    |
| ---------- | --------- | ------------------------------------------- |
| `true`     | `true`    | Both — segmented typing + popover (default) |
| `false`    | `true`    | Picker-only — typing inert, popover opens   |
| `true`     | `false`   | Input-only — segmented typing, no popover   |
| `false`    | `false`   | Static display                              |

#### Picker only

```tsx live
<DateTimeInput label="Picker only" editable={false} defaultValue={new Date()} />
```

#### Input only

```tsx live
<DateTimeInput label="Input only" popover={false} defaultValue={new Date()} />
```

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the date and time, validates them with a schema, and shows the field's error as the control's `color` and `message`.

The form holds one `Date`, in the user's own time zone. Submit this one empty, then pick a day and a
time.

```tsx live
import { z } from 'zod';

function EventForm() {
  const schema = z.object({ starts: z.date('Pick a date and time') });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Event"
      onSubmit={values => setSaved(values.starts.toLocaleString())}
    >
      <DateTimeInput
        bind={form.field('starts')}
        label="Starts"
        openOnFocus={false}
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Booked for ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

`openOnFocus={false}` is there for the error. A failed submit focuses the first invalid field, and
by default focus opens the popover, which covers the message under the input. With it off, the
launcher opens the popover, and the message stays in view.

In an empty field a picked day is at midnight until a time is picked too, so the form can hold a
midnight the user didn't choose. If midnight isn't an answer you take, say so in the schema.

#### One Date After Another

A check across two fields goes on the object, with the `path` of the field that shows it.

```tsx live
import { z } from 'zod';

function MeetingForm() {
  const schema = z
    .object({
      starts: z.date('Pick a start'),
      ends: z.date('Pick an end'),
    })
    .refine(({ starts, ends }) => ends > starts, {
      path: ['ends'],
      error: 'It has to end after it starts',
    });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Meeting" onSubmit={() => {}}>
      <DateTimeInput bind={form.field('starts')} label="Starts" />
      <DateTimeInput bind={form.field('ends')} label="Ends" />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### Emptying It Again

A field the form holds as `undefined` or `null` shows as empty. The text field has no way to go back
to that once a date is in it ([#2927](https://github.com/allxsmith/bestax/issues/2927)), so give an
optional one a button that sets the field to `null`, and make the schema `z.date().nullable()`.

---

## Keyboard Navigation

### On the input (segmented entry)

A single field spans year → month → day → hours → minutes (→ seconds → AM/PM when enabled). Focus highlights the year; segment mode activates whenever `format` is a token string with padded tokens (`YYYY`, `MM`, `DD`, `HH`, `hh`, `mm`, `ss`, `A`); `Intl` formats and single-character tokens fall back to free-form text entry.

| Key                               | Action                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `↑` / `↓`                         | Increment / decrement the active segment (wraps in place)                      |
| `Alt+↓` / `Alt+↑`                 | Open / close the popover, leaving the segment as it is                         |
| `←` / `→`                         | Move to previous / next segment                                                |
| `0`–`9`                           | Overwrite the active segment; auto-advances when no further digit is valid     |
| `a` / `A` / `p` / `P`             | Set AM (`a`) or PM (`p`) on the meridiem segment (12-hour formats)             |
| Separator (`-` `/` `:` `.` space) | Skip to the next segment without inserting the character                       |
| `Backspace`                       | Clear the typed-digit buffer; if already cleared, move to the previous segment |
| `Tab`                             | Clear segment selection so focus moves out naturally                           |
| `Escape`                          | Close the popover                                                              |

Each key commits, so `onChange` can fire several times while a date is typed, with a year that isn't finished yet. A part that `min`, `max` or a blocked date or time doesn't allow yet waits for the parts after it, and a whole entry that isn't allowed puts back the value from before it. An empty field starts from the current date and time, and the parts nobody typed keep it. A month or year typed after the day clamps the day you typed again, so February 29 can be typed before its year.

Paste a whole date and time and it replaces the field and commits at once, when it reads in a token `format` or through your `parse` and the picker allows it. A date and time the browser writes into the field itself, as autofill does, commits the same way, with focus or without. Either keeps the parts of the value the format doesn't show, as typing does. Anything else commits nothing, and a paste that isn't a whole date and time changes nothing. In free-form entry, a paste or a write into the focused field is typed text, committed on blur or `Enter`, and a write into a field without focus commits as the parse reads it.

In free-form entry there is no segment to step, so a plain `↓` opens the popover as well. Moving from the field to the picker's button, or opening the popover from the keyboard, commits a typed date and time the picker can read, so the popover opens on them.

### On the popover

| Key                   | Action                                          |
| --------------------- | ----------------------------------------------- |
| `Escape` / `Alt+↑`    | Close popover                                   |
| `←` / `→`             | Move focused date by ±1 day                     |
| `↑` / `↓`             | Move focused date by ±7 days                    |
| `PageUp` / `PageDown` | Move focused date by ±1 month                   |
| `Shift+PageUp/Down`   | Move focused date by ±1 year                    |
| `Home` / `End`        | Jump to start / end of week                     |
| `Enter` / `Space`     | Select focused date                             |
| `Tab`                 | Move focus from calendar → time button → footer |

Clicking the month and year in the calendar's header opens the year list to jump to another year. There `←` / `→` move focus by a year, `↑` / `↓` by a row, `Home` / `End` go to the list's ends, and `Enter` / `Space` jump to the focused year. The calendar stays on its month until a year is picked, and `Escape` goes back to it without jumping (a second `Escape` closes the popover).

Activate the footer **time** button (`Enter` / `Space`) to float the wheels over the calendar, with focus on the hours wheel. On a time wheel: `↑` / `↓` raise / lower the value, `PageUp` / `PageDown` by 5, `Home` / `End` jump to the lowest / highest, `←` / `→` move between the columns, AM/PM included, and `Enter` commits and closes, collapsing the wheels on an `inline` picker, which has no popover. While the wheels are open, `Escape` collapses them (a second `Escape` closes the popover), `Alt+↑` closes the whole popover at once, as it does from the input, and clicking anywhere outside the wheel card dismisses them. The calendar under the wheels is out of reach while they are open, so `Tab` walks the wheels, the footer and any `presets`. Closing them puts focus back on the time button, unless you had moved it on to Reset, ✓ or a preset, where it stays.

---

## Form Submission

An `inline` picker, which has no visible input, submits its value from a hidden `<input>`, even while it's `disabled`.

| Prop       | Description                                                  |
| ---------- | ------------------------------------------------------------ |
| `name`     | Form field name.                                             |
| `form`     | Optional id of the form the input belongs to.                |
| `required` | Marks the field as required for native HTML form validation. |

```tsx live
function DateTimeInputFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <DateTimeInput name="when" label="When" required />
      <div style={{ marginTop: '1rem' }}>
        <button type="submit" className="button is-primary">
          Submit
        </button>
      </div>
      {submitted && <pre style={{ marginTop: '1rem' }}>{submitted}</pre>}
    </form>
  );
}
```

---

## Accessibility

- Trigger uses `role="combobox"` with `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls`.
- A focused input that can't be typed in, with `readOnly` or `editable={false}`, shows Bulma's focus ring, as one you can type in does.
- In forced colors (Windows' contrast themes), a focused input that can't be typed in, with `readOnly` or `editable={false}`, draws an outline in Bulma's focus style and width, painted in a system color.
- Popover panel has `role="dialog"` with an accessible name. Opening it puts focus on the focused date.
- An `inline` picker has no input for its `label` to name, so its root is a `role="group"` the `label` names through `aria-labelledby` and its `message` describes. A labeled `Field` around it names it the same way, unless the `Field` is `grouped` or `hasAddons`, or a label is wired by hand with `labelProps.htmlFor`. An `aria-label` or `aria-labelledby` you give it names it instead. With no name it stays a plain `div`, and its grid and its wheels inside keep their own names.
- Closing the popover with `Escape`, the ✓ button or `Enter` on a time wheel returns focus to the input, whether the input or the launcher opened it. Under `openOnFocus` that returning focus leaves the popover closed; focusing or clicking the input again opens it. Closing it commits nothing by itself: an empty field stays empty, and leaving afterwards commits only what you typed, so seconds the display leaves out are kept.
- Calendar uses `role="grid"`. Its first row holds the weekday names as `role="columnheader"`s, each named by the full weekday in the picker's locale, so a screen reader can name the weekday as focus moves to another column. A server-rendered calendar adds those full names once the page hydrates, and with `dayNames` the columns are named by the names you give instead. Each day keeps its number as its name.
- With `weekNumbers`, each week's row starts with a `role="rowheader"` named by the `week` label and its number ("Week 51"), and the column has a `role="columnheader"` named by that label. The numbers aren't buttons and take no focus. A week with no day on show has no number.
- With `nearbyMonthDays` off, the calendar leaves a nearby month's days blank, and a week with no day on show keeps its place, so the grid keeps its height, and is hidden from assistive technology rather than read as an empty row. A blank day is still a cell of its week, an empty one with no name, so the days after it keep their weekday's column. The device's own picker, which `mobileNative` opens on a touch device, draws its own grid.
- Days expose `aria-selected`, `aria-disabled`, and `aria-current="date"` for today. On a server-rendered page, today gets it once the page hydrates, so the reader's clock decides which day.
- In forced colors (Windows' contrast themes), the fill that marks the selected day, and the year the header's year list is on, is replaced, so bestax's styles draw it in the system's highlight colors there, or in the system's color for a disabled control when it's disabled.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors, a disabled day, month or year, a disabled month or arrow button in the header, a disabled Time, Reset or ✓ button in the footer, and a disabled launcher draw in the system's color for a disabled control, at full strength rather than faded.
- Roving `tabindex` keeps a single day focusable at a time, and focus moves with it, inline as in the popover. When the focused date is disabled, that cell is the nearest enabled day of the month.
- Closing the year list opened from the header, with a pick or `Escape`, puts focus back on the grid's tab stop, inline as in the popover.
- A `disabled` inline panel puts `aria-disabled="true"` on its grid and disables every button in it. A `readOnly` one puts `aria-readonly="true"` there instead, and keeps its tab stop and keys.
- Each time wheel uses `role="spinbutton"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and `aria-valuetext`, whose text is the number as the wheel shows it, in the picker's locale's digits when it has a locale. The values drawn above and below are click targets hidden from assistive technology, which reads the value from the spinbutton.
- A wheel turned to a time the picker can't take, one `unselectableTimes` blocks with no free time to skip to or one outside `min` and `max`, goes back to the value, so its `aria-valuetext` says the time the field holds. In a 12-hour picker the AM or PM that is blocked is dimmed like any other blocked value.
- In a 12-hour picker, AM/PM is one of those wheels, reading `AM` or `PM`, or the picker's locale's words for them when it has a locale, and it widens to fit a longer word. Its accessible name is `AM/PM` unless `labels.ampm` sets another.
- In forced colors (Windows' contrast themes), the time wheels' band is drawn in the system's highlight color, since its fill is replaced there, and the values keep the system's text color.
- The footer's confirm button exposes an accessible label (`Done`); the Reset button reverts your edits to the value the popover opened with, or on an `inline` picker, to the one described under [Inline](#inline).
- Tab order walks from the calendar to the footer (Reset / ✓), and from the time wheels to the footer while they are open.
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the field and the launcher. Pressing it puts focus on the field, so focus isn't lost as the button goes away.
- On a right-to-left page the launcher sits at the end of the line and the calendar icon at the start. The time wheels keep `dir="ltr"`.
- A panel that would run past the left or right edge of the screen, as on a phone with the
  field mid-row, keeps its corner and moves sideways just far enough to fit, or, wider than
  the screen, to the edge its text starts from.
- The `message` describes the input through `aria-describedby`, so a screen reader reads it when the input takes focus. Ids you pass in `aria-describedby` go on the container with the other attributes, except on a phone's native input, which lists them first. An `inline` picker has no input, so there the message describes the picker's group, when something names it.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.
- `aria-invalid` and `aria-errormessage` go on the input, while the other attributes you pass go on the container, so a screen reader hears the input is invalid when it takes focus. An `inline` picker has no input, and they stay on its container.
- The input takes its name from `label`, from a labeled `Field` that isn't `grouped` or `hasAddons` around a `DateTimeInputBase` with no `id` of its own, or from a `<label htmlFor>` of your own pointing at the `id` you give it. `aria-label` and `aria-labelledby` go on the container with the other attributes you pass, so they don't name the input, except on the native input `mobileNative` renders, which takes them itself. An `inline` picker has no input to name.
- An `autoComplete` you give goes on the field. Without one the text field turns autocomplete off, since the browser's own suggestions would cover the panel. A date and time that autofill writes commits when it reads in the token `format` (the default one when `format` is `Intl` options) or through your `parse`. One it can't read, or that `min`, `max` or a blocked day or time rules out, isn't committed, as with typing: the field shows it as written, and submits it under a `name`, until focus next leaves the field.
- `presets` are a list named "Presets" (`labels.presets`), each one a `button`, so a screen reader says how many there are. The list comes before the calendar in the tab order, though opening the popover still puts focus on the calendar. A preset that can't be picked is `disabled`, and in forced colors it draws in the system's color for a disabled control.

---

## Related Components

- [DateInput](./dateinput.md) - Date-only picker.
- [TimeInput](./timeinput.md) - Time-only picker.
- [Input](../input.md) - For basic text input.

---

## Additional Resources

- [Storybook: DateTimeInput Stories](https://bestax.io/storybook/?path=/story/form-datetimeinput)

:::tip Pro Tip
Pair `DateTimeInput` with `closeOnSelect={false}` (the default) so users can tweak both date and time before committing via OK — closing on the first date click would surprise them.
:::

---

## Props

The DateTimeInput prop set is the union of [DateInput](./dateinput.md) and [TimeInput](./timeinput.md) props. Notable additions and overrides:

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `React.ReactNode`                                                                | —                    | Field label. Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In `inline` mode, where there's no input, it names the picker instead, which is then a `role="group"`, through `aria-labelledby`, unless `labelProps.htmlFor` wires it by hand. An `aria-label` or `aria-labelledby` you set names the picker over it, and an `aria-labelledby` key counts even when undefined. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Inline, that `Field`'s label names the picker's group whatever the `id`.                                                                                                                                                                                                                                                                  |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                    | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                    | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `horizontal`        | `boolean`                                                                        | `false`              | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeft`          | `IconProps` \| `React.ReactNode`                                                 | —                    | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `iconRight`         | `IconProps` \| `React.ReactNode`                                                 | —                    | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `iconRightName`     | `string`                                                                         | —                    | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconLeftSize`      | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `iconRightSize`     | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasIconsLeft`      | `boolean`                                                                        | `false`              | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hasIconsRight`     | `boolean`                                                                        | `false`              | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isLoading`         | `boolean`                                                                        | `false`              | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `triggerIcon`       | `boolean`                                                                        | `true`               | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a spinner shows at the same right edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isExpanded`        | `boolean`                                                                        | `false`              | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `controlSize`       | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `message`           | `React.ReactNode`                                                                | —                    | Help or validation text under the input. It describes the input through `aria-describedby`; inline, with no input, it describes the picker's group when something names it. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                    | Message color.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `fieldClassName`    | `string`                                                                         | —                    | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `controlClassName`  | `string`                                                                         | —                    | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `bind`              | `FieldBinding<Date \| null \| undefined>`                                        | —                    | Ties the date and time to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `Date`, or `null` for none, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `value`             | `Date` \| `null`                                                                 | —                    | Controlled selected date-time. A typed change you turn down, by leaving `value` as it was, stays on show while the user is in the field, and the field shows `value` again once they leave it. That happens after `onBlur` has run, so in a blur handler `event.target.value` is still the typed text. Go by the `value` you hold there. The calendar turns to a `value` you set later, or once the user has left the calendar if they're in it then.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `defaultValue`      | `Date` \| `null`                                                                 | —                    | Initial value for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onChange`          | `(d: Date \| null) => void`                                                      | —                    | Fired when either the date or time portion changes. Picking a day keeps the value's whole time of day, down to seconds and milliseconds the field doesn't show, and an empty field's day is picked at midnight. Where that is earlier than `min` on the day `min` falls on, the pick takes `min`'s own time instead. One later than `max` isn't picked. Typing with a token `format` commits on each key, so a year arrives digit by digit, and in an empty field the parts not typed yet are the clock's now: a date typed halfway and left is a whole value.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onOpen`            | `() => void`                                                                     | —                    | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onClose`           | `() => void`                                                                     | —                    | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `min`               | `Date`                                                                           | —                    | Lower bound for the combined date-time. The calendar allows the day it falls on, from its time on. A `min` before year 1 is raised to midnight on 1 January of year 1, where the range starts without one too: HTML's datetime-local input holds no earlier year, so the calendar, the time wheels and typing stop there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `max`               | `Date`                                                                           | —                    | Upper bound for the combined date-time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`          | `boolean`                                                                        | `false`              | Disable the input. An `inline` panel disables its days, header buttons, Time, Reset and ✓, but its hidden input still submits the value, where a disabled input submits nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `readOnly`          | `boolean`                                                                        | `false`              | Read-only input. An `inline` panel still moves through the dates by key and by its header, but a click, Enter or Space picks nothing, and Time and Reset are disabled, so the time can't change either.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `placeholder`       | `string`                                                                         | —                    | Placeholder text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `format`            | `Intl.DateTimeFormatOptions` \| `string`                                         | `'YYYY-MM-DD HH:mm'` | Token format string or `Intl.DateTimeFormat` options. Default `'YYYY-MM-DD HH:mm'`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `parse`             | `(s: string) => Date \| null`                                                    | —                    | Custom parser. Enter and leaving the field call it only if the user changed the text, so focus passing through commits nothing and the value keeps what the format leaves out, such as seconds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `locale`            | `string`                                                                         | —                    | BCP-47 locale tag for day/month names, the digits the calendar and the time wheels write their numbers in, the words a 12-hour wheel shows for AM and PM, and Intl formatting. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the calendar and the wheels keep plain digits and AM and PM. On a server render that locale is the server's, so an `inline` calendar rendered there names its days in the server's language and the browser's own render names them in the browser's: give it a locale, here or through a `LocaleProvider`, where the two can differ. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                      |
| `inline`            | `boolean`                                                                        | `false`              | Render the panel inline (no popover). On a server-rendered page it marks today once the page hydrates, by the browser's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the browser's can read different months, so give it a date both render the same. Reset in its footer goes back to the value it mounted with, or, when controlled, to the latest `value` the parent set other than an echo of `onChange`. The ✓ beside it has no popover to close. Inline, the root is a `role="group"` when something names it: a labeled `Field` around it that isn't `grouped` or `hasAddons` and has no `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give it. The `message` of a wrapper around it describes it then.                                                                                                                                         |
| `mobileNative`      | `boolean` \| `'auto'`                                                            | `'auto'`             | Use `<input type="datetime-local">` on coarse-pointer devices.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `editable`          | `boolean`                                                                        | `true`               | Allow segmented keyboard typing (type the date-time directly across all segments). `false` makes the field picker-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `popover`           | `boolean`                                                                        | `true`               | Whether the calendar + time popover exists. `false` makes the field input-only (segmented typing with no popover). Default `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `openOnFocus`       | `boolean`                                                                        | `true`               | Open the popover on focus. Default `true`. Focus that a closing popover hands back to the input leaves it closed. Dismissing it commits nothing: an empty field stays empty, and leaving afterwards commits only what was typed since. With it off, the launcher or Alt+ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `closeOnSelect`     | `boolean`                                                                        | `false`              | Off by default — users typically tweak both halves before committing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `presets`           | `PickerPreset<Date \| null>[]`                                                   | —                    | Ready-made dates and times to pick from a list of buttons, such as "Tomorrow at 9". Each is picked with its own time of day, as given: it goes through `onChange` and follows `closeOnSelect`. `null` clears the field. One outside `min` and `max`, on a disabled day or at a time `unselectableTimes` rules out is disabled. They sit in the popover, or beside an `inline` picker, and above it on a narrow screen, so a native input (`mobileNative`) has none. Give `value` a function for a time that moves, so it's worked out on the click.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`      | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `appendToBody`      | `boolean`                                                                        | `false`              | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                    | Bulma color modifier for the input, also carried by the calendar and the time wheels, where it colors the selected date and the selection band. Today's date and the calendar's keyboard focus ring take the color's `-on-scheme` variant, which Bulma adjusts to contrast with the background, so pale colors stay readable. A focused wheel's ring is drawn inside the band in the color's `-invert`, like the selected value, so it shows on the fill. Unset, they use their `--bulma-dateinput-*` and `--bulma-timeinput-wheel-*` variables, which follow `primary` by default. The footer's time pill and Done button do not follow `color`. Forced colors (Windows' contrast themes) replaces the calendar's fill and the wheels' band, so there the selected date is drawn in the system's highlight colors and the band in its highlight color instead, whatever the color, which needs bestax's CSS.                                                                               |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —                    | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `isRounded`         | `boolean`                                                                        | `false`              | Rounded input corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `shouldDisableDate` | `(d: Date) => boolean`                                                           | —                    | Disable specific dates. Blocked dates are also rejected during manual typing (the predicate receives the full candidate date-time — prefer day-based checks).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `unselectableDates` | `Date[]`                                                                         | —                    | Convenience array of disabled dates, matched by calendar day; also rejected by manual typing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `firstDayOfWeek`    | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                    | `0`                  | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it is the first day of the week in the picker's locale, its own `locale` or else the provider's, such as Monday for `"de"`. Elsewhere, with no locale from either, or with seven `dayNames` of your own, it is Sunday: set it with `dayNames` to start the week on another day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `dayNames`          | `string[]`                                                                       | —                    | Override the 7 day-name labels (in calendar order, post-rotation). They are shown exactly as given, from the first column, so they have to start on the day the week does. With them, an unset `firstDayOfWeek` stays Sunday even inside a `LocaleProvider`, so names written Sunday first keep matching their columns; to start on the locale's day, set `firstDayOfWeek` too and list the names from that day. They also name the columns for assistive technology. Without them each column is named by its full weekday in the picker's locale, which a server-rendered calendar adds once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                           |
| `monthNames`        | `string[]`                                                                       | —                    | Override the 12 month-name labels. With them the day grid's heading reads the name, a space and the year, whatever order the locale writes a month and its year in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `nearbyMonthDays`   | `boolean`                                                                        | `true`               | Show dimmed dates from adjacent months.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `weekNumbers`       | `boolean`                                                                        | `false`              | Add a column of week numbers before the days. A week that starts on Monday is numbered as ISO 8601 numbers it, where week 1 is the one holding 4 January, so the first days of January can fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `hourFormat`        | `'12'` \| `'24'`                                                                 | `'24'`               | Time format.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `enableSeconds`     | `boolean`                                                                        | `false`              | Show seconds column. Note: iOS Safari's native datetime-local picker UI does not include a seconds wheel; pass `mobileNative={false}` if you need one on iOS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `incrementHours`    | `number`                                                                         | `1`                  | Hour step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `incrementMinutes`  | `number`                                                                         | `1`                  | Step between minute-wheel values (`1` = every minute, iOS-style).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `incrementSeconds`  | `number`                                                                         | `1`                  | Step between second-wheel values (only with `enableSeconds`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `unselectableTimes` | `(d: Date) => boolean`                                                           | —                    | Block specific times. Blocked times are also rejected during manual typing. The wheels ask it about each time on the value's day, or with no value on the day the calendar is on.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconLeftName`      | `string`                                                                         | `'calendar-alt'`     | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `clearable`         | `boolean`                                                                        | `false`              | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `null`, closes the popover and puts focus on the field. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`, and a native mobile input gets none. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `triggerIconName`   | `string`                                                                         | `'chevron-down'`     | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `audioTick`         | `boolean`                                                                        | `false`              | Play a short audible tick on each time-wheel crossing. Default `false`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `haptics`           | `boolean`                                                                        | `false`              | Auto-route tactile feedback per wheel tick (vibrate on Android, audio thunk on iOS). Default `false`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `labels`            | `PickerLabels`                                                                   | —                    | Optional translatable string overrides. In a 12-hour picker, `ampm` names the AM/PM column, `'AM/PM'` by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `className`         | `string`                                                                         | —                    | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ref`               | `React.Ref<HTMLInputElement>`                                                    | —                    | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `name`              | `string`                                                                         | —                    | Form field name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `form`              | `string`                                                                         | —                    | Optional id of the form the input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `autoComplete`      | `string`                                                                         | `off`                | An autofill token for the field. On the text field it's `off` unless you give one, since the browser's own suggestions would cover the calendar. The native input on touch devices takes yours too, and the browser's default without one, and an `inline` picker, with no field, takes none. A date and time that autofill writes commits when it reads in the token `format` (the default one when `format` is `Intl` options) or through your `parse`. One it can't read, or that `min`, `max` or a blocked day or time rules out, isn't committed, as with typing: the field shows it as written, and submits it under a `name`, until focus next leaves the field.                                                                                                                                                                                                                                                                                                                     |
| `required`          | `boolean`                                                                        | `false`              | Marks the field as required for native HTML form validation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onFocus`           | `React.FocusEventHandler<HTMLInputElement>`                                      | —                    | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline picker. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onBlur`            | `React.FocusEventHandler<HTMLInputElement>`                                      | —                    | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline picker. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`               | All standard `<input>` attributes and Bulma helper props                         | —                    | Helper props go on the `.datetimeinput-container` `<div>`, with `className` and the other attributes, except that the background helpers go on the `<input>`, and the text helpers on both, since Bulma's `.input` sets its own background and font, and the popover inside the `<div>` takes the text ones. Inline they all go on the `<div>`, and on the native mobile input, on the `<input>`. Among the other attributes, `aria-label`, `aria-labelledby` and `aria-describedby` go on the `<div>` too, so they don't name or describe the `<input>`, except the native one `mobileNative` renders. Name it with `DateTimeInput`'s `label`; with a labeled `Field` that isn't `grouped` or `hasAddons`, if you give it no `id`; or with an `id` and a `<label htmlFor>` of your own. Describe it with `DateTimeInput`'s `message`: `DateTimeInputBase` on its own has no way to describe it. Inline there is no `<input>` to name. See [Helper Props](../../helpers/usebulmaclasses.md) |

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

When you pass an explicit token `format`, **that format is the source of truth for the time wheels and the footer time pill**: a 12-hour format (`h`/`hh` with `A`/`a`) drives a 12-hour wheel with an AM/PM column, and a 24-hour format (`H`/`HH`) drives a 24-hour wheel — regardless of `hourFormat`. So `hourFormat` only applies when you don't pass a `format`. (If `format` is an `Intl.DateTimeFormat` options object rather than a token string, the cycle can't be read from it and the wheel/pill fall back to `hourFormat`.)

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`DateTimeInput` registers these variables on its own `.input` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

| CSS Variable                                       | Sass Variable                             | Default                                                                                                                  |
| -------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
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
| `--bulma-datetimeinput-gap` ‡                      | `$datetimeinput-gap`                      | `0.75rem`                                                                                                                |
| `--bulma-datetimeinput-time-card-background` ‡     | `$datetimeinput-time-card-background`     | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-datetimeinput-time-card-border-color` ‡   | `$datetimeinput-time-card-border-color`   | `var(--bulma-border)`                                                                                                    |
| `--bulma-datetimeinput-time-card-radius` ‡         | `$datetimeinput-time-card-radius`         | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-datetimeinput-time-card-shadow` ‡         | `$datetimeinput-time-card-shadow`         | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-datetimeinput-time-card-padding` ‡        | `$datetimeinput-time-card-padding`        | `0.5rem 0.75rem`                                                                                                         |
| `--bulma-datetimeinput-time-overlay-background` ‡  | `$datetimeinput-time-overlay-background`  | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), 0.55)`                                   |
| `--bulma-datetimeinput-time-overlay-blur` ‡        | `$datetimeinput-time-overlay-blur`        | `3px`                                                                                                                    |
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
| `--bulma-input-h`                                  | `$input-h`                                | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s`                                  | `$input-s`                                | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l`                                  | `$input-l`                                | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style`                       | `$input-border-style`                     | `solid`                                                                                                                  |
| `--bulma-input-border-width`                       | `$input-border-width`                     | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l`                           | `$input-border-l`                         | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-border-l-delta`                     | `$input-border-l-delta`                   | `0%`                                                                                                                     |
| `--bulma-input-border-color`                       | `$input-border-color`                     | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta`               | `$input-hover-border-l-delta`             | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta`              | `$input-active-border-l-delta`            | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h`                            | `$input-focus-h`                          | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s`                            | `$input-focus-s`                          | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l`                            | `$input-focus-l`                          | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size`                  | `$input-focus-shadow-size`                | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha`                 | `$input-focus-shadow-alpha`               | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l`                            | `$input-color-l`                          | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l`                       | `$input-background-l`                     | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta`                 | `$input-background-l-delta`               | `0%`                                                                                                                     |
| `--bulma-input-height`                             | `$input-height`                           | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow`                             | `$input-shadow`                           | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color`                  | `$input-placeholder-color`                | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color`                     | `$input-disabled-color`                   | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color`          | `$input-disabled-background-color`        | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color`              | `$input-disabled-border-color`            | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color`         | `$input-disabled-placeholder-color`       | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow`                              | `$input-arrow`                            | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color`                         | `$input-icon-color`                       | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color`                   | `$input-icon-hover-color`                 | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color`                   | `$input-icon-focus-color`                 | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius`                             | `$input-radius`                           | `var(--bulma-radius)`                                                                                                    |

‡ declared on a constituent element: values set via `className`, the `style` prop, or an ancestor are only inherited and lose — target the declaring element in your CSS.

<!-- /bestax:generated cssvars -->

**Item height:** `--bulma-timeinput-wheel-item-height` (`$timeinput-wheel-item-height`) is registered, and nothing reads it. The component sets each wheel item's height inline, taller on small viewports, because the wheels position their items from that height in script. It stays registered so a Sass build that configures it keeps compiling.
