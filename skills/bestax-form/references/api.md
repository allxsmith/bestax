# Reference: form component props

All components import from `@allxsmith/bestax-bulma`. Source lives in `bulma-ui/src/form/`.
Most components also accept Bulma helper props (`m`, `p`, `display`, …) via
`useBulmaClasses`, so check a component's props before passing one.

## Field — `form/Field.tsx`

Container and layout. Compound parts: `Field.Label`, `Field.Body`.

| Prop                    | Type                                              | Notes                                                                                                                                                                                                                              |
| ----------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `horizontal`            | `boolean`                                         | Label + control side by side. Auto-wraps children in `Field.Body`.                                                                                                                                                                 |
| `grouped`               | `boolean \| 'centered' \| 'right' \| 'multiline'` | Controls in a row.                                                                                                                                                                                                                 |
| `hasAddons`             | `boolean \| 'centered' \| 'right'`                | Attached controls.                                                                                                                                                                                                                 |
| `narrow`                | `boolean`                                         | Constrain to content width (inside horizontal bodies).                                                                                                                                                                             |
| `label`                 | `ReactNode`                                       | Names the one control it holds: a composed base or convenience input with no `id` of its own through a generated id, a group through `aria-labelledby` (skipped for `grouped`/`hasAddons`; a nested `Field` starts its own scope). |
| `labelSize`             | `'small' \| 'normal' \| 'medium' \| 'large'`      | Label size.                                                                                                                                                                                                                        |
| `labelProps`            | label attributes                                  | Props for the `<label>`. An explicit `htmlFor` (even `undefined`) takes over the association; otherwise it is set automatically. For its `id`, see below.                                                                          |
| `textColor` / `bgColor` | Bulma color                                       | Helper colors for the field.                                                                                                                                                                                                       |

An `id` in `labelProps` is what a group's, a range `Slider`'s and an `Autocomplete`'s, a `Combobox`'s or a `Taginput`'s list's `aria-labelledby` points at. A label wired by hand with `htmlFor` gets no generated id, so give it one, `labelProps={{ htmlFor, id }}`, for a range `Slider`, an `Autocomplete`, a `Combobox` or a `Taginput`. No group points at a label wired by hand.

## Control — `form/Control.tsx`

Wraps a single input; adds icons and loading.

| Prop                             | Type                             | Notes                           |
| -------------------------------- | -------------------------------- | ------------------------------- |
| `hasIconsLeft` / `hasIconsRight` | `boolean`                        | Icon containers.                |
| `iconLeft` / `iconRight`         | `IconProps`                      | Full icon config.               |
| `iconLeftName` / `iconRightName` | `string`                         | Icon name shortcut.             |
| `iconLeftSize` / `iconRightSize` | `'small' \| 'medium' \| 'large'` | Icon size.                      |
| `isLoading`                      | `boolean`                        | Loading spinner on the control. |
| `isExpanded`                     | `boolean`                        | Fill available width.           |
| `size`                           | `'small' \| 'medium' \| 'large'` | Control size.                   |
| `as`                             | `'div' \| 'p'`                   | Root element (default `div`).   |

Over a `TextArea` an icon covers the text, so leave the icon props off a `Control` that holds
one.

## Fieldset — `form/Fieldset.tsx`

A native `<fieldset>` for a section of a form. It starts its own Field scope, so the convenience
inputs inside render their own `Field`s.

| Prop                    | Type                                  | Notes                                                                                                                                |
| ----------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `legend`                | `ReactNode`                           | Names the group. Controls in it stay enabled when the Fieldset is disabled, as the browser leaves them.                              |
| `legendProps`           | legend attributes                     | Props for the `<legend>`.                                                                                                            |
| `variant`               | `'default' \| 'filled' \| 'unstyled'` | Bordered (default), bordered on a tinted background, or no box.                                                                      |
| `disabled`              | `boolean`                             | Disables every control inside, and is the default for each bestax input's own `disabled`. An input's own `disabled`, when set, wins. |
| `message`               | `ReactNode`                           | Help text under the group, in its `aria-describedby`. No `aria-invalid` on the group.                                                |
| `messageColor`          | Bulma color                           | Colors the message.                                                                                                                  |
| `textColor` / `bgColor` | Bulma color                           | Helper colors for the fieldset.                                                                                                      |

## Input / InputBase — `form/Input.tsx`, `form/InputBase.tsx`

