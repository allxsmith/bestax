---
title: DateInput
sidebar_label: DateInput
description: The `DateInput` component is a form input that opens a popover calendar for date selection.
---

# DateInput

## Overview

<!-- bestax:generated overview -->

The `DateInput` component is a form input that opens a popover calendar for date selection.

<!-- /bestax:generated overview -->

A launcher at the end of the line opens the popover, and the calendar icon sits at the start. On a left-to-right page that is the right and the left. You can type directly in the field with segmented keyboard entry. It uses native `Date` and `Intl` only (no extra dependencies), supports month and year pickers, min/max bounds, disabled-date predicates, custom token formats or `Intl.DateTimeFormatOptions`, locale-aware day/month names, an inline mode, and a native `<input type="date">` fallback for touch devices.

---

## Import

<!-- bestax:generated import -->

```tsx
import { DateInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic DateInput

A simple date picker with a popover calendar.

```tsx live
function example() {
  return <DateInput label="Pick a date" placeholder="YYYY-MM-DD" />;
}
```

**Typing-first** — the same example with `openOnFocus={false}`: focusing or clicking the field lets you type; open the popover with the launcher icon (or press `Alt+↓`).

```tsx live
function example() {
  return (
    <DateInput
      label="Type a date"
      placeholder="YYYY-MM-DD"
      openOnFocus={false}
    />
  );
}
```

---

### Controlled

Manage state externally with `value` and `onChange`.

```tsx live
function example() {
  const [value, setValue] = useState<Date | null>(new Date());
  return (
    <Block>
      <DateInput label="Date" value={value} onChange={setValue} />
      <Paragraph mt="2">
        Selected: {value ? value.toDateString() : '—'}
      </Paragraph>
    </Block>
  );
}
```

**Typing-first** — identical, but with `openOnFocus={false}` so focusing just lets you type; the calendar waits behind the launcher icon (or `Alt+↓`).

```tsx live
function example() {
  const [value, setValue] = useState<Date | null>(new Date());
  return (
    <Block>
      <DateInput
        label="Date"
        value={value}
        onChange={setValue}
        openOnFocus={false}
      />
      <Paragraph mt="2">
        Selected: {value ? value.toDateString() : '—'}
      </Paragraph>
    </Block>
  );
}
```

A `value` you set after the picker mounts, such as a date loaded from a server, turns the calendar to its month. So does a form reset that puts a date back. The month doesn't move under someone using the calendar: a popover turns once it closes, and an inline calendar once focus leaves it, unless they've picked another date by then. Safari gives a clicked button no focus, so there an inline calendar can turn while someone pages it with a mouse. Clearing the value leaves the calendar on its month.

---

### Inline

Skip the popover and render the calendar inline.

```tsx live
<DateInput label="Inline calendar" inline defaultValue={new Date()} />
```

On a server-rendered page, an inline calendar marks today once the page hydrates, by the reader's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the reader's can read different months, so give it a date both render the same.

---

### Month and Year Pickers

Set `granularity` to pick a whole month or year instead of a day, for card expiry dates, billing periods or a graduation year. The value is still a `Date`: the first day of the picked month, or 1 January of the picked year. The default `format` follows the granularity (`YYYY-MM`, `YYYY`), and segmented typing skips the segments the granularity doesn't use.

`min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole periods: a month or year can be picked while any day in it can. Below, `min` is today, so earlier months are disabled while this month stays selectable though part of it has passed, and picking it commits its first day.

```tsx live
function example() {
  const [expiry, setExpiry] = useState<Date | null>(null);
  return (
    <Block>
      <DateInput
        label="Card expiry"
        granularity="month"
        format="MM/YY"
        placeholder="MM/YY"
        min={new Date()}
        value={expiry}
        onChange={setExpiry}
        mobileNative={false}
      />
      <Paragraph mt="2">
        Selected: {expiry ? expiry.toDateString() : 'none'}
      </Paragraph>
    </Block>
  );
}
```

:::note Forced to the custom calendar
On touch devices a month picker falls back to `<input type="month">` where the browser has one, and that input ignores `format`. This example forces `mobileNative={false}` so the `MM/YY` format shows there too.
:::

The year picker makes the year list the selection surface, bounded by `min` and `max`:

```tsx live
<DateInput
  label="Graduation year"
  granularity="year"
  min={new Date(1950, 0, 1)}
  max={new Date(2035, 11, 31)}
/>
```

Rendered `inline`, the month grid shows without a popover. The header steps a year at a time, and clicking the year opens the year list to jump further.

```tsx live
<DateInput
  label="Billing period"
  granularity="month"
  inline
  defaultValue={new Date()}
/>
```

---

### Week and Quarter Pickers

`granularity="week"` keeps the day grid and picks a whole week: hover, keyboard focus and the selection cover the week's row, and a click on any of its days picks it. `granularity="quarter"` shows the year's four quarters, with the same year stepper the month grid has. The value is still a `Date`, the first day of the picked week or quarter. A week starts on `firstDayOfWeek`, so the same click gives a Sunday or a Monday depending on it.

```tsx live
function example() {
  const [week, setWeek] = useState<Date | null>(null);
  return (
    <Block>
      <DateInput
        label="Sprint week"
        granularity="week"
        firstDayOfWeek={1}
        weekNumbers
        value={week}
        onChange={setWeek}
        mobileNative={false}
      />
      <Paragraph mt="2">
        Week starting: {week ? week.toDateString() : 'none'}
      </Paragraph>
    </Block>
  );
}
```

The field writes a week as its first day, in the day `format`, and `format` has no token for a week's number. Typing works as free text here, with no segments: type a date, and on `Enter` or as you leave the field the picker takes the week holding it.

A quarter reads `2026-Q3` by default. In a quarter picker's `format` the `Q` token writes the quarter with its letter, and the field types like the month picker's: the year, then a digit from 1 to 4. It writes the `quarter` label, so `labels={{ quarter: 'T' }}` gives `2026-T3` in the field and `T3` in the grid. At any other granularity `Q` is the letter.

```tsx live
function example() {
  const [quarter, setQuarter] = useState<Date | null>(null);
  return (
    <Block>
      <DateInput
        label="Reporting quarter"
        granularity="quarter"
        value={quarter}
        onChange={setQuarter}
      />
      <Paragraph mt="2">
        Quarter starting: {quarter ? quarter.toDateString() : 'none'}
      </Paragraph>
    </Block>
  );
}
```

`min`, `max`, `shouldDisableDate` and `unselectableDates` judge the whole week or quarter, as they do a month. In a week picker that means a day that's disabled on its own still picks its week, so long as some day in the week can be picked.

```tsx live
<DateInput
  label="Quarter"
  granularity="quarter"
  inline
  defaultValue={new Date()}
/>
```

---

### Week Numbers

`weekNumbers` adds a column of week numbers before the days, at any granularity that shows the day grid. A week that starts on Monday is numbered the ISO 8601 way, where week 1 is the one holding 4 January, so the first days of January can sit in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons.

```tsx live
<DateInput
  label="Delivery date"
  weekNumbers
  firstDayOfWeek={1}
  inline
  defaultValue={new Date()}
/>
```

---

### Min and Max

Limit selectable dates to a range. `min` counts in whole days, so `min={new Date()}` allows today, which commits as today at midnight. Nothing before year 1 is in range, as HTML's date inputs hold no earlier year: without a `min` the year list stops there, and a `min` before it counts as 1 January of year 1.

```tsx live
function example() {
  const today = new Date();
  const min = new Date(today.getFullYear(), today.getMonth(), 1);
  const max = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return (
    <DateInput
      label="This month only"
      min={min}
      max={max}
      defaultValue={today}
    />
  );
}
```

