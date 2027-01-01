---
title: TimeInput
sidebar_label: TimeInput
description: The `TimeInput` component is a form input that opens a popover spinner for time-of-day selection.
---

# TimeInput

## Overview

<!-- bestax:generated overview -->

The `TimeInput` component is a form input that opens a popover spinner for time-of-day selection.

<!-- /bestax:generated overview -->

A launcher at the end of the line opens the popover, and the clock icon sits at the start. On a left-to-right page that is the right and the left. You can type directly in the field with segmented keyboard entry. The wheels stay left to right, so 10:30 does not read backwards. It supports 12-hour and 24-hour formats, optional seconds, custom hour/minute/second increments, min/max bounds, an unselectable-times predicate, and a native `<input type="time">` fallback for touch devices.

---

## Import

<!-- bestax:generated import -->

```tsx
import { TimeInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic TimeInput

```tsx live
<TimeInput label="Time" placeholder="HH:MM" />
```

**Typing-first** — the same example with `openOnFocus={false}`: focusing or clicking the field lets you type; open the popover with the launcher icon (or press `Alt+↓`).

```tsx live
<TimeInput label="Time" placeholder="HH:MM" openOnFocus={false} />
```

---

### Controlled

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(() => {
    const d = new Date();
    d.setHours(13, 45, 0, 0);
    return d;
  });
  return (
    <Block>
      <TimeInput label="Departure" value={v} onChange={setV} />
      <Paragraph mt="2">Selected: {v ? v.toLocaleTimeString() : '—'}</Paragraph>
    </Block>
  );
}
```

**Typing-first** — the same controlled example with `openOnFocus={false}`: focus and type freely; the launcher icon on the right (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(() => {
    const d = new Date();
    d.setHours(13, 45, 0, 0);
    return d;
  });
  return (
    <Block>
      <TimeInput
        label="Departure"
        value={v}
        onChange={setV}
        openOnFocus={false}
      />
      <Paragraph mt="2">Selected: {v ? v.toLocaleTimeString() : '—'}</Paragraph>
    </Block>
  );
}
```

---

### 12-hour Format

`hourFormat="12"` adds an AM/PM column to the wheels.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="12-hour"
      hourFormat="12"
      defaultValue={v}
      mobileNative={false}
    />
  );
}
```

:::note Forced to the custom wheel
The OS-native pickers use the device's clock setting (12h/24h), so `hourFormat` is ignored there. This example forces `mobileNative={false}` so the 12-hour format shows on touch devices too.
:::

**Typing-first** — identical, but with `openOnFocus={false}` so focusing lets you type (press `a` / `p` on the AM/PM segment); the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="Press a / A / p / P on AM-PM"
      hourFormat="12"
      defaultValue={v}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### 24-hour Format

The default. Hours run 00–23.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="24-hour"
      hourFormat="24"
      defaultValue={v}
      mobileNative={false}
    />
  );
}
```

:::note Forced to the custom wheel
Same as above — the OS-native pickers follow the device clock setting. This example forces `mobileNative={false}` to show 24-hour on touch devices.
:::

**Typing-first** — the same 24-hour example with `openOnFocus={false}`: click in and type the time; the launcher icon (or `Alt+↓`) brings up the popover.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="24-hour"
      hourFormat="24"
      defaultValue={v}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### With Seconds

Adds a third spinner column.

```tsx live
function example() {
  const v = new Date();
  v.setHours(10, 20, 30, 0);
  return (
    <TimeInput
      label="With seconds"
      enableSeconds
      defaultValue={v}
      mobileNative={false}
    />
  );
}
```

:::caution iOS Safari has no seconds wheel (Android Chrome does)
This example forces `mobileNative={false}` so the seconds wheel shows on every device.
**Android Chrome** renders a seconds spinner in its native time picker when `step < 60` (which our component sets when `enableSeconds` is true). **iOS Safari** has no seconds wheel under any circumstances — Apple's native picker UI is hard-locked to hour/minute spinners regardless of `step`. The input value can carry seconds entered programmatically, but iOS users can't pick them in the wheel. If you need a seconds wheel on iOS, pass `mobileNative={false}` to force the custom wheel popover. See [Mobile Native](#mobile-native) below for the full iOS-vs-Android picker support matrix.
:::

**Typing-first** — the same example plus `openOnFocus={false}`: type across the hours / minutes / seconds segments, and open the popover with the launcher icon (or `Alt+↓`).

```tsx live
function example() {
  const v = new Date();
  v.setHours(10, 20, 30, 0);
  return (
    <TimeInput
      label="Tab through hours / minutes / seconds"
      enableSeconds
      defaultValue={v}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Increment Steps

Pair `incrementMinutes` with min/max for slot-style pickers.

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 30, 0, 0);
  return (
    <TimeInput
      label="15-minute slots"
      incrementMinutes={15}
      defaultValue={v}
      mobileNative={false}
    />
  );
}
```

:::note Forced to the custom wheel
iOS Safari shows every minute regardless of `step`. This example forces `mobileNative={false}` so the 15-minute stepping is enforced on every device.
:::

**Typing-first** — the same example with `openOnFocus={false}`: increments only step the wheels, not typing — typed values are free-grained — so open the stepped wheels with the launcher icon (or `Alt+↓`).

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 30, 0, 0);
  return (
    <TimeInput
      label="15-minute wheels — typing is free-grained"
      incrementMinutes={15}
      defaultValue={v}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Min and Max

Restrict to a time-of-day range.

```tsx live
function example() {
  const today = new Date();
  const min = new Date(today);
  min.setHours(9, 0, 0, 0);
  const max = new Date(today);
  max.setHours(17, 0, 0, 0);
  const dv = new Date(today);
  dv.setHours(12, 0, 0, 0);
  return (
    <TimeInput
      label="Office hours: 09:00 — 17:00"
      min={min}
      max={max}
      defaultValue={dv}
    />
  );
}
```

:::note iOS native does not enforce `min`/`max` in the picker
On iOS Safari the picker UI lets the user spin to any time; `min`/`max` only fire at form-submission validation ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open). Pass `mobileNative={false}` for iOS-side enforcement. Android Chrome's native picker does honor them.
:::

**Typing-first** — the same bounds with `openOnFocus={false}`: typed entry is clamped to the window just like the wheels; open the popover with the launcher icon (or `Alt+↓`).

```tsx live
function example() {
  const at = (h: number, m: number) => {
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  };
  return (
    <TimeInput
      label="Typed entry clamped to 09:00 – 17:00"
      min={at(9, 0)}
      max={at(17, 0)}
      defaultValue={at(12, 0)}
      openOnFocus={false}
    />
  );
}
```

---

### Unselectable Times

Skip times that match a predicate. Blocked values render dimmed in the wheel so the constraint is visible, the per-item button gets the `disabled` attribute (so clicks no-op), and keyboard / wheel scrolling automatically advances past them via the `nextValid` lookahead. The disabled state is dynamic — it's evaluated against the _other_ columns' current values, so e.g. a predicate that blocks only `12:00–12:59` leaves all minutes enabled once the user moves the hour off 12. Manual typing also rejects blocked times, the same way `min`/`max` are enforced.

The rule gets a whole `Date`: each time on the value's date, or on today's with no value. So a rule that compares dates, such as `d => d < new Date()`, blocks every time of a value from an earlier day.

```tsx live
function example() {
  const v = new Date();
  v.setHours(11, 30, 0, 0);
  return (
    <TimeInput
      label="Lunch hour blocked"
      unselectableTimes={d => d.getHours() === 12}
      defaultValue={v}
      mobileNative={false}
    />
  );
}
```

:::note Forced to the custom wheel
HTML has no predicate equivalent, so the OS-native pickers can't block any times. This example forces `mobileNative={false}` so the rule works on touch devices; in your app keep `mobileNative="auto"` and also validate in `onChange`.
:::

**Typing-first** — the same predicate with `openOnFocus={false}`: typing or arrowing into a blocked time is rejected just like in the wheels, and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  const v = new Date();
  v.setHours(11, 30, 0, 0);
  return (
    <TimeInput
      label="Lunch hour rejected while typing"
      unselectableTimes={d => d.getHours() === 12}
      defaultValue={v}
      mobileNative={false}
      openOnFocus={false}
    />
  );
}
```