`Input` composes `Field` + `Control` + `InputBase`. Beyond `InputBase` props it adds Field-level
(`label`, `labelSize`, `labelProps`, `horizontal`), Control-level (`iconLeftName`,
`iconRightName`, `iconLeftSize`, `iconRightSize`, `hasIconsLeft`, `hasIconsRight`, `isLoading`,
`isExpanded`, `controlSize`), message (`message`, `messageColor`), and container class overrides
(`fieldClassName`, `controlClassName`). Inside your own `Control` it renders no `Control` of its
own, so the Control-level props and `controlClassName` do nothing there and warn in development;
set them on that `Control` instead.

`InputBase` props:

| Prop                                  | Type                                                                  | Notes                                              |
| ------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------- |
| `color`                               | `'primary' \| 'link' \| 'info' \| 'success' \| 'warning' \| 'danger'` | Visual state.                                      |
| `size`                                | `'small' \| 'medium' \| 'large'`                                      | Size.                                              |
| `isRounded`                           | `boolean`                                                             | Pill shape.                                        |
| `isStatic`                            | `boolean`                                                             | Static-text styling; add `readOnly` to stop edits. |
| `isLoading`                           | `boolean`                                                             | No spinner here; set `isLoading` on the `Control`. |
| `value` / `defaultValue` / `onChange` | —                                                                     | Standard React input.                              |
| `disabled` / `readOnly`               | `boolean`                                                             | Native states.                                     |

`messageColor` accepts `'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger'`.

## PasswordInput / PasswordInputBase — `form/PasswordInput.tsx`, `form/PasswordInputBase.tsx`

`PasswordInput` is `Input` with a button inside the field, at its right edge, that shows the
password. It takes everything `Input` does except `type` and the right-icon props
(`iconRight`, `iconRightName`, `iconRightSize`, `hasIconsRight`), which draw nothing and warn in
development, since the button has that edge. `PasswordInputBase` is the input and its button
without the `Field` and `Control`. On both, helper props, `className` and `style` go on the
`.password-input-container` `<div>` that holds the input and its button; the background and text
helpers (`backgroundColor`, `textWeight`, `fontFamily`, …), `ref` and the other attributes go on
the `<input>`.

| Prop                                            | Type                                             | Notes                                                                                                                                                                |
| ----------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `visible` / `defaultVisible`                    | `boolean`                                        | Whether the password shows, controlled / to start with. Controlled, apply the `false` it reports when it hides again; keep `visible` true and the field stays shown. |
| `onVisibleChange`                               | `(visible: boolean) => void`                     | Each toggle, and `false` when the form submits or resets or the page is left (on the way into the back-forward cache too), all of which hide it.                     |
| `variant`                                       | `'icon' \| 'text'`                               | `icon` (default): an eye named "Show password" with `aria-pressed`. `text`: the words "Show"/"Hide", named "Show password"/"Hide password", no `aria-pressed`.       |
| `labels`                                        | `{ showPassword?, hidePassword?, show?, hide? }` | Translations. With `text`, each name must contain its word (Label in Name); a development warning says when one doesn't.                                             |
| `autoComplete`                                  | `string`                                         | `"current-password"` by default. Pass `"new-password"` on sign-up and change-password forms. Never `"off"`.                                                          |
| `spellCheck` / `autoCorrect` / `autoCapitalize` | `false` / `"off"` / `"none"` by default          | A caller's value wins for each.                                                                                                                                      |
| `isLoading`                                     | `boolean`                                        | The `Control`'s spinner, which takes the button's place; a shown password is hidden until the button is back.                                                        |
| `disabled`                                      | `boolean`                                        | Disables the input and its button; a disabled `Fieldset` does too.                                                                                                   |

The button is a `<button type="button">` in the tab order; a pointer press leaves focus and the
caret in the input. Prefer it uncontrolled, read with `FormData`: a controlled field carries its
value in its `value` attribute, as React writes it for any controlled input. There's no strength meter: put the strength
your app or server works out in words in `message`, and use a native `<meter>`, not `Progress`,
for any bar.

## Select / SelectBase, TextArea / TextAreaBase

Same convenience/raw split as Input. `Select` supports `isLoading` (a spinner in place of the
chevron), `color`, `size`, `isRounded`, `isFullwidth`, `multiple` + `multipleSize`, plus the
Field/Control/message props. `TextArea` adds `rows`, `hasFixedSize` and `hasAutoSize`, which
grows it with its content from `minRows` up to `maxRows` lines and then scrolls, as a chat
composer does (`hasAutoSize minRows={1} maxRows={6}`). Without them it grows between Bulma's
textarea heights, 8em and 40em. An inline `style.height` stops it growing, so bound it with the
row props instead.