:::note iOS native does not enforce `min`/`max` in the picker
On iOS Safari the calendar lets the user pick any date; `min`/`max` only fire at form-submission validation ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open). Pass `mobileNative={false}` for iOS-side enforcement. Android Chrome's native picker does honor them.
:::

**Typing-first** — the same bounds with `openOnFocus={false}`: every keystroke and `↑` / `↓` arrow is clamped to the range (out-of-range candidates are silently rejected), and the launcher icon (or `Alt+↓`) opens the calendar.

```tsx live
function example() {
  const now = new Date();
  const min = new Date(now.getFullYear(), now.getMonth(), 1);
  const max = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return (
    <DateInput
      label="Typing is clamped to this month"
      min={min}
      max={max}
      defaultValue={new Date(now.getFullYear(), now.getMonth(), 15)}
      openOnFocus={false}
    />
  );
}
```

---

### Disabled Dates

Disable specific dates with `shouldDisableDate` (predicate) or `unselectableDates` (array). Blocked dates are disabled in the calendar and rejected during manual typing, the same way `min`/`max` are enforced.

```tsx live
<DateInput
  label="No weekends"
  shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
  mobileNative={false}
/>
```

:::note Forced to the custom calendar
HTML has no equivalent to `shouldDisableDate` or `unselectableDates`, so the OS-native pickers can't block any dates. This example forces `mobileNative={false}` so the rule works on touch devices too; in your app, keep the default `mobileNative="auto"` and also validate in `onChange`.
:::

**Typing-first** — with `openOnFocus={false}` the predicate also vetoes manual entry: typing or arrowing to a weekend is rejected, and the calendar stays tucked behind the launcher icon (or `Alt+↓`).

```tsx live
function example() {
  return (
    <DateInput
      label="Weekends rejected while typing"
      shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
      defaultValue={new Date(2024, 5, 7)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Presets

`presets` lists ready-made dates beside the calendar, above it on a narrow screen. A click picks as a click on the calendar does, through `onChange` and with `closeOnSelect`, and `null` clears the field. One that `min`, `max` or a disabled day rules out is disabled.

Give `value` a function for a date that moves. It runs again on the click, so "Today" picks the right day on a page left open overnight. A preset that was disabled stays so until the picker renders again. The function runs on each render too, so keep it quick, with no side effects.

```tsx live
function DueDate() {
  const daysFromNow = (days: number) => () => {
    const day = new Date();
    day.setDate(day.getDate() + days);
    return day;
  };
  return (
    <DateInput
      label="Due date"
      mobileNative={false}
      presets={[
        { label: 'Today', value: daysFromNow(0) },
        { label: 'Tomorrow', value: daysFromNow(1) },
        { label: 'In a week', value: daysFromNow(7) },
        { label: 'No date', value: null },
      ]}
    />
  );
}
```

The presets belong to the calendar, so a phone's native input doesn't show them, and neither does a field with `popover={false}`. Pass `mobileNative={false}`, as above, to have them on a phone too.

Presets that load later start as `presets={[]}` rather than nothing. That keeps the calendar in place when the list arrives, with its focus.

---

### Custom Format

Use an alternative token format. Supported tokens: `YYYY YY MM M DD D HH H hh h mm m ss s A a`.

```tsx live
<DateInput
  label="Date of birth"
  format="DD/MM/YYYY"
  placeholder="DD/MM/YYYY"
  mobileNative={false}