---

### Manual Keyboard Entry

Focus the input — the **hours** segment highlights automatically and the keyboard alone can drive the full time entry without ever opening the popover. Segment mode activates whenever the `format` is a token string with padded tokens (`HH`, `hh`, `mm`, `ss`, `A`, `a`); custom `Intl.DateTimeFormatOptions` formats and unpadded tokens (`H`, `h`, `m`, `s`) fall back to free-form text entry.

These examples use `openOnFocus={false}` so the popover doesn't cover the input — set `openOnFocus={true}` (the default) and both UIs coexist. To turn segment typing off entirely, pass `editable={false}` (picker-only); to drop the popover and keep only the field, pass `popover={false}` (input-only).

:::tip Opening the picker vs. typing
With `openOnFocus={false}` (used here), **clicking the field just lets you type** — the popover does not appear on focus or click. Open the picker by clicking the **launcher icon on the right** (or pressing `Alt+↓`). With the default `openOnFocus={true}`, focusing or clicking the field opens the popover immediately (you can still type while it's open).
:::

#### Basic

Click into the field, then press `↑` / `↓` to change the hours, `→` to move to minutes, and continue.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="Click in, then use arrow keys"
      defaultValue={v}
      openOnFocus={false}
    />
  );
}
```

---

#### Digit entry and auto-advance

Type digits to overwrite the active segment. The picker auto-advances when no further digit could form a valid value — for 24-hour hours, typing `5` advances immediately (no `50–59` to wait for), but typing `2` waits for an optional second digit (`20`–`23` are still valid). Minutes/seconds advance after any digit `6`–`9`, since `60`+ is out of range.

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 0, 0, 0);
  return (
    <TimeInput
      label="Type digits — auto-advance after each segment"
      defaultValue={v}
      openOnFocus={false}
    />
  );
}
```

---

#### Controlled with live value

The value updates with every segment you change, the same as in the wheel popover. Bind to `useState` to see it.

```tsx live
function example() {
  const [v, setV] = useState<Date | null>(() => {
    const d = new Date();
    d.setHours(13, 45, 0, 0);
    return d;
  });
  return (
    <Block>
      <TimeInput
        label="Arrow or type — value updates live"
        value={v}
        onChange={setV}
        openOnFocus={false}
      />
      <Paragraph mt="2">Selected: {v ? v.toLocaleTimeString() : '—'}</Paragraph>
    </Block>
  );
}
```

---

#### Free-form fallback

When `format` is an `Intl.DateTimeFormatOptions` object (or uses unpadded tokens like `H:m`), segment mode silently disables: focusing the input does not highlight a segment, and arrow keys fall through to default behavior.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="Free-form (Intl format)"
      format={{ hour: '2-digit', minute: '2-digit' }}
      defaultValue={v}
      openOnFocus={false}
    />
  );
}
```

---

#### 12-hour with seconds

The full segment walk: `hh` → `mm` → `ss` → AM/PM. `→` / `←` move through all four segments, digits overwrite with auto-advance, and `a` / `p` set the meridiem to AM or PM.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 30, 0);
  return (
    <TimeInput
      label="hh:mm:ss + AM/PM"
      hourFormat="12"
      enableSeconds
      defaultValue={v}
      openOnFocus={false}
    />
  );
}
```

---

### Haptic-feel Feedback (audio tick + band pulse)

The custom-wheel popover fires three kinds of feedback per item crossing to make the picker feel tactile across platforms:

- **Haptic (Android only)** — `navigator.vibrate(5)` fires unconditionally on Android Chrome / Firefox Android / Samsung Internet. iOS Safari does not expose `navigator.vibrate`, and Apple patched the `<input type="checkbox" switch>` workaround in iOS 26.5 — there is no longer any web-only path to the Taptic Engine.
- **Audio thunk (opt-in via `audioTick`)** — a 160 Hz triangle-wave tone sweeping down to 110 Hz over ~30 ms. The low fundamental and downward pitch sweep are tuned to read as a body-felt thump rather than an ear-felt beep, matching the proprioceptive signature of native Taptic UI pops.
- **Visual band pulse (always-on)** — the selection band briefly scales (`1 → 1.04 → 1`) and brightens (`× 1.15`) over 110 ms on every tick. Single-element Web Animations API call with `composite: 'replace'` so rapid fling ticks restart cleanly. Respects `prefers-reduced-motion: reduce`.

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 30, 0, 0);
  return (
    <TimeInput
      label="Audio thunk + band pulse"
      audioTick
      mobileNative={false}
      defaultValue={v}
    />
  );
}
```

**Typing-first** — the same example with `openOnFocus={false}`: typing stays silent — the audio thunk and band pulse fire once you open the wheels via the launcher icon (or `Alt+↓`) and scroll them.

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 30, 0, 0);
  return (
    <TimeInput
      label="Audio thunk + band pulse"
      audioTick
      mobileNative={false}
      defaultValue={v}
      openOnFocus={false}
    />
  );
}
```

For a single switch that picks the right feedback per platform automatically — vibrate on Android, audio thunk on iOS — use `haptics` instead of `audioTick`:

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 30, 0, 0);
  return (
    <TimeInput
      label="Auto-routed haptics"
      haptics
      mobileNative={false}
      defaultValue={v}
    />
  );
}
```

**Typing-first** — the same auto-routed feedback with `openOnFocus={false}`: the vibrate/thunk fires when you open the wheels with the launcher icon (or `Alt+↓`) and scroll them, not while typing.

```tsx live
function example() {
  const v = new Date();
  v.setHours(9, 30, 0, 0);
  return (
    <TimeInput
      label="Auto-routed haptics"
      haptics
      mobileNative={false}
      defaultValue={v}
      openOnFocus={false}
    />
  );
}
```

`haptics` feature-detects `navigator.vibrate` rather than UA-sniffing. On Android (vibrate present), no audio is layered on top of the real haptic; on iOS (vibrate absent), the audio thunk fills in.

:::note Behaviour details

- `audioTick` is off by default; opt in per-instance.
- Android still fires haptic via `navigator.vibrate` independently — enabling `audioTick` adds the audible thunk on top.
- The visual band pulse is always-on and gated only by `prefers-reduced-motion`; no prop needed.
- The first wheel touch unlocks the `AudioContext` (Web Audio's gesture requirement); subsequent ticks play with no further user action.
- The iPhone silent switch (and Android system volume) suppress the tick audio — matching native UX expectations.
- Native iOS wrappers (Capacitor, React Native + WebView) can bridge to `UIImpactFeedbackGenerator` for real Taptic feedback; the audio thunk + visual pulse together are the closest pure-web equivalent.
  :::

---

### Inline

Render the spinner directly without a popover.

```tsx live
function example() {
  const v = new Date();
  v.setHours(8, 30, 0, 0);
  return <TimeInput label="Inline" inline defaultValue={v} />;
}
```

---

### Mobile Native

By default `mobileNative='auto'`: on touch devices with a small viewport (`(pointer: coarse)` and `(max-width: 768px)`) the input swaps to a plain `<input type="time">` so the OS-native time picker handles the interaction. On desktop the custom wheel popover renders. Pass `true` or `false` to override the auto-detection.

:::caution Native picker support varies — iOS lags Android
The OS-native fallback is just a `<input type="time">`, so it inherits each platform's behavior. The custom wheel popover (`mobileNative={false}`) honors every prop on every device.

**Honored on Android Chrome but NOT on iOS Safari:**

- **`min` / `max`** — Android dims out-of-range times in the wheel; iOS lets the user spin to any value, only firing the constraint at form-submission validation. ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open as of 2026.)
- **`incrementMinutes`, `incrementHours`, `incrementSeconds`** — Android Chrome respects `step` (e.g. only 0/15/30/45 minutes selectable when `step=900`). iOS shows every value regardless.
- **`enableSeconds`** — Android Chrome shows a seconds spinner when `step < 60`. iOS has no seconds wheel under any circumstances.

**Ignored on BOTH iOS Safari and Android Chrome (HTML-spec gaps):**

- **`unselectableTimes`** — HTML has no predicate equivalent; native pickers can't evaluate functions.
- **`hourFormat`** — both use the device's system clock setting (12h/24h).
- **`format`, `locale`** — both use the device's system locale; per-input overrides are ignored.
- **`placeholder`** — neither renders placeholder text on time inputs.

If any of these matter, pass `mobileNative={false}` to force the custom wheel popover (works on every device), or duplicate the constraint in `onChange` / server-side validation.
:::

#### Force native

```tsx live
<TimeInput label="Always native" mobileNative={true} />
```

#### Force the custom wheel (even on mobile)

Useful when you want the same wheel UI everywhere — for example, if your app already provides a touch-friendly viewport-sized picker.

```tsx live
<TimeInput label="Always custom wheel" mobileNative={false} />
```

---

### Formats

The `format` prop takes a token string or `Intl.DateTimeFormatOptions`. The same time rendered several ways:

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 30, 0);
  return (
    <Block display="flex" flexDirection="column">
      <TimeInput label="HH:mm (24h, default)" defaultValue={v} />
      <TimeInput label="hh:mm A (12h)" format="hh:mm A" defaultValue={v} />
      <TimeInput
        label="hh:mm a (lowercase)"
        format="hh:mm a"
        defaultValue={v}
      />
      <TimeInput label="HH:mm:ss" format="HH:mm:ss" defaultValue={v} />
      <TimeInput label="hh:mm:ss A" format="hh:mm:ss A" defaultValue={v} />
    </Block>
  );
}
```