## Checkbox / Checkboxes, Radio / Radios, CheckboxCard / RadioCard

- `Checkbox` / `Radio` — single controls with `color`, `size`, `checked`/`defaultChecked`,
  `onChange`, `disabled`.
- `Checkbox` also takes `indeterminate`, the mixed state of a "Select all" box over a partly
  checked list. It changes the look and the announcement, not the value: `checked` stays the
  value, so set both from the list.
- `Checkboxes` — group wrapper managing an **array** value.
- `Radios` — group wrapper managing a **single** selected value. Its radios share its `name`, or
  one it generates when you give none, which is what makes them one group to the browser (one Tab
  stop, the arrow keys, one checked). A checked radio is sent with a form under that name, so pass
  `name` to choose the key.
- Both take `as="fieldset"`: their own `Field` renders as a native `<fieldset>` and the `label` as
  its `<legend>`, in the label column when `horizontal`, naming the group with no ids. Inside an
  outer `Field` the group element itself is the `<fieldset>`, named by that `Field`'s label.
  Attributes go on the `<fieldset>`; `className` and helper props stay on the box of choices.
- Both take `disabled`, which disables every choice the way a disabled `Fieldset` does (a choice's
  own `disabled={false}` keeps it enabled, except under `as="fieldset"`, where the browser
  disables them all). Their `onFocus` and `onBlur` are for the group as a whole: each fires once as
  focus enters or leaves, not per choice or arrow key, so mark a group touched from its `onBlur`.
  The other controls with more than one part that takes focus do the same: the date and time
  pickers and `ColorInput` with their popover, `Calendar`, `TimeGrid`, `ColorPicker`, `Rate`,
  `PasswordInput` with its toggle, a range `Slider`'s two thumbs, `Autocomplete`, `Taginput`,
  `Combobox` with its tags, `TreeSelect` and `Cascader`.
  A `ref` holds the group element, the `<div>` or the `<fieldset>`.
- `CheckboxCard` / `RadioCard`: a checkbox or radio drawn as a card, a `<label>` around the
  real input, so a click anywhere toggles it and it sends its `value` with a form. `title` names
  the input and `description` describes it; children (a price, a link) follow but aren't read on
  focus, and must be phrasing content, never a button or another input. They read the same group
  context as `Checkbox` and `Radio`, so put them straight inside `Checkboxes` or `Radios` (or a
  `Grid` with `flexGrow="1"` inside the group, for columns). `hasIndicator={false}` drops the
  checkbox or radio; the edge, thicker when checked, then shows the selection. Both take `color`
  and `disabled`, and `CheckboxCard` takes `indeterminate`.

## Switch — `form/Switch.tsx`

`color`, `size`, `checked`/`defaultChecked`, `onChange`, `isRounded`, `isThin`, `isOutlined`,
`passiveType`, plus RTL support. It's a native checkbox, so a screen reader calls it one and Space
toggles it. Pass `role="switch"` to have it announced as a switch. A small switch, or a thin one
with no text, takes the rest of its 24px target from a transparent band right below it, so leave
room under it: stacked flush on another switch or a control, it keeps the smaller target it draws.

## File — `form/File.tsx`

File input with `label`, `message`, color/size, and icon support.

## Dropzone — `form/Dropzone.tsx`

An area to drop files on or click to pick them. The real `<input type="file">` lies over Bulma's
boxed `.file`, so `name`, `accept`, `multiple`, `required`, `disabled` and `ref` are the input's,
and the input holds the chosen files: a plain form submit, `FormData` and React 19 actions carry
them with no wiring.

- Checks every pick, drop and paste against `accept` (the attribute's syntax: `.pdf`, `image/*`,
  `application/pdf`), `maxSize` (bytes) and, with `multiple`, `maxFiles`. Without `multiple` a
  new file replaces the one chosen; with it, files are added and a repeat is skipped.
- `onFilesChange(files)` gets the whole list on each change; `files` controls it. `onReject`
  gets `{ file, code }` with `code` one of `file-invalid-type`, `file-too-large`,
  `too-many-files`.
- Shows a row per file (name, size, a remove button) and a `help is-danger` line per refusal,
  and announces both. `showFileList={false}` leaves the list to you.
- `buttonLabel` is the zone's text and the input's name: keep it short and put details in
  `hint`, which describes the input. `icon`, `color` and `size` as on `File`.