/>
```

:::note Forced to the custom calendar
The OS-native pickers use the device's locale format and don't render `placeholder` text. This example forces `mobileNative={false}` so the format/placeholder show on touch devices too.
:::

**Typing-first** — the same format with `openOnFocus={false}`: type day-first (typing `/` jumps to the next segment) and reach for the launcher icon (or `Alt+↓`) when you want the calendar.

```tsx live
function example() {
  return (
    <DateInput
      label="DD/MM/YYYY"
      format="DD/MM/YYYY"
      defaultValue={new Date(2024, 5, 7)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Formats

The `format` prop takes a token string or `Intl.DateTimeFormatOptions`. Padded tokens (`YYYY`, `YY`, `MM`, `DD`) keep the field segmented-typeable; `Intl` formats are display-only unless you also pass a custom `parse`.

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput
    label="YYYY-MM-DD (default)"
    defaultValue={new Date(2026, 4, 30)}
    openOnFocus={false}
    mobileNative={false}
  />
  <DateInput
    label="DD/MM/YYYY"
    format="DD/MM/YYYY"
    defaultValue={new Date(2026, 4, 30)}
    openOnFocus={false}
    mobileNative={false}
  />
  <DateInput
    label="MM-DD-YYYY"
    format="MM-DD-YYYY"
    defaultValue={new Date(2026, 4, 30)}
    openOnFocus={false}
    mobileNative={false}
  />
  <DateInput
    label="DD.MM.YY"
    format="DD.MM.YY"
    defaultValue={new Date(2026, 4, 30)}
    openOnFocus={false}
    mobileNative={false}
  />
</Block>
```

:::note Forced to the custom calendar
`format` is ignored by the OS-native pickers (they use the device locale), so these examples set `mobileNative={false}` to show the formats on touch devices too.
:::

For an `Intl.DateTimeFormatOptions` format, supply a `parse` so typed text round-trips to a `Date`:

```tsx live
function example() {
  const parse = (s: string) => {
    const t = Date.parse(s);
    return isNaN(t) ? null : new Date(t);
  };
  return (
    <DateInput
      label="Intl long + custom parse"
      format={{ year: 'numeric', month: 'long', day: 'numeric' }}
      parse={parse}
      defaultValue={new Date(2026, 4, 30)}
      mobileNative={false}
    />
  );
}
```

**Typing-first** — adding `openOnFocus={false}` here shows free-form entry: Intl formats have no segments, so typed text is committed on Enter or blur, and the calendar opens only via the launcher icon (or `↓`).

```tsx live
function example() {
  const parse = (s: string) => {
    const t = Date.parse(s);
    return isNaN(t) ? null : new Date(t);
  };
  return (
    <DateInput
      label="Intl long + custom parse — typing-first"
      format={{ year: 'numeric', month: 'long', day: 'numeric' }}
      parse={parse}
      defaultValue={new Date(2026, 4, 30)}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Launcher Icon

A clickable launcher sits on the **right** and toggles the popover — handy for input-mode (`openOnFocus={false}`) where you type the value and click the icon to open the calendar. Override its glyph with `triggerIconName`, or hide it with `triggerIcon={false}` (the popover still opens on focus / click). The decorative **left** icon is independent: it shows by default, takes its glyph from `iconLeftName`, and is hidden with `iconLeftName=""`.

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput label="Default (left icon + right launcher)" />
  <DateInput label="Custom launcher glyph" triggerIconName="calendar-day" />
  <DateInput label="No launcher" triggerIcon={false} />
  <DateInput label="Left icon hidden" iconLeftName="" />
</Block>
```

**Typing-first** — the same group with `openOnFocus={false}`, where the launcher icon earns its keep; note that the `triggerIcon={false}` instance has no launcher, so its popover is keyboard-only (`Alt+↓`).

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput label="Default (left icon + right launcher)" openOnFocus={false} />
  <DateInput
    label="Custom launcher glyph"
    triggerIconName="calendar-day"
    openOnFocus={false}
  />
  <DateInput
    label="No launcher — popover via Alt+↓ only"
    triggerIcon={false}
    openOnFocus={false}
  />
  <DateInput label="Left icon hidden" iconLeftName="" openOnFocus={false} />
</Block>
```

The launcher gives way to a loading spinner at the same right edge, whether the `DateInput`'s own `isLoading` draws it or a `Control` it sits in does. Inside your own `Control`, set `isLoading` on that `Control`: the `DateInput` renders no `Control` of its own there, so its `isLoading` draws nothing and warns in development.

```tsx live
<Field label="Date">
  <Control iconLeftName="calendar" isLoading>
    <DateInput placeholder="YYYY-MM-DD" />
  </Control>
</Field>
```

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value. It empties the picker, calls `onChange` with `null`, closes the popover and puts focus on the field, without opening the popover again under `openOnFocus`.

```tsx live
<DateInput label="Due date" clearable defaultValue={new Date(2026, 5, 12)} />
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. A phone's native input gets none either, since its own picker has a control that clears it: Reset on iOS, Clear in Chrome on Android. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. With both `editable={false}` and `popover={false}` nothing can fill it again, so there it doesn't. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Manual Keyboard Entry

Focus the input — the **year** segment highlights automatically and you can drive the whole date with the keyboard, never touching the calendar. Press `↑` / `↓` to change a segment, `→` / `←` to move between year, month, and day, or type digits directly. The caret auto-advances over the `-` separators (and typing a separator jumps too). Segment mode activates whenever `format` is a token string with padded tokens (`YYYY`, `YY`, `MM`, `DD`); `Intl.DateTimeFormatOptions` formats and single-character tokens (`Y`, `M`, `D`) fall back to free-form text entry.

These examples use `openOnFocus={false}` so the popover doesn't cover the input — set `openOnFocus={true}` (the default) and both UIs coexist.

:::tip Opening the picker vs. typing
With `openOnFocus={false}` (used here), **clicking the field just lets you type** — the popover does not appear on focus or click. Open the picker by clicking the **launcher icon on the right** (or pressing `Alt+↓`). With the default `openOnFocus={true}`, focusing or clicking the field opens the popover immediately (you can still type while it's open).
:::

#### Basic

```tsx live
function example() {
  return (
    <DateInput
      label="Click in, then arrow or type"
      defaultValue={new Date(2024, 5, 7)}
      openOnFocus={false}
    />
  );
}
```

---

#### Digit entry and auto-advance

Type digits to overwrite the active segment. Auto-advance honors each segment's range: the month advances after a first digit ≥ 2 (no month 20+) but waits after `1` (for 10/11/12); the day advances after ≥ 4 but waits after `3` (for 30/31); the year buffers all four digits. Two-digit values clamp (month → 12, day → the month's length). A month or year typed after the day clamps the day you typed again, so `02292000` in `MM/DD/YYYY` ends on February 29 even though the current year may not have one.

Each key commits, so `onChange` can fire several times while a date is typed, with a year that isn't finished yet. A part that `min`, `max` or a blocked date doesn't allow yet waits for the parts after it, and a whole entry that isn't allowed puts back the value from before it. An empty field starts from today, and the parts nobody typed stay today's: `0517` typed into `MM/DD/YYYY` and left is May 17 of this year. Check the date when the form is submitted rather than on each change.

```tsx live
function example() {
  return (
    <DateInput
      label="Type digits — auto-advance across segments"
      defaultValue={new Date(2024, 5, 7)}
      openOnFocus={false}
    />
  );
}
```

---

#### Controlled with live value

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(() => new Date(2024, 5, 7));
  return (
    <Block>
      <DateInput
        label="Arrow or type — value updates live"
        value={v}
        onChange={setV}
        openOnFocus={false}
      />
      <Paragraph mt="2">Selected: {v ? v.toDateString() : '—'}</Paragraph>
    </Block>
  );
}
```

---

#### Free-form fallback

When `format` is an `Intl.DateTimeFormatOptions` object (or uses single-char tokens), segment mode disables: focusing the input does not highlight a segment.

```tsx live
function example() {
  return (
    <DateInput
      label="Free-form (Intl format)"
      format={{ year: 'numeric', month: 'long', day: 'numeric' }}
      defaultValue={new Date(2024, 5, 7)}
      openOnFocus={false}
    />
  );
}
```

---

### Picker vs Input Modes

Two booleans choose how the field behaves. `editable` controls whether segmented typing is allowed; `popover` controls whether the calendar exists. Both default to `true` (type **and** pick). The four combinations:

| `editable` | `popover` | Behavior                                     |
| ---------- | --------- | -------------------------------------------- |
| `true`     | `true`    | Both — segmented typing + calendar (default) |
| `false`    | `true`    | Picker-only — typing inert, calendar opens   |
| `true`     | `false`   | Input-only — segmented typing, no calendar   |
| `false`    | `false`   | Static display                               |

#### Picker only

Typing is disabled; the calendar still opens on click or focus.

```tsx live
<DateInput label="Picker only" editable={false} defaultValue={new Date()} />
```

#### Input only

Segmented typing with no calendar — handy in dense forms.

```tsx live
<DateInput label="Input only" popover={false} defaultValue={new Date()} />
```

---

### Locale

Day and month names follow the supplied BCP-47 locale via `Intl.DateTimeFormat`, and the day grid's heading writes the month and year in the locale's own order and words, such as 2026年11月 in Japanese.

A [`LocaleProvider`](../../helpers/localeprovider.md) around a picker gives it the provider's locale when it has none of its own, and starts its week on that locale's first day, here Monday:

```tsx live
<LocaleProvider locale="de-DE">
  <DateInput
    label="Liefertermin"
    defaultValue={new Date()}
    mobileNative={false}
  />
</LocaleProvider>
```

With neither, `Intl` uses the runtime's own locale, which on a server render is the server's. An `inline` calendar rendered there names its days in the server's language, and the browser's first render in the reader's, which React reports as a hydration mismatch when they differ. Give it a locale where they can.

The calendar numbers its days and years in the digits its locale writes a date in, so an Egyptian Arabic calendar runs from ١ to ٣٠, and a Japanese one writes 15 where its dates read 15日. With no locale, its own or a provider's, it keeps plain digits. A `-u-nu-` extension picks the digits, as in `ar-EG-u-nu-latn`. The field's token formats keep Latin digits, since typing reads them.

The per-input locales:

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput
    label="ja-JP"
    locale="ja-JP"
    defaultValue={new Date()}
    mobileNative={false}
  />
  <DateInput
    label="fr-FR"
    locale="fr-FR"
    defaultValue={new Date()}
    mobileNative={false}
  />
  <DateInput
    label="de-DE"
    locale="de-DE"
    defaultValue={new Date()}
    mobileNative={false}
  />
</Block>
```

:::note Forced to the custom calendar
The OS-native pickers always use the device's system locale, so these examples set `mobileNative={false}` to show the per-input `locale` on touch devices too.
:::

**Typing-first** — the same locales with `openOnFocus={false}` added: type straight into each field, then compare the localized calendars via the launcher icon (or `Alt+↓`).

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput
    label="ja-JP"
    locale="ja-JP"
    defaultValue={new Date()}
    mobileNative={false}
    openOnFocus={false}
  />
  <DateInput
    label="fr-FR"
    locale="fr-FR"
    defaultValue={new Date()}
    mobileNative={false}
    openOnFocus={false}
  />
  <DateInput
    label="de-DE"
    locale="de-DE"
    defaultValue={new Date()}
    mobileNative={false}
    openOnFocus={false}
  />
</Block>
```

---

### First Day of Week

Set `firstDayOfWeek` to align the grid to Monday-first locales. Inside a [`LocaleProvider`](../../helpers/localeprovider.md) it's set for you, to the first day of the picker's locale, and outside one the week starts on Sunday whatever the `locale`.

```tsx live
<DateInput label="Week starts Monday" firstDayOfWeek={1} mobileNative={false} />
```

:::note Forced to the custom calendar
The OS-native calendars use the device locale for the week start, so `firstDayOfWeek` (and `dayNames`/`monthNames`/`nearbyMonthDays`) are ignored there. This example forces `mobileNative={false}` so the Monday-first grid shows on touch devices too.
:::

**Typing-first** — the same example with `openOnFocus={false}`: type freely, then open the Monday-first grid with the launcher icon (or `Alt+↓`).

```tsx live
<DateInput
  label="Week starts Monday — typing-first"
  firstDayOfWeek={1}
  mobileNative={false}
  openOnFocus={false}
/>
```

---

### Mobile Native

Force the native `<input type="date">` (auto-detected on coarse-pointer + small-viewport devices by default).

```tsx live
<DateInput label="Native picker" mobileNative={true} />
```

:::caution Native picker support varies — iOS lags Android
The OS-native fallback is just an `<input type="date">`, so it inherits each platform's behavior. The custom calendar popover (`mobileNative={false}`) honors every prop on every device.

**Honored on Android Chrome but NOT on iOS Safari:**

- **`min` / `max`** — Android Chrome dims out-of-range dates in the calendar; iOS lets the user pick any date, only firing the constraint at form-submission validation. ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open as of 2026.)

**Ignored on BOTH iOS Safari and Android Chrome (HTML-spec gaps):**

- **`shouldDisableDate`, `unselectableDates`** — HTML has no predicate or array equivalent; native pickers can't evaluate functions.
- **`firstDayOfWeek`, `dayNames`, `monthNames`, `nearbyMonthDays`** — both use the device's system locale and the OS's own calendar layout.
- **`format`, `locale`, `parse`** — both use the device's system locale; per-input overrides are ignored.
- **`placeholder`** — neither renders placeholder text on date inputs.

`granularity="month"` falls back to `<input type="month">`, with the same gaps, but only where the browser implements it: Chromium browsers, Safari on iOS and Firefox for Android do, and desktop Firefox doesn't, so it gets the custom calendar. Desktop Safari accepts the type without drawing a month control, so `mobileNative={true}` there shows a plain text box. HTML has no year input, so `granularity="year"` always renders the custom calendar.

`granularity="week"` falls back to `<input type="week">` where the browser implements it, and only when the week starts on Monday. That input picks ISO 8601 weeks, which start on Monday, so with any other `firstDayOfWeek` the picker renders the custom calendar. HTML has no quarter input, so `granularity="quarter"` always renders the custom calendar too.

If any of these matter, pass `mobileNative={false}` to force the custom calendar popover (works on every device), or duplicate the constraint in `onChange` / server-side validation.
:::

---

### Sizes

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput label="Small" controlSize="small" size="small" />
  <DateInput label="Default" />
  <DateInput label="Medium" controlSize="medium" size="medium" />
  <DateInput label="Large" controlSize="large" size="large" />
</Block>
```

**Typing-first** — every size with `openOnFocus={false}` so focusing just lets you type; the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput
    label="Small"
    controlSize="small"
    size="small"
    openOnFocus={false}
  />
  <DateInput label="Default" openOnFocus={false} />
  <DateInput
    label="Medium"
    controlSize="medium"
    size="medium"
    openOnFocus={false}
  />
  <DateInput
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
  <DateInput label="Primary" color="primary" />
  <DateInput label="Info" color="info" />
  <DateInput label="Success" color="success" />
  <DateInput label="Warning" color="warning" />
  <DateInput label="Danger" color="danger" />
</Block>
```

**Typing-first** — the same palette with `openOnFocus={false}`: click in to type, and use the launcher icon (or `Alt+↓`) for the calendar.

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput label="Primary" color="primary" openOnFocus={false} />
  <DateInput label="Info" color="info" openOnFocus={false} />
  <DateInput label="Success" color="success" openOnFocus={false} />
  <DateInput label="Warning" color="warning" openOnFocus={false} />
  <DateInput label="Danger" color="danger" openOnFocus={false} />
</Block>
```

**Inline:** the calendar carries the color too, on the selected date, today's date and the keyboard focus ring, and rendered inline it shows without opening a popover.

```tsx live
function example() {
  // The 1st of this month (the 2nd when today is the 1st), so the selected
  // date and today's date both show.
  const picked = new Date();
  picked.setDate(picked.getDate() === 1 ? 2 : 1);
  return (
    <Block display="flex" flexWrap="wrap">
      <Block mr="4" mb="4">
        <DateInput label="Link" color="link" inline defaultValue={picked} />
      </Block>
      <Block mr="4" mb="4">
        <DateInput
          label="Success"
          color="success"
          inline
          defaultValue={picked}
        />
      </Block>
      <Block mr="4" mb="4">
        <DateInput label="Danger" color="danger" inline defaultValue={picked} />
      </Block>
    </Block>
  );
}
```

---

### States

```tsx live
<Block display="flex" flexDirection="column">
  <DateInput label="Disabled" disabled />
  <DateInput label="Read only" readOnly defaultValue={new Date()} />
  <DateInput label="Loading" isLoading />
</Block>
```

An `inline` calendar takes both too. `disabled` disables its days and header buttons, as a disabled `Fieldset` around it does. `readOnly` keeps its tab stop, so the keys and the header still move through the dates, but a click, `Enter` or `Space` picks nothing.

---

### Horizontal Field

```tsx live
<DateInput
  label="Date of birth"
  autoComplete="bday"
  horizontal
  placeholder="YYYY-MM-DD"
/>
```

**Typing-first** — the horizontal layout with `openOnFocus={false}`: focusing lets you type straight away, and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
<DateInput
  label="Date of birth"
  autoComplete="bday"
  horizontal
  placeholder="YYYY-MM-DD"
  openOnFocus={false}
/>
```

---

### Context-Aware Rendering

The `DateInput` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly. You can use it standalone with a `label` prop (it wraps itself in a Field), or inside a `Field` / `Control` (it skips rendering its own).

#### Default (with label)

The simplest usage — the component automatically renders its own Field wrapper.

```tsx live
<DateInput label="Date" placeholder="YYYY-MM-DD" />
```

---

#### With Field Wrapper

Wrap in a `Field` when you need manual layout control. The component detects it and skips rendering its own.

A labeled `Field` that holds the DateInput directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the DateInput in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="Date" labelProps={{ htmlFor: 'date-field' }}>
      <Field.Body>
        <Field>
          <DateInput id="date-field" placeholder="YYYY-MM-DD" />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition (e.g. custom icons), wrap in both `Field` and `Control`.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Date"
      labelProps={{ htmlFor: 'date-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="calendar-alt">
            <DateInput id="date-field-control" placeholder="YYYY-MM-DD" />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control`, `DateInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its default left icon is left out there too, without a warning, since you did not set it. An `inline` picker renders no `Control` anywhere, so these props do nothing on it inside a `Control` or out, and it warns about them too.

Inside a `Control` with no `Field` around it, `DateInput` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the date, validates it with a schema, and shows the field's error as the control's `color` and `message`.

The form holds a `Date`. Submit this one empty, then pick or type a day.

```tsx live
import { z } from 'zod';

function VisitForm() {
  const schema = z.object({ day: z.date('Pick a day') });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Visit"
      onSubmit={values => setSaved(values.day.toLocaleDateString())}
    >
      <DateInput bind={form.field('day')} label="Day" openOnFocus={false} />
      <FormSubmit>Book</FormSubmit>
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

The field here has no default value, so the form starts it as `undefined` and the control shows as
empty. A picked day arrives at local midnight. If you send it on as text, write the day from
`getFullYear()`, `getMonth()` and `getDate()`: `toISOString()` is in UTC, where local midnight can
be the day before.

#### Limits on the Date

`min`, `max` and `shouldDisableDate` keep a user from picking a day, and the schema is what refuses
one. A picked day is at midnight, so give `min` a midnight too, or its own day is refused. A phone's native picker can't grey out single days, so check them in both places.

```tsx live
import { z } from 'zod';

function DeliveryForm() {
  const weekend = [0, 6];
  const today = new Date(new Date().setHours(0, 0, 0, 0));
  const schema = z.object({
    day: z
      .date('Pick a delivery day')
      .refine(
        day => !weekend.includes(day.getDay()),
        'We deliver Monday to Friday'
      ),
  });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Delivery" onSubmit={() => {}}>
      <DateInput
        bind={form.field('day')}
        label="Delivery day"
        min={today}
        shouldDisableDate={day => weekend.includes(day.getDay())}
        message="Monday to Friday"
      />
      <FormSubmit>Order</FormSubmit>
    </Form>
  );
}
```

#### Emptying It Again

A field the form holds as `undefined` or `null` shows as empty. The text field has no way to go back
to that once a date is in it ([#2927](https://github.com/allxsmith/bestax/issues/2927)), so give an
optional one a button that sets the field to `null`, and make the schema `z.date().nullable()`.

```tsx live
import { z } from 'zod';

function TaskForm() {
  const schema = z.object({ due: z.date().nullable() });
  const form = useForm({ schema, defaultValues: { due: new Date() } });

  return (
    <Form form={form} aria-label="Task" onSubmit={() => {}}>
      <DateInput bind={form.field('due')} label="Due" />
      <Buttons>
        <FormSubmit>Save</FormSubmit>
        <Button type="button" onClick={() => form.setValue('due', null)}>
          No due date
        </Button>
      </Buttons>
    </Form>
  );
}
```

Typing changes the date a segment at a time, so the form holds each date on the way to the one the
user means. That's another reason to validate on submit.

---

## Keyboard Navigation

### On the input (segmented entry)

Focus the input — the **year** segment highlights automatically and the keyboard alone can drive the full date entry without ever opening the popover. Segment mode activates whenever `format` is a token string with padded tokens (`YYYY`, `YY`, `MM`, `DD`); `Intl.DateTimeFormatOptions` formats and single-character tokens (`Y`, `M`, `D`) fall back to free-form text entry.

| Key                           | Action                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------ |
| `↑` / `↓`                     | Increment / decrement the active segment (year / month / day, wraps in place)  |
| `Alt+↓` / `Alt+↑`             | Open / close the popover, leaving the segment as it is                         |
| `←` / `→`                     | Move to previous / next segment                                                |
| `0`–`9`                       | Overwrite the active segment; auto-advances when no further digit is valid     |
| Separator (`-` `/` `.` space) | Skip to the next segment without inserting the character                       |
| `Backspace`                   | Clear the typed-digit buffer; if already cleared, move to the previous segment |
| `Tab`                         | Clear segment selection so focus moves out naturally                           |
| `Escape`                      | Close the popover                                                              |
| `Enter`                       | Close the popover when `closeOnSelect` (the value is already committed live)   |

Digit auto-advance honors each segment's range: the month advances after a first digit ≥ 2 (no month 20+) but waits after `1` (for 10/11/12); the day advances after ≥ 4 but waits after `3` (for 30/31); the year buffers all four digits. Two-digit values clamp (month → 12, day → the month's length).

Paste a whole date and it replaces the field and commits at once, when it reads in a token `format` or through your `parse` and the picker allows it. A date the browser writes into the field itself, as autofill does, commits the same way, with focus or without. Either keeps the parts of the value the format doesn't show, as typing does. Anything else commits nothing, and a paste that isn't a whole date changes nothing. In free-form entry, a paste or a write into the focused field is typed text, committed on blur or `Enter`, and a write into a field without focus commits as the parse reads it.

In free-form entry there is no segment to step, so a plain `↓` opens the popover as well. Moving from the field to the picker's button, or opening the popover from the keyboard, commits a typed date the picker can read, so the calendar opens on it.

A quarter picker's `Q` segment takes one digit, 1 to 4, and `↑` / `↓` step it in place. A week picker has no segments: its field is free-form text, read on blur or `Enter` as the week holding the typed date.

### On the popover calendar

The day grid's keys work the same on an `inline` calendar, minus opening and closing.

| Key                   | Action                        |
| --------------------- | ----------------------------- |
| `Enter`               | Select focused                |
| `Escape` / `Alt+↑`    | Close popover                 |
| `←` / `→`             | Move focused date by ±1 day   |
| `↑` / `↓`             | Move focused date by ±7 days  |
| `PageUp` / `PageDown` | Move focused date by ±1 month |
| `Shift+PageUp/Down`   | Move focused date by ±1 year  |
| `Home` / `End`        | Jump to start / end of week   |
| `Space`               | Select focused date           |
| `Tab`                 | Move focus to next control    |

At `granularity="week"` the keys move a day at a time in the same way, and `Enter` or `Space` selects the focused day's week.

### On the month grid (`granularity="month"`)

The month grid follows the day grid, a month per cell in rows of three. Months with no selectable day are skipped.

| Key                   | Action                                  |
| --------------------- | --------------------------------------- |
| `←` / `→`             | Move focus by ±1 month, across years    |
| `↑` / `↓`             | Move focus by ±1 row                    |
| `PageUp` / `PageDown` | Move focus by ±1 year                   |
| `Home` / `End`        | Jump to the first / last month of a row |
| `Enter` / `Space`     | Select the focused month                |
| `Escape` / `Alt+↑`    | Close the popover                       |

### On the quarter grid (`granularity="quarter"`)

The quarter grid takes the month grid's keys, with a quarter per cell in one row. Quarters with no selectable day are skipped.

| Key                   | Action                                     |
| --------------------- | ------------------------------------------ |
| `←` / `→`             | Move focus by ±1 quarter, across years     |
| `↑` / `↓`             | Move focus to the same quarter ±1 year     |
| `PageUp` / `PageDown` | Move focus by ±1 year                      |
| `Home` / `End`        | Jump to the first / last quarter of a year |
| `Enter` / `Space`     | Select the focused quarter                 |
| `Escape` / `Alt+↑`    | Close the popover                          |

### On the year list opened from the header (`granularity="day"` or `"month"`)

Clicking the month and year in the header, or the year over the month or quarter grid, opens the year list to jump to another year. Its keys move focus only, so the grid behind it stays where it was until a year is picked.

| Key               | Action                                                                    |
| ----------------- | ------------------------------------------------------------------------- |
| `←` / `→`         | Move focus by ±1 year                                                     |
| `↑` / `↓`         | Move focus by ±1 row                                                      |
| `Home` / `End`    | Jump to the first / last year in the list                                 |
| `Enter` / `Space` | Jump to the focused year and go back to the grid                          |
| `Escape`          | Go back to the grid without jumping; a second `Escape` closes the popover |
| `Alt+↑`           | Close the popover                                                         |

### On the year list (`granularity="year"`)

| Key                | Action                                    |
| ------------------ | ----------------------------------------- |
| `←` / `→`          | Move focus by ±1 year                     |
| `↑` / `↓`          | Move focus by ±1 row                      |
| `Home` / `End`     | Jump to the first / last year in the list |
| `Enter` / `Space`  | Select the focused year                   |
| `Escape` / `Alt+↑` | Close the popover                         |

---

## Form Submission

`DateInput` participates in HTML form submission. Pass a `name` and the text field submits the text it displays, in its `format`. The native input on touch devices submits the ISO value (`YYYY-MM-DD`, `YYYY-MM` at month granularity, or `YYYY-Www` at week granularity), and an `inline` calendar, which has no visible input, submits it from a hidden `<input>` (`YYYY-MM-DD`, `YYYY-MM` or `YYYY`, and for a week or a quarter its first day as `YYYY-MM-DD`). That hidden input submits even while the picker is `disabled`.

| Prop       | Description                                                  |
| ---------- | ------------------------------------------------------------ |
| `name`     | Form field name.                                             |
| `form`     | Optional id of the form the input belongs to.                |
| `required` | Marks the field as required for native HTML form validation. |

```tsx live
function DateInputFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <DateInput
        name="booking"
        label="Booking date"
        defaultValue={new Date()}
        required
      />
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
- Popover panel has `role="dialog"` with an accessible name. Opening it puts focus on the focused date, month or year.
- An `inline` picker has no input for its `label` to name, so its root is a `role="group"` the `label` names through `aria-labelledby` and its `message` describes. A labeled `Field` around it names it the same way, unless the `Field` is `grouped` or `hasAddons`, or a label is wired by hand with `labelProps.htmlFor`. An `aria-label` or `aria-labelledby` you give it names it instead. With no name it stays a plain `div`, and its grid or year list inside keep their own names.
- Closing the popover with `Escape` or a pick returns focus to the input, whether the input or the launcher opened it. Under `openOnFocus` that returning focus leaves the popover closed; focusing or clicking the input again opens it. Dismissing without a pick commits nothing: an empty field stays empty, and leaving afterwards commits only what you typed.
- Calendar uses `role="grid"` with cells as `role="gridcell"`. Its first row holds the weekday names as `role="columnheader"`s, each named by the full weekday in the picker's locale, so a screen reader can name the weekday as focus moves to another column. A server-rendered calendar adds those full names once the page hydrates, and with `dayNames` the columns are named by the names you give instead. Each day keeps its number as its name.
- With `nearbyMonthDays` off, the calendar leaves a nearby month's days blank, and a week with no day on show keeps its place, so the grid keeps its height, and is hidden from assistive technology rather than read as an empty row. A blank day is still a cell of its week, an empty one with no name, so the days after it keep their weekday's column. The device's own picker, which `mobileNative` opens on a touch device, draws its own grid.
- Days expose `aria-selected`, `aria-disabled`, and `aria-current="date"` for today. On a server-rendered page, today's day, month and year get it once the page hydrates, so the reader's clock decides which.
- In forced colors (Windows' contrast themes), the fill that marks the selected day, month or year, and the year the header's year list is on, is replaced, so bestax's styles draw it in the system's highlight colors there, or in the system's color for a disabled control when it's disabled.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors, a disabled day, month or year, a disabled month or arrow button in the header, and a disabled launcher draw in the system's color for a disabled control, at full strength rather than faded.
- A `disabled` inline calendar puts `aria-disabled="true"` on its grid or year list and disables every button in it. A `readOnly` one puts `aria-readonly="true"` on the grid or year list it picks from, and keeps its tab stop and keys.
- Roving `tabindex` keeps a single grid cell focusable at a time, and focus moves with it, inline as in the popover. When the focused date is disabled, that cell is the nearest enabled day of the month.
- Closing the year list opened from the header, with a pick or `Escape`, puts focus back on the grid's tab stop, inline as in the popover.
- The month grid is a `role="grid"` of `role="row"`s, labelled by the year in its header. Each month cell carries the full month name as its accessible name, `aria-current="date"` for this month and `aria-disabled` for a month with no selectable day.
- The year list is a `role="listbox"`, named by the `chooseYear` label where it is the selection surface and by the heading that opens it otherwise. As the selection surface its options take `aria-selected` from the value's year rather than from focus, which roves through the list. When the focused year is disabled, the nearest enabled year takes the tab stop, so `Tab` still reaches the list.
- The launcher and popover are named "Choose week", "Choose month", "Choose quarter" or "Choose year" to match the granularity; override them, and the month and quarter grids' "Previous year" / "Next year" buttons, through `labels` (`chooseWeek`, `chooseMonth`, `chooseQuarter`, `chooseYear`, `prevYear`, `nextYear`).
- At `granularity="week"` the grid stays a grid of days. Every day of the picked week has `aria-selected="true"`, so the grid is `aria-multiselectable`, and a day is `aria-disabled` only when no day of its week can be picked. The week's row takes the hover fill and, around the focused day's own ring, the focus ring, where the browser supports `:has()`.
- The quarter grid is a `role="grid"` with one `role="row"`, labelled by the year in its header. Each quarter is named by the text it shows ("Q3"), whose letter comes from the `quarter` label and is the one the field writes, with `aria-current="date"` for this quarter and `aria-disabled` for a quarter with no selectable day.
- With `weekNumbers`, each week's row starts with a `role="rowheader"` named by the `week` label and its number ("Week 51"), and the column has a `role="columnheader"` named by that label. The numbers aren't buttons and take no focus. A week with no day on show has no number.
- Honors `prefers-reduced-motion` (skip popover fade-in).
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the field and the launcher. Pressing it puts focus on the field, so focus isn't lost as the button goes away.
- On a right-to-left page the launcher sits at the end of the line and the calendar icon at the start, and the previous-month chevron points right. The month names follow the page.
- A panel that would run past the left or right edge of the screen, as on a phone with the
  field mid-row, keeps its corner and moves sideways just far enough to fit, or, wider than
  the screen, to the edge its text starts from.
- The `message` describes the input through `aria-describedby`, so a screen reader reads it when the input takes focus. Ids you pass in `aria-describedby` go on the container with the other attributes, except on a phone's native input, which lists them first. An `inline` picker has no input, so there the message describes the picker's group, when something names it.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.
- `aria-invalid` and `aria-errormessage` go on the input, while the other attributes you pass go on the container, so a screen reader hears the input is invalid when it takes focus. An `inline` picker has no input, and they stay on its container.
- The input takes its name from `label`, from a labeled `Field` that isn't `grouped` or `hasAddons` around a `DateInputBase` with no `id` of its own, or from a `<label htmlFor>` of your own pointing at the `id` you give it. `aria-label` and `aria-labelledby` go on the container with the other attributes you pass, so they don't name the input, except on the native input `mobileNative` renders, which takes them itself. An `inline` picker has no input to name.
- A date of birth takes `autoComplete="bday"`, which goes on the field, so the browser and assistive technology know what it asks for (WCAG 1.3.5). Without a token the text field turns autocomplete off, since the browser's own suggestions would cover the calendar. A date that autofill writes commits when it reads in the token `format` (the default one when `format` is `Intl` options) or through your `parse`. One it can't read, or that `min`, `max` or a blocked day rules out, isn't committed, as with typing: the field shows it as written, and submits it under a `name`, until focus next leaves the field.
- `presets` are a list named "Presets" (`labels.presets`), each one a `button`, so a screen reader says how many there are. The list comes before the calendar in the tab order, though opening the popover still puts focus on the calendar. A preset that can't be picked is `disabled`, and in forced colors it draws in the system's color for a disabled control.

---

## Related Components

- [TimeInput](./timeinput.md) - Time-of-day picker with a spinner.
- [DateTimeInput](./datetimeinput.md) - Combined date + time picker.
- [Input](../input.md) - For basic text input.

---

## Additional Resources

- [Storybook: DateInput Stories](https://bestax.io/storybook/?path=/story/form-dateinput)

:::tip Pro Tip
Use `inline` instead of the popover when you have vertical room to spare — booking grids and dashboards feel more direct without the open/close ceremony.
:::

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------- | -------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `React.ReactNode`                                                                | —                | Field label (component auto-wraps in a `Field` if not already inside). Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In `inline` mode, where there's no input, it names the picker instead, which is then a `role="group"`, through `aria-labelledby`, unless `labelProps.htmlFor` wires it by hand. An `aria-label` or `aria-labelledby` you set names the picker over it, and an `aria-labelledby` key counts even when undefined. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Inline, that `Field`'s label names the picker's group whatever the `id`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `horizontal`        | `boolean`                                                                        | `false`          | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `iconLeft`          | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `iconRight`         | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `iconRightName`     | `string`                                                                         | —                | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `iconLeftSize`      | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `iconRightSize`     | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `hasIconsLeft`      | `boolean`                                                                        | `false`          | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `hasIconsRight`     | `boolean`                                                                        | `false`          | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isLoading`         | `boolean`                                                                        | `false`          | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `triggerIcon`       | `boolean`                                                                        | `true`           | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a spinner shows at the same right edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `isExpanded`        | `boolean`                                                                        | `false`          | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `controlSize`       | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `message`           | `React.ReactNode`                                                                | —                | Help or validation text under the input. It describes the input through `aria-describedby`; inline, with no input, it describes the picker's group when something names it. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `fieldClassName`    | `string`                                                                         | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `controlClassName`  | `string`                                                                         | —                | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `bind`              | `FieldBinding<Date \| null \| undefined>`                                        | —                | Ties the date to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `Date`, or `null` for none, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `value`             | `Date` \| `null`                                                                 | —                | Controlled selected date. A typed change you turn down, by leaving `value` as it was, stays on show while the user is in the field, and the field shows `value` again once they leave it. That happens after `onBlur` has run, so in a blur handler `event.target.value` is still the typed text. Go by the `value` you hold there. The calendar turns to a `value` you set later, or once the user has left the calendar if they're in it then.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `defaultValue`      | `Date` \| `null`                                                                 | —                | Initial date for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onChange`          | `(d: Date \| null) => void`                                                      | —                | Fired when the value changes. A day picked in the calendar, by click or by key, arrives at local midnight. Typing with a token `format` commits on each key, so a year arrives digit by digit, and in an empty field the parts not typed yet are today's: a date typed halfway and left is a whole value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onOpen`            | `() => void`                                                                     | —                | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onClose`           | `() => void`                                                                     | —                | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `min`               | `Date`                                                                           | —                | Earliest selectable date. Its time of day doesn't count, so `min={new Date()}` allows today, which commits as today at midnight. A `min` before year 1 is raised to 1 January of year 1, where the range starts without one too: HTML's date and month inputs hold no earlier year, so the calendar and typing stop there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `max`               | `Date`                                                                           | —                | Latest selectable date.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disabled`          | `boolean`                                                                        | `false`          | Disable the input. An `inline` calendar disables its days and header buttons, but its hidden input still submits the value, where a disabled input submits nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `readOnly`          | `boolean`                                                                        | `false`          | Make the input read-only. An `inline` calendar still moves through the dates by key and by its header, but a click, Enter or Space picks nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `placeholder`       | `string`                                                                         | —                | Placeholder text for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `granularity`       | `'day'` \| `'week'` \| `'month'` \| `'quarter'` \| `'year'`                      | `'day'`          | What the calendar shows and what a selection means: `'day'` shows the day grid, `'week'` the day grid too, where a pick takes the whole week, `'month'` a grid of the focused year's months whose header steps a year at a time, `'quarter'` that year's four quarters the same way, and `'year'` the year list. A week, month, quarter or year value is the first day of that period at local midnight, so `onChange` gets `new Date(2026, 5, 1)` for June 2026, `new Date(2026, 3, 1)` for its second quarter, and for a week the day it starts on by `firstDayOfWeek`. A `value` elsewhere in the period shows as that period and stays as given until the user picks a period or types a different one. `min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole periods: a period can be picked while any day in it can, so a `min` of 15 June still allows June, and June commits as 1 June, earlier than that `min`. In a week picker a day that is disabled on its own still picks its week. The default `format` follows the granularity (`'YYYY-MM'`, `'YYYY-Q'`, `'YYYY'`); a custom `format` with finer tokens still renders them, but typing skips them. A week is written as its first day, `'YYYY-MM-DD'`, and `format` has no token for a week's number. Its field takes a typed date as free text, with no segments, and reads it on Enter or as the field is left, as the week holding that date. `firstDayOfWeek`, `dayNames`, `nearbyMonthDays` and `weekNumbers` only affect the day grid, and an `inline` calendar's hidden form value is `YYYY-MM` or `YYYY`, or for a week or a quarter its first day, `YYYY-MM-DD`. The `labels` keys `chooseWeek` / `chooseMonth` / `chooseQuarter` / `chooseYear` name the launcher and popover, `prevYear` / `nextYear` the month and quarter grids' header buttons, and `quarter` is what a quarter's cell writes before its number. |
| `format`            | `Intl.DateTimeFormatOptions` \| `string`                                         | `'YYYY-MM-DD'`   | Token format string or `Intl.DateTimeFormat` options. Defaults to `'YYYY-MM-DD'`, or to `'YYYY-MM'` / `'YYYY-Q'` / `'YYYY'` when `granularity` is `'month'` / `'quarter'` / `'year'`. At `'quarter'` the `Q` token writes the quarter with its letter, `Q3`, so a quarter's format can't hold a literal capital Q. At any other granularity `Q` is the letter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `parse`             | `(s: string) => Date \| null`                                                    | —                | Custom parser (use when `format` is `Intl.DateTimeFormatOptions`). Enter and leaving the field call it only if the user changed the text, so focus passing through commits nothing and the value keeps what the format leaves out, such as the time of day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `locale`            | `string`                                                                         | —                | BCP-47 locale tag for day/month names, the digits the calendar numbers its days and years in, and Intl formatting. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the calendar numbers its days and years in plain digits. On a server render that locale is the server's, so an `inline` calendar rendered there names its days in the server's language and the browser's own render names them in the browser's: give it a locale, here or through a `LocaleProvider`, where the two can differ. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `inline`            | `boolean`                                                                        | `false`          | Render the calendar inline (no popover). On a server-rendered page it marks today once the page hydrates, by the browser's clock rather than the server's. With no `value` or `defaultValue` it opens on the month the clock reads, and around the end of a month the server's clock and the browser's can read different months, so give it a date both render the same. Inline, the root is a `role="group"` when something names it: a labeled `Field` around it that isn't `grouped` or `hasAddons` and has no `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give it. The `message` of a wrapper around it describes it then.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `mobileNative`      | `boolean` \| `'auto'`                                                            | `'auto'`         | Use `<input type="date">` on coarse-pointer + small-viewport devices. At `'month'` granularity it uses `<input type="month">` where the browser implements one, as Chromium browsers, Safari on iOS and Firefox for Android do, and the calendar where it doesn't, as in desktop Firefox. Desktop Safari accepts the type but draws no month control, so forcing `true` there shows a plain text box. At `'week'` granularity it uses `<input type="week">` where the browser implements one, and only when the week starts on Monday, since that input picks ISO 8601 weeks, which do: with any other `firstDayOfWeek` it renders the calendar. HTML has no quarter or year input, so those granularities always render the calendar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `editable`          | `boolean`                                                                        | `true`           | Allow segmented keyboard typing in the input (type the date directly, auto-advancing across segments). `false` makes the field picker-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `popover`           | `boolean`                                                                        | `true`           | Whether the calendar popover exists. `false` makes the field input-only (segmented typing, no popover).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `openOnFocus`       | `boolean`                                                                        | `true`           | Open the popover when the input is focused. Focus that a closing popover hands back to the input leaves it closed. Dismissing it commits nothing: an empty field stays empty, and leaving afterwards commits only what was typed since. With it off, the launcher or Alt+ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `closeOnSelect`     | `boolean`                                                                        | `true`           | Close the popover after a date is selected.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `presets`           | `PickerPreset<Date \| null>[]`                                                   | —                | Ready-made dates to pick from a list of buttons, such as "Today". They sit in the popover, or beside an `inline` calendar, and above it on a narrow screen, so a native input (`mobileNative`) has none. A click picks as a click on the calendar does: it goes through `onChange` and follows `closeOnSelect`. `null` clears the field. One the calendar can't pick, outside `min` and `max` or disabled, is disabled. Give `value` a function for a date that moves, so it's worked out on the click.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`  | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `appendToBody`      | `boolean`                                                                        | `false`          | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Bulma color modifier for the input, also carried by the calendar, where it colors the selected date. Today's date and the keyboard focus ring take the color's `-on-scheme` variant, which Bulma adjusts to contrast with the background, so pale colors stay readable. Unset, the calendar uses its `--bulma-dateinput-*` variables, which follow `primary` the same way by default. Forced colors (Windows' contrast themes) replaces the fill, so there the selected date is drawn in the system's highlight colors instead, whatever the color, which needs bestax's CSS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `isRounded`         | `boolean`                                                                        | `false`          | Render the input with rounded corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `shouldDisableDate` | `(d: Date) => boolean`                                                           | —                | Predicate to disable specific dates (e.g. weekends). Blocked dates are also rejected during manual typing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `unselectableDates` | `Date[]`                                                                         | —                | Convenience array of disabled dates; merged with `shouldDisableDate`. Matched by calendar day and also rejected during manual typing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `firstDayOfWeek`    | `0` \| `1` \| `2` \| `3` \| `4` \| `5` \| `6`                                    | `0`              | Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`, it is the first day of the week in the picker's locale, its own `locale` or else the provider's, such as Monday for `"de"`. Elsewhere, with no locale from either, or with seven `dayNames` of your own, it is Sunday: set it with `dayNames` to start the week on another day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `dayNames`          | `string[]`                                                                       | —                | Override the 7 day-name labels (in calendar order, post-rotation). They are shown exactly as given, from the first column, so they have to start on the day the week does. With them, an unset `firstDayOfWeek` stays Sunday even inside a `LocaleProvider`, so names written Sunday first keep matching their columns; to start on the locale's day, set `firstDayOfWeek` too and list the names from that day. They also name the columns for assistive technology. Without them each column is named by its full weekday in the picker's locale, which a server-rendered calendar adds once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `monthNames`        | `string[]`                                                                       | —                | Override the 12 month-name labels. With them the day grid's heading reads the name, a space and the year, whatever order the locale writes a month and its year in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `nearbyMonthDays`   | `boolean`                                                                        | `true`           | Show dimmed dates from adjacent months in the grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `weekNumbers`       | `boolean`                                                                        | `false`          | Add a column of week numbers before the day grid's days, at any granularity that shows it. A week that starts on Monday is numbered as ISO 8601 numbers it, where week 1 is the one holding 4 January, so the first days of January can fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't buttons: at `'week'` granularity a week is picked by any of its days.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `iconLeftName`      | `string`                                                                         | `'calendar'`     | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `clearable`         | `boolean`                                                                        | `false`          | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `null`, closes the popover and puts focus on the field. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`, and a native mobile input gets none. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `triggerIconName`   | `string`                                                                         | `'chevron-down'` | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `labels`            | `PickerLabels`                                                                   | —                | Optional translatable string overrides (ARIA labels, button text).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `name`              | `string`                                                                         | —                | Form field name. The text field submits the text it displays. The native input on touch devices submits the ISO value (`YYYY-MM-DD`, `YYYY-MM` at month granularity, or `YYYY-Www` at week granularity), and an `inline` calendar, which has no visible input, submits it from a hidden input (`YYYY-MM-DD`, `YYYY-MM` or `YYYY`, and for a week or a quarter its first day as `YYYY-MM-DD`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `form`              | `string`                                                                         | —                | Form id the input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `autoComplete`      | `string`                                                                         | `off`            | An autofill token for the field, such as `bday` for a date of birth, so the browser and assistive technology know what it asks for. On the text field it's `off` unless you give one, since the browser's own suggestions would cover the calendar. The native input on touch devices takes yours too, and the browser's default without one, and an `inline` calendar, with no field, takes none. A date that autofill writes commits when it reads in the token `format` (the default one when `format` is `Intl` options) or through your `parse`. One it can't read, or that `min`, `max` or a blocked day rules out, isn't committed, as with typing: the field shows it as written, and submits it under a `name`, until focus next leaves the field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `required`          | `boolean`                                                                        | `false`          | Marks the input as required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `className`         | `string`                                                                         | —                | Additional CSS classes for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`               | `React.Ref<HTMLInputElement>`                                                    | —                | Forwarded to the underlying `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onFocus`           | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onBlur`            | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`               | All standard `<input>` attributes and Bulma helper props                         | —                | Helper props go on the `.dateinput-container` `<div>`, with `className` and the other attributes, except that the background helpers go on the `<input>`, and the text helpers on both, since Bulma's `.input` sets its own background and font, and the popover inside the `<div>` takes the text ones. Inline they all go on the `<div>`, and on the native mobile input, on the `<input>`. Among the other attributes, `aria-label`, `aria-labelledby` and `aria-describedby` go on the `<div>` too, so they don't name or describe the `<input>`, except the native one `mobileNative` renders. Name it with `DateInput`'s `label`; with a labeled `Field` that isn't `grouped` or `hasAddons`, if you give it no `id`; or with an `id` and a `<label htmlFor>` of your own. Describe it with `DateInput`'s `message`: `DateInputBase` on its own has no way to describe it. Inline there is no `<input>` to name. See [Helper Props](../../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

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

`DateInput` registers these variables on its own `.input` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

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
| `--bulma-picker-popover-z-index` ‡                 | `$picker-popover-z-index`                 | `30`                                                                                                                     |
| `--bulma-picker-popover-background` ‡              | `$picker-popover-background`              | `var(--bulma-scheme-main)`                                                                                               |
| `--bulma-picker-popover-radius` ‡                  | `$picker-popover-radius`                  | `var(--bulma-radius-large)`                                                                                              |
| `--bulma-picker-popover-shadow` ‡                  | `$picker-popover-shadow`                  | `0 8px 24px hsla(0, 0%, 0%, 0.18)`                                                                                       |
| `--bulma-picker-popover-border-color` ‡            | `$picker-popover-border-color`            | `var(--bulma-border)`                                                                                                    |
| `--bulma-picker-popover-padding` ‡                 | `$picker-popover-padding`                 | `0.75rem`                                                                                                                |
| `--bulma-picker-popover-offset` ‡                  | `$picker-popover-offset`                  | `4px`                                                                                                                    |
| `--bulma-picker-popover-animation-duration` ‡      | `$picker-popover-animation-duration`      | `0.15s`                                                                                                                  |
| `--bulma-picker-popover-months-max-width` ‡        | `$picker-popover-months-max-width`        | `calc(100vw - 2rem)`                                                                                                     |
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