**Typing-first** — the same token formats with `openOnFocus={false}` on every instance: type into the segments each format defines; the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 30, 0);
  return (
    <Block display="flex" flexDirection="column">
      <TimeInput
        label="HH:mm (24h, default)"
        defaultValue={v}
        openOnFocus={false}
      />
      <TimeInput
        label="hh:mm A (12h)"
        format="hh:mm A"
        defaultValue={v}
        openOnFocus={false}
      />
      <TimeInput
        label="hh:mm a (lowercase)"
        format="hh:mm a"
        defaultValue={v}
        openOnFocus={false}
      />
      <TimeInput
        label="HH:mm:ss"
        format="HH:mm:ss"
        defaultValue={v}
        openOnFocus={false}
      />
      <TimeInput
        label="hh:mm:ss A"
        format="hh:mm:ss A"
        defaultValue={v}
        openOnFocus={false}
      />
    </Block>
  );
}
```

Padded token formats support segmented typing; the meridiem (`A`/`a`) and seconds (`ss`) segments appear when the format includes them. Token formats render the same regardless of `locale`; pass an `Intl.DateTimeFormatOptions` object for locale-aware output (display-only unless you add a custom `parse`).

```tsx live
function example() {
  const v = new Date();
  v.setHours(13, 45, 0, 0);
  return (
    <TimeInput
      label="Intl, fr-FR (display only)"
      format={{ hour: '2-digit', minute: '2-digit' }}
      locale="fr-FR"
      editable={false}
      defaultValue={v}
      mobileNative={false}
    />
  );
}
```

:::note Forced to the custom wheel
`format` and `locale` are ignored by the OS-native pickers (they use the device locale). This example forces `mobileNative={false}` so the locale-aware display shows on touch devices too.
:::

The wheels write their hours, minutes and seconds in the digits of the picker's locale, its own or a [`LocaleProvider`](../../helpers/localeprovider.md)'s, so an Egyptian Arabic wheel reads ٠٩ where an English one reads 09. With neither they keep plain digits, and a `-u-nu-` extension picks the digits, as in `ar-EG-u-nu-latn`. A 12-hour picker's AM/PM column shows the locale's words for them too, such as 午前 and 午後 in Japanese, and widens to fit a longer word. With no locale it shows AM and PM. The field's `A` and `a` tokens keep AM and PM, since typing reads them.

---

### Launcher Icon

A clickable launcher sits on the **right** and toggles the popover — handy for input-mode (`openOnFocus={false}`) where you type the value and click the icon to open the spinner. Override its glyph with `triggerIconName`, or hide it with `triggerIcon={false}` (the popover still opens on focus / click). The decorative **left** icon is independent: it shows by default, takes its glyph from `iconLeftName`, and is hidden with `iconLeftName=""`.

```tsx live
<Block display="flex" flexDirection="column">
  <TimeInput label="Default (left icon + right launcher)" />
  <TimeInput label="Custom launcher glyph" triggerIconName="hourglass" />
  <TimeInput label="No launcher" triggerIcon={false} />
  <TimeInput label="Left icon hidden" iconLeftName="" />
</Block>
```

**Typing-first** — the same set with `openOnFocus={false}` on each instance: the field is type-first, which makes the right launcher icon (or `Alt+↓`) the way into the popover.

```tsx live
<Block display="flex" flexDirection="column">
  <TimeInput label="Default (left icon + right launcher)" openOnFocus={false} />
  <TimeInput
    label="Custom launcher glyph"
    triggerIconName="hourglass"
    openOnFocus={false}
  />
  <TimeInput
    label="No launcher (press Alt+↓ to open)"
    triggerIcon={false}
    openOnFocus={false}
  />
  <TimeInput label="Left icon hidden" iconLeftName="" openOnFocus={false} />
</Block>
```

The launcher gives way to a loading spinner at the same right edge, whether the `TimeInput`'s own `isLoading` draws it or a `Control` it sits in does. Inside your own `Control`, set `isLoading` on that `Control`: the `TimeInput` renders no `Control` of its own there, so its `isLoading` draws nothing and warns in development.

```tsx live
<Field label="Time">
  <Control iconLeftName="clock" isLoading>
    <TimeInput placeholder="HH:MM" />
  </Control>
</Field>
```

---

### Clear Button

`clearable` shows a clear button beside the launcher while the field holds a value. It empties the picker, calls `onChange` with `null`, closes the popover and puts focus on the field, without opening the popover again under `openOnFocus`.

```tsx live
<TimeInput
  label="Alarm"
  clearable
  defaultValue={new Date(2026, 5, 12, 7, 30)}
/>
```

The button isn't shown while the picker is `disabled` or `readOnly`, while it's loading, or `inline`. A phone's native input gets none either, since its own picker has a control that clears it: Reset on iOS, Clear in Chrome on Android. With `required` it still shows, and the emptied field stops the form's submit as any empty one does. With both `editable={false}` and `popover={false}` nothing can fill it again, so there it doesn't. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.

---

### Sizes

```tsx live
<Block display="flex" flexDirection="column">
  <TimeInput label="Small" controlSize="small" size="small" />
  <TimeInput label="Default" />
  <TimeInput label="Medium" controlSize="medium" size="medium" />
  <TimeInput label="Large" controlSize="large" size="large" />
</Block>
```

**Typing-first** — the same sizes with `openOnFocus={false}` on every instance: focusing lets you type, and the launcher icon (or `Alt+↓`) opens the popover.

```tsx live
<Block display="flex" flexDirection="column">
  <TimeInput
    label="Small"
    controlSize="small"
    size="small"
    openOnFocus={false}
  />
  <TimeInput label="Default" openOnFocus={false} />
  <TimeInput
    label="Medium"
    controlSize="medium"
    size="medium"
    openOnFocus={false}
  />
  <TimeInput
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
  <TimeInput label="Primary" color="primary" />
  <TimeInput label="Info" color="info" />
  <TimeInput label="Success" color="success" />
  <TimeInput label="Warning" color="warning" />
  <TimeInput label="Danger" color="danger" />
</Block>
```

**Typing-first** — the same colors with `openOnFocus={false}` everywhere: click in to type, and use the launcher icon (or `Alt+↓`) to open the popover.

```tsx live
<Block display="flex" flexDirection="column">
  <TimeInput label="Primary" color="primary" openOnFocus={false} />
  <TimeInput label="Info" color="info" openOnFocus={false} />
  <TimeInput label="Success" color="success" openOnFocus={false} />
  <TimeInput label="Warning" color="warning" openOnFocus={false} />
  <TimeInput label="Danger" color="danger" openOnFocus={false} />