- Words: `removeLabel`, `rejectionMessage`, `addedMessage`, `removedMessage`. It doesn't upload:
  send the files yourself from the form's submit or from `onFilesChange`.
- To clear it, reset its form, or control it with `files` and set `[]`. A write to the input
  through the `ref` (`value = ''`, or a form library setting `files`) fires no event, so the
  list shows it only from the next change; control it with `files` when the app clears or sets
  files itself.

## Advanced inputs

| Component      | Key props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Autocomplete` | `data` (`string[]` or item objects), `value` or `defaultValue` (the starting text), `onInput(value)` for every change to the text (`onChange` is only React's `change` event for the input bubbling up, silent on a pick or Clear), `onSelect(item)` for picks, `clearable` (the clear button hides while `loading`, or a loading `Control` around it, puts a spinner at the same edge; `labels.clear` names it in your language), `labels.suggestions` (names the list in your language when no label with an id does), `openOnFocus`, `loading`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Combobox`     | Either way: `multiple`, `keepFirst`, `inline`, `size`, `position` (`'auto'` keeps the list in the viewport), `appendToBody` (inside a `Modal`, `Dialog` or `Command.Dialog` the list goes into the dialog), `open`/`defaultOpen`/`onOpenChange`, `onSelect(value)` and the Field props. Given `data` (strings or `{ value, label?, disabled?, group? }`): `value`/`defaultValue`/`onChange` (`string \| null`, or `string[]` with `multiple`, shown as tags), `placeholder`, `name`, `empty`, `itemTemplate`, and `disabled`, `required`, `form`, `id`, `aria-label`/`aria-labelledby` for the field; leaving the field empty clears one value. From parts: `.Input` (an `Input`, with `size` and the Field props on the root), `.Menu`, `.List`, `.Item` (`value`, `checked`, `disabled`), `.Group` (`label`), `.Empty`; you filter, keep the value and set the field's text in `onSelect`.                                                                                                                                   |
| `TreeSelect`   | `data` (nodes: `value`, `label`, `disabled`, `icon`, `children`, `hasChildren`, `isLoading`, `loadError`, `onRetry`), `selectionMode` (`'single'`, `'checkbox'`, `'checkbox-independent'`), `value`/`defaultValue`/`onChange` (`string \| null`, or `string[]` in the checkbox modes, shown as tags), `checkedStrategy` (`'child'` leaves, `'parent'` topmost, `'all'`), `parentsSelectable`, `closeOnSelect`, `searchable` with `query`/`defaultQuery`/`onQueryChange`, `filter(query, item, path)` and `empty`, `expanded`/`defaultExpanded`/`onExpandedChange` (fetch lazy branches here), `open`/`defaultOpen`/`onOpenChange`, `clearable`, `itemTemplate`, `labels` (`choose`, `search`, `clear`, `loading`, `retry`, `loadingAnnouncement`, `loadedAnnouncement`), `name`, `form`, `required`, `disabled`, `color`, `size`, `isRounded`, `position`, `appendToBody` and the Field props. The field is a read-only combobox that opens a dialog; the `ref` is the field's.                                                |
| `Cascader`     | `data` (TreeSelect's nodes), `value`/`defaultValue`/`onChange` (the picked node's `value`, `string \| null`; the field shows its path from `data`, joined with `labels.separator`, `" / "` by default), `parentsSelectable` (leaves only without it), `closeOnSelect` (default `true`), `searchable` with `query`/`defaultQuery`/`onQueryChange`, `filter(query, item, path)` and `empty` (a flat list of matching paths replaces the columns), `expanded`/`defaultExpanded`/`onExpandedChange` (the open path; fetch lazy columns here), `open`/`defaultOpen`/`onOpenChange`, `clearable`, `itemTemplate`, `labels` (`choose`, `search`, `clear`, `separator`, `opens`, `loading`, `retry`, `loadingAnnouncement`, `loadedAnnouncement`), `name`, `form`, `required`, `disabled`, `color`, `size`, `isRounded`, `position`, `appendToBody` and the Field props. The field is a read-only combobox that opens a dialog of one listbox per level; a column opens on a click or Right, never on hover; the `ref` is the field's. |
| `Slider`       | `min`, `max`, `step`, single or dual thumb (`value` number or `[number, number]`), `tooltip` (`'auto' \| 'always' \| 'hidden'`), vertical orientation, `color`, `size`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `Numberinput`  | `value`/`onChange`, `min`, `max`, `step`, increment/decrement buttons, stepper variant, `labels` (the buttons' names, `increase` and `decrease`, in the page's language), `color`, `size`, `isLoading` (set it here, not on a `Control` around it, whose spinner covers the right-hand button). `readOnly` stops typing, the buttons and the arrow keys, and the value still posts; `editable={false}` stops only typing. `allowEmpty` lets the field be cleared: `onChange` then gets `null`, and `value` takes `null` for empty (without it a cleared field puts the last number back and `onChange` only gets numbers). A `variant="stepper"` at the default or small size takes its buttons' 24px targets from the room above and below it, 5px at the default size and 10px small, so leave that room, between two stacked steppers too.                                                                                                                                                                                  |
| `PinInput`     | `length` (6), `value`/`defaultValue`/`onChange` (the code as a string), `onComplete(code)` once a change fills the last box, `type` (`'number'` or `'alphanumeric'`), `isMasked`, `name`, `color`, `size`, `isRounded`, `disabled` and the Field props. One input holds the code (`autoComplete="one-time-code"`); a paste replaces it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `Rate`         | `value`/`onChange`, `max`, `precision` (1 / 0.5 / 0.25), `customIcon` or `iconName`, `showScore`/`showText`/`texts`, `disabled`, `labels` (`group`, `star(value)`) for the names a screen reader hears, in your language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `Taginput`     | `value` (array)/`onChange`, autocomplete suggestions, configurable confirm keys, closable tags, `color`, `size`; `labels.input` names the input in your language when no label does, and `labels.suggestions` the list when no label with an id does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## Date / time inputs

`DateInput`, `TimeInput`, `DateTimeInput`, `DateRangeInput`, `TimeRangeInput`, `DateTimeRangeInput`, `MultiDateInput` (convenience) and their `*Base`
variants. Field/Control composition like the other convenience inputs, with picker UIs (native
with custom fallback). An `inline` picker renders no `Control` anywhere, so leave its
Control-level props out: they do nothing there and warn in development.

Their helper props go on the picker's container, so a margin or a width moves the field and its
launcher together. The background helpers style the field itself, and the text helpers style the
field and the popover, so `backgroundColor`, `textWeight` or `fontFamily` work on a picker as they
do on `Input`.

Every one of them has a launcher button at the inline end (`triggerIcon`), the right edge on a
left-to-right page and the left edge on a right-to-left one. The calendar or clock icon sits at
the inline start. A picker with its own `locale` or `dir` gives the `Control` it renders the same
`dir`, so the two stay apart; inside your own `Control`, set that `dir` on it. With no `position`
the popover lines up with the field's start edge, its right edge right to left, and a `position`
you pass stays physical. The launcher gives way to the loading spinner of the `Control` they sit
in, which shares that edge. A convenience input sits in the
`Control` it renders for its own `isLoading`, unless it is inside your own `Control`; a `*Base`
variant only ever sits in yours. Inside your own `Control`, put `isLoading` on that `Control`: the
convenience input renders no `Control` of its own there, so its own `isLoading` draws nothing and
warns in development.
Passing `triggerIcon` explicitly overrides this.

The date and time pickers (not `ColorInput`) also take `clearable`, off by default: a clear button
beside the launcher while there is a value. It calls `onChange` with `null`, `[null, null]` for a
range or `[]` for `MultiDateInput`, and puts focus on the field. It's hidden while the picker is
`disabled`, `readOnly`, loading or `inline`, and a phone's native input gets none. `labels.clear`
names it.

```tsx
<Field label="Date">
  <Control isLoading>
    <DateInput />
  </Control>
</Field>
```

For an app in another language, wrap it, or the form, in `LocaleProvider` rather than passing the
same `locale` to every picker. The pickers inside take its locale for their day and month names, the
digits their calendar and time wheels write numbers in, the time wheels' words for AM and PM, and
any `Intl` `format`, and start the week on that locale's first day (Monday for `"de"`), unless one
sets `locale` or `firstDayOfWeek` itself. Outside a provider the week starts on Sunday, and so does
a picker given its own `dayNames`, which it shows exactly as given and which screen readers hear as
the columns' names: pass `firstDayOfWeek` with them and list them from that day. With server
rendering, set a locale: without one, an `inline` calendar names its days in the server's language
on the server and the reader's in the browser, and hydration fails to match whenever the two
languages differ. Give an `inline` picker a `value` or `defaultValue` there too: without one it
opens on the month the clock reads, and the server's clock and the reader's can read different
months.

```tsx
<LocaleProvider locale="de">
  <DateInput label="Liefertermin" />
</LocaleProvider>
```