</Block>
```

**Inline:** the wheels carry the color too, and rendered inline they show it without opening a popover.

```tsx live
function example() {
  const v = new Date();
  v.setHours(8, 30, 0, 0);
  return (
    <Block display="flex" flexWrap="wrap">
      {(
        ['primary', 'link', 'info', 'success', 'warning', 'danger'] as const
      ).map(c => (
        <Block key={c} mr="4">
          <TimeInput label={c} color={c} inline defaultValue={v} />
        </Block>
      ))}
    </Block>
  );
}
```

---

### States

```tsx live
<Block display="flex" flexDirection="column">
  <TimeInput label="Disabled" disabled />
  <TimeInput label="Read only" readOnly defaultValue={new Date()} />
  <TimeInput label="Loading" isLoading />
</Block>
```

An `inline` picker takes `readOnly` too. Its wheels keep their tab stops, and `←` and `→` still move between them, but no key, scroll, drag or click turns them.

---

### Context-Aware Rendering

The `TimeInput` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly.

#### Default (with label)

```tsx live
<TimeInput label="Time" placeholder="HH:MM" />
```

---

#### With Field Wrapper

A labeled `Field` that holds the TimeInput directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the TimeInput in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="Time" labelProps={{ htmlFor: 'time-field' }}>
      <Field.Body>
        <Field>
          <TimeInput id="time-field" placeholder="HH:MM" />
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
      label="Time"
      labelProps={{ htmlFor: 'time-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="clock">
            <TimeInput id="time-field-control" placeholder="HH:MM" />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control`, `TimeInput` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its default left icon is left out there too, without a warning, since you did not set it. An `inline` picker renders no `Control` anywhere, so these props do nothing on it inside a `Control` or out, and it warns about them too.

Inside a `Control` with no `Field` around it, `TimeInput` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../../forms/useform.md#bind-a-control): the form holds the time as a `Date`, validates it with a schema, and shows the field's error as the control's `color` and `message`.

The form holds a `Date`, since JavaScript has no type for a time of day. Submit this one empty, then
pick or type a time.

```tsx live
import { z } from 'zod';

function TableForm() {
  const schema = z.object({ at: z.date('Pick a time') });
  const form = useForm({ schema });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Table"
      onSubmit={values => setSaved(values.at.toLocaleTimeString())}
    >
      <TimeInput bind={form.field('at')} label="Time" openOnFocus={false} />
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

#### The Date Beside the Time

Only the time of day is the user's answer. The date is the one the value had, or today's in a field
that started empty, after the popover's Now button, and from a phone's native input. So don't read
the date back, even if the field started with one. Compare hours and minutes in the schema rather than whole dates, and
join the time to a date from another field if you have one.

```tsx live
import { z } from 'zod';