The same provider makes `Combobox` (with `data`), `Autocomplete` and `Taginput` filter the way its
language compares letters, ignoring accents where it treats them alike ("cafe" finds "Café"), and
writes the numbers `Slider`'s output, `Rate`'s score, `Taginput`'s counter and `File`'s count show
in its digits. Don't fold accents by hand in `data` for those. `Rate`'s star names don't follow
it: translate them with its `labels`.

For a value that is a month or a year (card expiry, billing period, graduation year), use
`DateInput` with `granularity="month"` or `granularity="year"` rather than building a select or a
separate picker. The value is still a `Date`: the first day of the month, or 1 January of the
year. The default `format` becomes `'YYYY-MM'` or `'YYYY'`, and `min` / `max` /
`shouldDisableDate` judge whole periods (a month is selectable while any day in it is).

The same prop picks a week or a quarter: `granularity="week"` keeps the day grid and a click on
any day picks its whole week, and `granularity="quarter"` shows the year's four quarters. The
value is the first day of the week (by `firstDayOfWeek`) or of the quarter. A quarter's field
reads `2026-Q3` (the `Q` format token), and a week's shows its first day and takes a typed date
as free text. `weekNumbers` adds a week-number column to the day grid, on `DateInput`,
`DateRangeInput`, `DateTimeInput`, `DateTimeRangeInput` and `Calendar`: ISO 8601 numbers when the week starts on
Monday, else counted from the week holding 1 January. Don't build either from a `Select` of
weeks or quarters.

```tsx
<DateInput
  label="Sprint week"
  granularity="week"
  firstDayOfWeek={1}
  weekNumbers
  value={week}
  onChange={setWeek}
/>
<DateInput label="Reporting quarter" granularity="quarter" value={quarter} onChange={setQuarter} />
```

```tsx
<DateInput
  label="Card expiry"
  granularity="month"
  format="MM/YY"
  min={new Date()}
  value={expiry}
  onChange={setExpiry}
/>
```

For a start and an end (a stay, a report period, a leave request), use `DateRangeInput`
rather than two `DateInput`s with hand-wired `min`/`max`. Its value is a `[start, end]` pair
of `Date | null`, kept in order. The calendar picks the start, then the end, and reports
only finished ranges; typing reports each end as it changes, so handle `[start, null]`.
`min`, `max`, `shouldDisableDate` and `unselectableDates` apply to both ends, and a range
can't include a disabled day unless you pass `allowDisabledInRange`. With a `name`, two
hidden inputs submit `name[start]` and `name[end]` as `YYYY-MM-DD` (`startName` / `endName`
rename them). `label` names the whole field as a group; the two inputs are named by
`labels.rangeStart` / `labels.rangeEnd`. `monthsToShow={2}` shows two months side by side, in
the popover and `inline`, for ranges that often cross a month's end, such as stays.

For a range of weeks, months, quarters or years (a report period, a contract term), set the
same `granularity` as on `DateInput`. Each end is the first day of its period, **and so is the
end's**: June to August 2026 is `[1 June, 1 August]`, not 31 August. So filter with
`d >= start && d < firstDayAfter(end)`, where for months that day is
`new Date(end.getFullYear(), end.getMonth() + 1, 1)`, and never with `d <= end`. The hidden
inputs submit `YYYY-MM` at `"month"`, `YYYY` at `"year"`, and the first day at `"week"` and
`"quarter"`.

```tsx
const [stay, setStay] = useState<DateRangeValue>([null, null]);

<DateRangeInput
  label="Stay"
  name="stay"
  min={new Date()}
  value={stay}
  onChange={setStay}
  color={stay[0] && !stay[1] ? 'danger' : undefined}
  message={stay[0] && !stay[1] ? 'Pick a check-out date.' : undefined}
/>;
```

For several dates that don't run together (days off, shifts, the dates of a class), use
`MultiDateInput` rather than a list of `DateInput`s or a `DateInput` with an "Add" button. Its value
is a `Date[]`: a click adds a day and another takes it out, and `onChange` gets the whole list,
earliest first. `maxSelected` caps it, and `granularity` picks weeks, months, quarters or years
instead. The field shows the dates and takes no typing, with no native mode for phones, and the
popover stays open between picks unless you set `closeOnSelect`. With a `name`, each date submits
under it, so read them with `formData.getAll('days')`. On the page, use its `inline`, or
`Calendar selectionMode="multiple"` outside a form.

```tsx
const [days, setDays] = useState<Date[]>([]);

<MultiDateInput
  label="Days off"
  name="days"
  message="Pick up to five."
  maxSelected={5}
  value={days}
  onChange={setDays}
/>;
```

For a start and an end time (opening hours, a shift, a meeting slot), use `TimeRangeInput`
rather than two `TimeInput`s. Its value is the same `[start, end]` pair of `Date | null`
(`TimeRangeValue`), each end read for its time of day, and it takes `TimeInput`'s time props
(`hourFormat`, `enableSeconds`, `incrementMinutes`, `min`, `max`, `unselectableTimes`) for both
ends. The ends are ordered by time of day alone, whatever dates they carry. The end can't come
before the start, and a start moved past the end clears the end, so handle `[start, null]`
(the end comes back if the start returns to before it during the same edit).
For a range over midnight (a night shift) pass `allowOvernight`: the end may then come before
the start and reads as the next day's, but the component adds no day to it. With a `name`, two
hidden inputs submit `name[start]` and `name[end]` as `HH:mm` (`HH:mm:ss` with
`enableSeconds`). `label` names the whole field as a group; the two inputs are named by
`labels.timeRangeStart` / `labels.timeRangeEnd`.

```tsx
const [hours, setHours] = useState<TimeRangeValue>([null, null]);

<TimeRangeInput
  label="Opening hours"
  name="hours"
  incrementMinutes={15}
  value={hours}
  onChange={setHours}
/>;
```

For a range from one date and time to another (a booking, a stay with check-in and check-out
times, an outage window), use `DateTimeRangeInput` rather than a `DateRangeInput` beside two
`TimeInput`s. Its value is the same `[start, end]` pair (`DateTimeRangeValue`), each end a
whole date and time. It takes `DateRangeInput`'s calendar props (`monthsToShow`,
`shouldDisableDate`, `unselectableDates`, `allowDisabledInRange`) and `DateTimeInput`'s time
props (`hourFormat`, `enableSeconds`, `incrementMinutes`, `unselectableTimes`), and `min` and
`max` bound both ends as date-times. The calendar commits a finished range of days, each with
the time its end had (midnight for a new range), and a time button for each end opens its
wheels. The end can't come before the start, and a start typed or turned past the end clears
the end, so handle `[start, null]`. `closeOnSelect` is off by default, as in `DateTimeInput`,
since the times are still to set. With a `name`, two hidden inputs submit `name[start]` and
`name[end]` as `YYYY-MM-DDTHH:mm`. `label` names the whole field as a group; the two inputs
are named by `labels.rangeStart` / `labels.rangeEnd`.

```tsx
const [booking, setBooking] = useState<DateTimeRangeValue>([null, null]);

<DateTimeRangeInput
  label="Booking"
  name="booking"
  incrementMinutes={15}
  value={booking}
  onChange={setBooking}
/>;
```

For months on the page that say something about each day (free slots, fares, holidays, an
agenda), use `Calendar` rather than an `inline` picker with content drawn over it. It's the
pickers' grid with no `Field`, label or hidden input, so a form that posts a date still uses
`DateInput inline`. A click picks: `selectionMode` is `'single'` (`Date | null`, as on
`DateInput`), `'multiple'` (`Date[]`, as on `MultiDateInput`, capped by `maxSelected`) or `'range'`
(`[start, end]`, as on `DateRangeInput`, reported once both ends are picked), and each takes
`granularity` for weeks, months, quarters or years. `readOnly` reads days without picking
them and `disabled` stops both. `dayTemplate(date, state)` draws short content under a day's
number, and because a day's name is its full date, which a screen reader reads instead, pair it
with `getDayLabel(date, label, shownNumber)` to say the same thing: `shownNumber` (the day's
number as it shows) and the words it draws first, then `label`, so speech input matches what
shows.
`month`/`defaultMonth`/`onMonthChange` hold the month on show, so load each month's data in
`onMonthChange` and set `loading` while it arrives. `monthsToShow` sets months side by side, and
`isFullwidth` stretches the days to the container. Name it with `aria-label` or `aria-labelledby`.
On a server-rendered page give it a `month`, a `defaultMonth` or a picked `value`, since without one
the first month comes from the clock, and a `locale` (or a `LocaleProvider` around it), since
without one the month and weekday names come in the server's language on the server.

```tsx
const [month, setMonth] = useState(new Date(2026, 10, 1));
const [day, setDay] = useState<Date | null>(null);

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
/>;
```

### TimeGrid — `form/TimeGrid.tsx`