function PickupForm() {
  const schema = z.object({
    at: z
      .date('Pick a time')
      .refine(at => at.getHours() < 18, 'The desk closes at 18:00'),
  });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Pickup" onSubmit={() => {}}>
      <TimeInput
        bind={form.field('at')}
        label="Pickup time"
        message="Before 18:00"
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### Emptying It Again

A field the form holds as `undefined` or `null` shows as empty. The text field has no way to go back
to that once a time is in it ([#2927](https://github.com/allxsmith/bestax/issues/2927)), so give an
optional one a button that sets the field to `null`, and make the schema `z.date().nullable()`.

---

## Keyboard Navigation

### On the input (segmented entry)

Focus the input — the **hours** segment is automatically highlighted. Segment mode activates whenever the `format` is a token string with padded tokens (`HH`, `hh`, `mm`, `ss`, `A`, `a`); Intl-options formats and variable-width tokens (`H`, `h`, `m`, `s`) fall back to free-form text entry.

| Key                   | Action                                                                         |
| --------------------- | ------------------------------------------------------------------------------ |
| `↑` / `↓`             | Increment / decrement the active segment (wraps at boundaries)                 |
| `Alt+↓` / `Alt+↑`     | Open / close the popover, leaving the segment as it is                         |
| `←` / `→`             | Move to previous / next segment (hour ↔ minute ↔ second ↔ AM/PM)               |
| `0`–`9`               | Overwrite the active segment; auto-advances when no further digit is valid     |
| `a` / `A` / `p` / `P` | Set AM (`a`) or PM (`p`) on the meridiem segment                               |
| `Backspace`           | Clear the typed-digit buffer; if already cleared, move to the previous segment |
| `Tab`                 | Clear segment selection so focus moves out naturally                           |
| `Escape`              | Close popover                                                                  |
| `Enter`               | Close popover when `closeOnSelect={true}` (value is already committed live)    |

Each key commits, and an empty field starts from noon today, so hours typed and left are a whole value, on the hour. A part that `min`, `max` or a blocked time doesn't allow yet waits for the parts after it, and a whole entry that isn't allowed puts back the value from before it.

Paste a whole time and it replaces the field and commits at once, when it reads in a token `format` or through your `parse` and the picker allows it. A time the browser writes into the field itself, as autofill does, commits the same way, with focus or without. Either keeps the parts of the value the format doesn't show, as typing does, so a time keeps its day. Anything else commits nothing, and a paste that isn't a whole time changes nothing. In free-form entry, a paste or a write into the focused field is typed text, committed on blur or `Enter`, and a write into a field without focus commits as the parse reads it.

In free-form entry there is no segment to step, so a plain `↓` opens the popover as well. Moving from the field to the picker's button, or opening the popover from the keyboard, commits a typed time the picker can read, so the wheels open on it.

### On a wheel column (when the popover is open)

| Key                   | Action                                   |
| --------------------- | ---------------------------------------- |
| `↑` / `↓`             | Increment / decrement focused column     |
| `PageUp` / `PageDown` | Increment / decrement by 5×              |
| `Home` / `End`        | Jump to the column's lowest / highest    |
| `←` / `→`             | Move focus to the previous / next column |
| `Tab`                 | Move focus to next column                |
| `Enter`               | Commit live value, close popover         |
| `Escape` / `Alt+↑`    | Close popover                            |

The values run down each wheel, so `↑` brings the value below the band into it, the way dragging the wheel up or scrolling down over it does.

---

## Form Submission

`TimeInput` participates in HTML form submission. Pass a `name` and the value is forwarded as `HH:MM` (or `HH:MM:SS` if `enableSeconds`).

| Prop       | Description                                                  |
| ---------- | ------------------------------------------------------------ |
| `name`     | Form field name.                                             |
| `form`     | Optional id of the form the input belongs to.                |
| `required` | Marks the field as required for native HTML form validation. |

```tsx live
function TimeInputFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <TimeInput name="appointment" label="Appointment time" required />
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
- Popover panel has `role="dialog"` with an accessible name.
- An `inline` picker has no input for its `label` to name, so its root is a `role="group"` the `label` names through `aria-labelledby` and its `message` describes. A labeled `Field` around it names it the same way, unless the `Field` is `grouped` or `hasAddons`, or a label is wired by hand with `labelProps.htmlFor`. An `aria-label` or `aria-labelledby` you give it names it instead. With no name it stays a plain `div`, and its wheels inside keep their own names.
- Each spinner column has `role="spinbutton"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and `aria-valuetext`, whose text is the number as the column shows it, in the picker's locale's digits when it has a locale. The values drawn above and below are click targets hidden from assistive technology, which reads the value from the spinbutton.
- In a 12-hour picker, AM/PM is one of those spinbutton columns rather than a toggle button. Its `aria-valuetext` is `AM` or `PM`, or the picker's locale's words for them when it has a locale, and it widens to fit a longer word; `↑`, `PageUp` and `End` move it to PM, and `↓`, `PageDown` and `Home` move it to AM. It stops at either end instead of wrapping around. Its accessible name is `AM/PM` unless `labels.ampm` sets another.
- A wheel turned to a time the picker can't take, one `unselectableTimes` blocks with no free time to skip to or one outside `min` and `max`, goes back to the value, so its `aria-valuetext` says the time the field holds. In a 12-hour picker the AM or PM that is blocked is dimmed like any other blocked value.
- A `readOnly` inline picker puts `aria-readonly="true"` on each spinbutton and keeps them in the tab order.
- A `disabled` inline picker puts `aria-disabled="true"` on each spinbutton and takes them out of the tab order.
- In forced colors (Windows' contrast themes), the band behind the picked values is replaced, so bestax's styles draw it in the system's highlight color there, and the focus ring inside it in the color made to read on it. The values keep the system's text color, so each reads on the band and off it as the wheel turns. When the picker is disabled, the band and the values take the system's color for a disabled control, at full opacity, as a value the picker blocks does.
- Honors `prefers-reduced-motion`.
- With `clearable`, the clear button is a `button` named "Clear" (`labels.clear`), a tab stop between the field and the launcher. Pressing it puts focus on the field, so focus isn't lost as the button goes away.
- On a right-to-left page the launcher sits at the end of the line and the clock icon at the start. The wheels keep `dir="ltr"`, so hours stay to the left of minutes.
- In the default theme the launcher's icon keeps a 3:1 contrast with the field, in a soft gray in the light scheme and the left icon's lighter one in the dark. Set `--bulma-picker-trigger-color` to change it, and check it if your theme gives the field a background of its own or a scheme with less color in it.
- In forced colors (Windows' contrast themes), a disabled launcher draws in the system's color for a disabled control, at full strength rather than faded.
- A panel at a corner that would run past the left or right edge of the screen keeps its
  corner and moves sideways just far enough to fit, or, wider than the screen, to the edge its
  text starts from. On a narrow screen the panel in place is a sheet across the screen
  instead, which fits as it is.
- The `message` describes the input through `aria-describedby`, so a screen reader reads it when the input takes focus. Ids you pass in `aria-describedby` go on the container with the other attributes, except on a phone's native input, which lists them first. An `inline` picker has no input, so there the message describes the picker's group, when something names it.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. An `inline` picker has no input, so nothing is marked there, and its `message` is what says what's wrong.
- `aria-invalid` and `aria-errormessage` go on the input, while the other attributes you pass go on the container, so a screen reader hears the input is invalid when it takes focus. An `inline` picker has no input, and they stay on its container.
- The input takes its name from `label`, from a labeled `Field` that isn't `grouped` or `hasAddons` around a `TimeInputBase` with no `id` of its own, or from a `<label htmlFor>` of your own pointing at the `id` you give it. `aria-label` and `aria-labelledby` go on the container with the other attributes you pass, so they don't name the input, except on the native input `mobileNative` renders, which takes them itself. An `inline` picker has no input to name.
- An `autoComplete` you give goes on the field. Without one the text field turns autocomplete off, since the browser's own suggestions would cover the panel. A time that autofill writes commits when it reads in the token `format` (the default one when `format` is `Intl` options) or through your `parse`. One it can't read, or that `min`, `max` or a blocked time rules out, isn't committed, as with typing: the field shows it as written, and submits it under a `name`, until focus next leaves the field.

---

## Related Components

- [DateInput](./dateinput.md) - Date-only picker with a calendar popover.
- [DateTimeInput](./datetimeinput.md) - Combined date + time picker.
- [Input](../input.md) - For basic text input.

---

## Additional Resources

- [Storybook: TimeInput Stories](https://bestax.io/storybook/?path=/story/form-timeinput)

:::tip Pro Tip
Combine `incrementMinutes={5}` (or `15`/`30`) with `min` and `max` to build a tight slot picker — the spinner will only land on valid slots.
:::

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `React.ReactNode`                                                                | —                | Field label. Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In `inline` mode, where there's no input, it names the picker instead, which is then a `role="group"`, through `aria-labelledby`, unless `labelProps.htmlFor` wires it by hand. An `aria-label` or `aria-labelledby` you set names the picker over it, and an `aria-labelledby` key counts even when undefined. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Inline, that `Field`'s label names the picker's group whatever the `id`.                                                                                                                                                                                                                                                  |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `horizontal`        | `boolean`                                                                        | `false`          | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeft`          | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `iconRight`         | `IconProps` \| `React.ReactNode`                                                 | —                | Icon props for the right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `iconRightName`     | `string`                                                                         | —                | Shortcut for the right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconLeftSize`      | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `iconRightSize`     | `'small'` \| `'medium'` \| `'large'`                                             | —                | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasIconsLeft`      | `boolean`                                                                        | `false`          | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hasIconsRight`     | `boolean`                                                                        | `false`          | Force the right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isLoading`         | `boolean`                                                                        | `false`          | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `triggerIcon`       | `boolean`                                                                        | `true`           | Show a clickable launcher button on the right that toggles the popover. Hidden by default while a spinner shows at the same right edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isExpanded`        | `boolean`                                                                        | `false`          | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `controlSize`       | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `message`           | `React.ReactNode`                                                                | —                | Help or validation text under the input. It describes the input through `aria-describedby`; inline, with no input, it describes the picker's group when something names it. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Inline there's nothing to mark. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `fieldClassName`    | `string`                                                                         | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `controlClassName`  | `string`                                                                         | —                | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `bind`              | `FieldBinding<Date \| null \| undefined>`                                        | —                | Ties the time to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a `Date`, or `null` for none, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `value`             | `Date` \| `null`                                                                 | —                | Controlled selected time (date portion is preserved). A typed change you turn down, by leaving `value` as it was, stays on show while the user is in the field, and the field shows `value` again once they leave it. That happens after `onBlur` has run, so in a blur handler `event.target.value` is still the typed text. Go by the `value` you hold there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `defaultValue`      | `Date` \| `null`                                                                 | —                | Initial value for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onChange`          | `(d: Date \| null) => void`                                                      | —                | Fired when the value changes. Typing with a token `format` commits on each key, and in an empty field it starts from noon today: hours typed and left are a whole value, on the hour.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `onOpen`            | `() => void`                                                                     | —                | Fired when the popover opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onClose`           | `() => void`                                                                     | —                | Fired when the popover closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `min`               | `Date`                                                                           | —                | Earliest selectable time. A `min` before year 1 is raised to midnight on 1 January of year 1, and a `value` dated before then is out of range, so the wheels and typing change nothing on it, as in the date pickers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `max`               | `Date`                                                                           | —                | Latest selectable time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`          | `boolean`                                                                        | `false`          | Disable the input. An `inline` picker's wheels leave the tab order and carry `aria-disabled`, and nothing turns them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `readOnly`          | `boolean`                                                                        | `false`          | Make the input read-only. An `inline` picker's wheels keep their tab stops and carry `aria-readonly`, but no key, scroll, drag or click turns them, so the time can't change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `placeholder`       | `string`                                                                         | —                | Placeholder text for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `format`            | `Intl.DateTimeFormatOptions` \| `string`                                         | `(see below)`    | Token format string or `Intl.DateTimeFormat` options.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `parse`             | `(s: string) => Date \| null`                                                    | —                | Custom parser. Enter and leaving the field call it only if the user changed the text, so focus passing through commits nothing and the value keeps what the format leaves out, such as seconds and the date.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `locale`            | `string`                                                                         | —                | BCP-47 locale tag for Intl formatting, the digits the wheels write their hours, minutes and seconds in, and the words a 12-hour wheel shows for AM and PM. Unset, it is the `locale` of a `LocaleProvider` around the picker, and with neither, `Intl` uses the runtime's own locale and the wheels keep plain digits and AM and PM. A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with a development warning, but this `locale` isn't checked, and formatting with such a tag can throw `Intl`'s `RangeError`. Write tags with a hyphen, `"en-US"`.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `inline`            | `boolean`                                                                        | `false`          | Render the spinner inline (no popover). Inline, the root is a `role="group"` when something names it: a labeled `Field` around it that isn't `grouped` or `hasAddons` and has no `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give it. The `message` of a wrapper around it describes it then.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `mobileNative`      | `boolean` \| `'auto'`                                                            | `'auto'`         | Use `<input type="time">` on coarse-pointer + small-viewport devices.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `editable`          | `boolean`                                                                        | `true`           | Allow segmented keyboard typing in the input (type the time directly, auto-advancing across segments). `false` makes the field picker-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `popover`           | `boolean`                                                                        | `true`           | Whether the spinner popover exists. `false` makes the field input-only (segmented typing, no popover).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `openOnFocus`       | `boolean`                                                                        | `true`           | Open the popover when the input is focused. Focus that a closing popover hands back to the input leaves it closed. Dismissing it commits nothing: an empty field stays empty, and leaving afterwards commits only what was typed since. With it off, the launcher or Alt+ArrowDown opens it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `closeOnSelect`     | `boolean`                                                                        | `false`          | Close the popover after a time is selected (off by default).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`  | Where the popover opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `appendToBody`      | `boolean`                                                                        | `false`          | Render the popover through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`. On a narrow screen an in-place popover spans the bottom of the viewport, while a portaled one stays on its `position` corner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Bulma color modifier for the input, also carried by the wheels, where it colors the selection band. A focused wheel's keyboard focus ring is drawn inside the band in the color's `-invert`, like the selected value, so it shows on the fill. Unset, the wheels use `--bulma-timeinput-wheel-selected-bg`, which defaults to `primary`. Forced colors (Windows' contrast themes) replaces the band, so there it's drawn in the system's highlight color instead, with the ring in the color made to read on it, or in its color for a disabled control while the picker is disabled, whatever the color, which needs bestax's CSS.                                                                                                                                                                                                                                                                                                                                         |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `isRounded`         | `boolean`                                                                        | `false`          | Render the input with rounded corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `hourFormat`        | `'12'` \| `'24'`                                                                 | `'24'`           | Hour format. `'12'` adds an AM/PM column to the wheels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `enableSeconds`     | `boolean`                                                                        | `false`          | Show a seconds column. Note: iOS Safari's native time picker UI does not include a seconds wheel; pass `mobileNative={false}` if you need one on iOS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `incrementHours`    | `number`                                                                         | `1`              | Hour step for the spinner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `incrementMinutes`  | `number`                                                                         | `1`              | Minute step. Combine with `min`/`max` for slot-style pickers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `incrementSeconds`  | `number`                                                                         | `1`              | Second step. Default `1`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `unselectableTimes` | `(d: Date) => boolean`                                                           | —                | Predicate returning `true` for times that should be skipped. Blocked times are also rejected during manual typing. The wheels ask it about each time on the value's date, or on today's with no value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `iconLeftName`      | `string`                                                                         | `'clock'`        | Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `clearable`         | `boolean`                                                                        | `false`          | Show a clear button in the field while it holds a value. A press empties the picker, calls `onChange` with `null`, closes the popover and puts focus on the field. It isn't shown while the picker is disabled or read-only, while a `Control` it sits in is loading, or with `inline`, and a native mobile input gets none. `labels.clear` names it. The button takes its room from the text, since the field grows no wider, so a long value is cut off sooner in a narrow one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `triggerIconName`   | `string`                                                                         | `'chevron-down'` | Glyph for the right launcher button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `labels`            | `PickerLabels`                                                                   | —                | Optional translatable string overrides. In a 12-hour picker, `ampm` names the AM/PM column, `'AM/PM'` by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `audioTick`         | `boolean`                                                                        | `false`          | Play a short audible click on each wheel-item crossing. Substitute for haptic feedback on iOS Safari (which has no web haptic API as of May 2026); on Android, `navigator.vibrate(5)` fires automatically regardless.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `haptics`           | `boolean`                                                                        | `false`          | Auto-route platform-appropriate feedback: vibrate on Android (already happening), audio thunk on iOS (where vibrate is unavailable). One switch instead of platform-sniffing on the consumer side. `audioTick={true}` always wins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `name`              | `string`                                                                         | —                | Form field name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `form`              | `string`                                                                         | —                | Form id the input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `autoComplete`      | `string`                                                                         | `off`            | An autofill token for the field. On the text field it's `off` unless you give one, since the browser's own suggestions would cover the wheels. The native input on touch devices takes yours too, and the browser's default without one, and an `inline` picker, with no field, takes none. A time that autofill writes commits when it reads in the token `format` (the default one when `format` is `Intl` options) or through your `parse`. One it can't read, or that `min`, `max` or a blocked time rules out, isn't committed, as with typing: the field shows it as written, and submits it under a `name`, until focus next leaves the field.                                                                                                                                                                                                                                                                                                                       |
| `required`          | `boolean`                                                                        | `false`          | Marks the input as required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `className`         | `string`                                                                         | —                | Additional CSS classes for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ref`               | `React.Ref<HTMLInputElement>`                                                    | —                | Forwarded to the underlying `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onFocus`           | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline wheels. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onBlur`            | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline wheels. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`               | All standard `<input>` attributes and Bulma helper props                         | —                | Helper props go on the `.timeinput-container` `<div>`, with `className` and the other attributes, except that the background helpers go on the `<input>`, and the text helpers on both, since Bulma's `.input` sets its own background and font, and the popover inside the `<div>` takes the text ones. Inline they all go on the `<div>`, and on the native mobile input, on the `<input>`. Among the other attributes, `aria-label`, `aria-labelledby` and `aria-describedby` go on the `<div>` too, so they don't name or describe the `<input>`, except the native one `mobileNative` renders. Name it with `TimeInput`'s `label`; with a labeled `Field` that isn't `grouped` or `hasAddons`, if you give it no `id`; or with an `id` and a `<label htmlFor>` of your own. Describe it with `TimeInput`'s `message`: `TimeInputBase` on its own has no way to describe it. Inline there is no `<input>` to name. See [Helper Props](../../helpers/usebulmaclasses.md) |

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

The default `format` depends on `hourFormat` and `enableSeconds`: `'HH:mm'`, `'HH:mm:ss'`, `'hh:mm A'`, or `'hh:mm:ss A'`.

When you pass an explicit token `format`, **that format is the source of truth for the wheel spinner**: a 12-hour format (`h`/`hh` with `A`/`a`) shows a 12-hour wheel with an AM/PM column, and a 24-hour format (`H`/`HH`) shows a 24-hour wheel — regardless of `hourFormat`. So `hourFormat` only matters when you don't pass a `format`. (If `format` is an `Intl.DateTimeFormat` options object rather than a token string, the cycle can't be read from it and the wheel falls back to `hourFormat`.)

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`TimeInput` registers these variables on its own `.input` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../../helpers/theme.md).

| CSS Variable                                  | Sass Variable                        | Default                                                                                                                  |
| --------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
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
| `--bulma-input-h`                             | `$input-h`                           | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s`                             | `$input-s`                           | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l`                             | `$input-l`                           | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style`                  | `$input-border-style`                | `solid`                                                                                                                  |
| `--bulma-input-border-width`                  | `$input-border-width`                | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l`                      | `$input-border-l`                    | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-border-l-delta`                | `$input-border-l-delta`              | `0%`                                                                                                                     |
| `--bulma-input-border-color`                  | `$input-border-color`                | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta`          | `$input-hover-border-l-delta`        | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta`         | `$input-active-border-l-delta`       | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h`                       | `$input-focus-h`                     | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s`                       | `$input-focus-s`                     | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l`                       | `$input-focus-l`                     | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size`             | `$input-focus-shadow-size`           | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha`            | `$input-focus-shadow-alpha`          | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l`                       | `$input-color-l`                     | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l`                  | `$input-background-l`                | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta`            | `$input-background-l-delta`          | `0%`                                                                                                                     |
| `--bulma-input-height`                        | `$input-height`                      | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow`                        | `$input-shadow`                      | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color`             | `$input-placeholder-color`           | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color`                | `$input-disabled-color`              | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color`     | `$input-disabled-background-color`   | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color`         | `$input-disabled-border-color`       | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color`    | `$input-disabled-placeholder-color`  | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow`                         | `$input-arrow`                       | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color`                    | `$input-icon-color`                  | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color`              | `$input-icon-hover-color`            | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color`              | `$input-icon-focus-color`            | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius`                        | `$input-radius`                      | `var(--bulma-radius)`                                                                                                    |

‡ declared on a constituent element: values set via `className`, the `style` prop, or an ancestor are only inherited and lose — target the declaring element in your CSS.

<!-- /bestax:generated cssvars -->

**Item height:** `--bulma-timeinput-wheel-item-height` (`$timeinput-wheel-item-height`) is registered, and nothing reads it. The component sets each wheel item's height inline, taller on small viewports, because the wheels position their items from that height in script. It stays registered so a Sass build that configures it keeps compiling.