A grid of time slots as buttons where one is picked: the free times of a booking flow, where
`TimeInput` is for any time at all. `value`/`defaultValue`/`onChange` take and report the `Date`
`TimeInput` does. A pick is the slot's time on the date `value` holds, or on today's with nothing
picked, so one `Date` in state serves a `Calendar` and the grid beside it.

The slots come from `min`, `max` and `step` (minutes, default 30), or from `data`, a list of
24-hour `'HH:mm'` strings or `Date`s shown in the order given. `getTimeSlots({ min, max, step })`
builds such a list, to filter before passing it as `data`. `min` and `max` take an `'HH:mm'`
string or a `Date` and read only the time of day. `unselectableTimes={d => boolean}` rules slots
out, and with `data` so do `min` and `max`: those slots stay in the grid, disabled. `disabled`
disables them all. `allowDeselect` lets a second click on the checked slot clear it, which
reports `null`.

`hourFormat="12"`, `enableSeconds`, `format` and `locale` write the slots as on `TimeInput`.
`color` fills the checked slot (default `primary`), `size` sizes them all, and `columns` sets how
many sit in a row, with `columnsMobile`, `columnsTablet`, `columnsDesktop`, `columnsWidescreen`
and `columnsFullhd` per viewport; left out, the grid fits as many as there's room for. `name`
sends the time with a form as `HH:mm`, as `TimeInput` does.

It takes `label`, `message` and the other Field props, and is a radio group to a screen reader:
one tab stop, and the arrow keys move to the next slot and pick it. The `label`, or a labeled
`Field` around it, names the group, and so does an `aria-label`.

```tsx
const [when, setWhen] = useState<Date | null>(null);

<TimeGrid
  label="Pick a time"
  min="09:00"
  max="17:00"
  step={30}
  unselectableTimes={d => booked.includes(d.getHours())}
  value={when}
  onChange={setWhen}
  name="time"
/>;
```

## Color — `form/ColorPicker.tsx`, `form/ColorInput.tsx`

`ColorPicker` is a panel: a saturation and brightness square, a hue slider, and the value as text
you can type in. `value`/`defaultValue` take any color it reads (hex, `rgb()`, `hsl()`, a CSS
name); `onChange(value)` fires on every drag step and `onChangeEnd(value)` once a change is done
(the place to save). `format` writes `'hsl'` (default, `hsl(171, 100%, 41%)`, the channels
`Theme`'s `primaryH`/`primaryS`/`primaryL` take), `'hex'` or `'rgb'`; `alpha` adds a slider and
writes `hsla()`, `#rrggbbaa` or `rgba()`. `swatches` takes colors (strings or `{ color, label }`)
or `"bulma"` for the page's six theme colors, read from its CSS variables. `eyeDropper` adds a
screen picker where the browser has one. `name` adds a hidden input; it takes the Field props and
a disabled `Fieldset`. Parts for a layout of your own: `ColorPicker.Area`, `.HueSlider`,
`.AlphaSlider`, `.Swatches`, `.Input`, inside a `ColorPicker`. Don't hand-build a picker from
`Slider`s, and don't reach for `<Input type="color">` unless the browser's own well (hex only,
never empty) is enough. `ColorSwatch` (`color`, `label`) shows a color without choosing one.

`ColorInput` is the field: the value as text you can type (committed on Enter or blur, `''`
for none, so `required` works), a swatch, and a launcher that opens the same square, hue,
`alpha`, `swatches` and `eyeDropper` in the pickers' popover. It opens on the launcher, the
swatch or Alt+ArrowDown; `openOnFocus` and `closeOnSwatchClick` are opt-in. It takes the same
`value`/`onChange`/`onChangeEnd`/`format`, the Field props, `isLoading`, and `Input`'s
`color`/`size`/`isRounded`. `ColorInputBase` is the field without Field and Control. Their
helper props place as the date pickers' do.

## Validation-related props (no library)

There is no validation engine. The props you use to reflect externally-computed validation are:

- `color` — `'danger'` for an error, `'success'` for valid.
- `message` — the help/validation text (rendered as `<p class="help">`), which describes the control
  through `aria-describedby`, so it's read when the field takes focus.
- `messageColor` — colors that help text to match (`'danger'`, `'success'`, …).
- `aria-invalid` — tells a screen reader the field is invalid. A danger `color` (or `messageColor`
  with no `color`) and a `message` set it for you. Pass `aria-invalid={false}` for a red field that
  isn't an error, and pass it yourself on a control with no `message` (the skill's validation
  section says which).
