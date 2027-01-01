---
title: Switch
sidebar_label: Switch
description: The `Switch` component provides a toggle switch for boolean on/off states.
---

# Switch

## Overview

<!-- bestax:generated overview -->

The `Switch` component provides a toggle switch for boolean on/off states.

<!-- /bestax:generated overview -->

It's built on top of a checkbox input and supports multiple colors, sizes, and style variants. Perfect for settings pages, feature toggles, and preference selections.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Switch } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Switch

A simple switch with a label.

```tsx live
function example() {
  return <Switch>Enable notifications</Switch>;
}
```

---

### Colors

Switch with different color variants.

```tsx live
function example() {
  return (
    <Block display="flex" flexDirection="column">
      <Switch color="primary" defaultChecked>
        Primary
      </Switch>
      <Switch color="link" defaultChecked>
        Link
      </Switch>
      <Switch color="info" defaultChecked>
        Info
      </Switch>
      <Switch color="success" defaultChecked>
        Success
      </Switch>
      <Switch color="warning" defaultChecked>
        Warning
      </Switch>
      <Switch color="danger" defaultChecked>
        Danger
      </Switch>
    </Block>
  );
}
```

---

### Sizes

Switch with different size variants.

```tsx live
function example() {
  return (
    <Block display="flex" flexDirection="column" gap="1">
      <Switch size="small" defaultChecked>
        Small
      </Switch>
      <Switch size="normal" defaultChecked>
        Normal
      </Switch>
      <Switch size="medium" defaultChecked>
        Medium
      </Switch>
      <Switch size="large" defaultChecked>
        Large
      </Switch>
    </Block>
  );
}
```

---

### Valid Colors and Sizes

The values `color`, `passiveType` and `size` accept are exported as readonly tuples: `switchColors` for the two color props, and `switchSizes` for `size`. The prop types are built from them, so they hold the same values as the Props table below. Map over them to build a color or size picker, or check a value that arrives at runtime (from a CMS or a query string, say) before you pass it in: a value outside the tuple adds no modifier class. Import them from the package root. The [valid value constants](../helpers/valid-values.md#form-control-constants) page covers the typing and validation idioms.

```tsx live
import { Block, Switch } from '@allxsmith/bestax-bulma';
import { switchColors, switchSizes } from '@allxsmith/bestax-bulma';

function example() {
  return (
    <>
      <Block display="flex" flexDirection="column">
        {switchColors.map(color => (
          <Switch key={color} color={color} defaultChecked>
            {color}
          </Switch>
        ))}
      </Block>
      <Block display="flex" flexDirection="column">
        {switchSizes.map(size => (
          <Switch key={size} size={size} defaultChecked>
            {size}
          </Switch>
        ))}
      </Block>
    </>
  );
}
```

---

### Rounded Style

Switch with rounded (pill) style.

```tsx live
function example() {
  return (
    <Switch isRounded color="success" defaultChecked>
      Rounded switch
    </Switch>
  );
}
```

---

### Thin Style

Switch with thin track style.

```tsx live
function example() {
  return (
    <Switch isThin color="info" defaultChecked>
      Thin switch
    </Switch>
  );
}
```

---

### Outlined Style

Switch with outlined style.

```tsx live
function example() {
  return (
    <Block display="flex" flexDirection="column">
      <Switch isOutlined color="primary" defaultChecked>
        Primary outlined
      </Switch>
      <Switch isOutlined color="success" defaultChecked>
        Success outlined
      </Switch>
    </Block>
  );
}
```

---

### RTL Layout

Switch with label on the left side.

```tsx live
function example() {
  return (
    <Switch isRtl color="primary" defaultChecked>
      Label on left
    </Switch>
  );
}
```

---

### Disabled State

Disabled switches.

```tsx live
function example() {
  return (
    <Block display="flex" flexDirection="column">
      <Switch disabled>Disabled unchecked</Switch>
      <Switch disabled defaultChecked color="success">
        Disabled checked
      </Switch>
    </Block>
  );
}
```

---

### Help Text and Errors

A `message` shows under the switch and describes it, so a screen reader reads it after the label. In
red, through `messageColor="danger"` or `color="danger"`, it also marks the switch as invalid.

```tsx live
<Block>
  <Field>
    <Switch message="You can turn this off at any time">Text me updates</Switch>
  </Field>
  <Field>
    <Switch message="Turn this on to go live" messageColor="danger">
      Two-step sign-in
    </Switch>
  </Field>
</Block>
```

---

### Announced as a Switch

A Switch is a native checkbox, so a screen reader calls it one. `role="switch"` has it announced as a switch instead.

```tsx live
<Switch role="switch" defaultChecked>
  Wi-Fi
</Switch>
```

---

### Controlled Usage

Switch with controlled state.

```tsx live
function example() {
  const [isEnabled, setIsEnabled] = useState(false);

  return (
    <Block>
      <Switch
        color="primary"
        checked={isEnabled}
        onChange={e => setIsEnabled(e.target.checked)}
      >
        Feature is {isEnabled ? 'enabled' : 'disabled'}
      </Switch>
      <Paragraph mt="2">
        State: <Strong>{isEnabled ? 'ON' : 'OFF'}</Strong>
      </Paragraph>
    </Block>
  );
}
```

---

### Settings Panel Example

Multiple switches for a settings panel.

```tsx live
function example() {
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: false,
    autoSave: true,
  });

  const updateSetting =
    (key: keyof typeof settings) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSettings(prev => ({ ...prev, [key]: e.target.checked }));
    };

  return (
    <Block style={{ maxWidth: '300px' }}>
      <Title size="5">Settings</Title>
      <Block display="flex" flexDirection="column">
        <Switch
          color="primary"
          checked={settings.notifications}
          onChange={updateSetting('notifications')}
        >
          Push notifications
        </Switch>
        <Switch
          color="info"
          checked={settings.darkMode}
          onChange={updateSetting('darkMode')}
        >
          Dark mode
        </Switch>
        <Switch
          color="success"
          checked={settings.autoSave}
          onChange={updateSetting('autoSave')}
        >
          Auto-save
        </Switch>
      </Block>
    </Block>
  );
}
```

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds `true` or `false`, validates it with a schema, and shows the field's error under the switch.

The field holds `true` while the switch is on and `false` while it's off.

`Switch` has no `label` prop and no `Field` around it, so put it in a `Field` for the spacing a
form's fields have.

```tsx live
import { z } from 'zod';

function Alerts() {
  const schema = z.object({ signIns: z.boolean(), offers: z.boolean() });
  const form = useForm({
    schema,
    defaultValues: { signIns: true, offers: false },
  });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Alerts"
      onSubmit={values => setSaved(values.signIns ? 'on' : 'off')}
    >
      <Field>
        <Switch
          bind={form.field('signIns')}
          message="From a device we don't know"
        >
          Email me about sign-ins
        </Switch>
      </Field>
      <Field>
        <Switch bind={form.field('offers')}>Email me offers</Switch>
      </Field>
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Sign-in alerts are ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### The Error

A rule that needs the switch on, or on only with something else, goes in the schema. The error shows
under the switch, in place of its `message`.

```tsx live
import { z } from 'zod';

function Backups() {
  const schema = z.object({
    backups: z.boolean().refine(on => on, 'This plan needs backups on'),
  });
  const form = useForm({ schema, defaultValues: { backups: false } });

  return (
    <Form form={form} aria-label="Backups" onSubmit={() => {}}>
      <Field>
        <Switch
          bind={form.field('backups')}
          message="Kept for 30 days"
          isRounded
        >
          Daily backups
        </Switch>
      </Field>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

---

## Accessibility

- The Switch is built on a native checkbox input for proper keyboard navigation
- Use the `children` prop to provide a visible label
- For icon-only switches, provide an `aria-label` prop
- A `message` describes the switch through `aria-describedby`, after any ids you pass there. A red one also marks it `aria-invalid`, unless you pass an `aria-invalid` of your own.
- Space toggles a focused switch, as it does a checkbox.
- A screen reader announces a Switch as a checkbox, since that's the input it's built on. Pass `role="switch"` to have it announced as a switch, as in [Announced as a Switch](#announced-as-a-switch). The input keeps its checked state, so `checked`, `onChange` and the form value work the same either way.
- In forced colors (Windows contrast themes), the track and the knob take system colors, so the knob shows which side it's on in every style. Off, the knob and the edge are in the system's button text color. On, the default style's track fills with the highlight color and the knob takes the color made to read on it, while a thin or outlined switch, whose track doesn't fill, draws its knob and edge in the highlight color. Disabled, it draws in gray at full strength rather than dimmed: the edge, the knob, the label, and the default style's track when on, with the knob in the page's color on it.
- A small switch draws its track 18px tall, and a thin one with no text is only as tall as its track, under the 24px minimum target size of WCAG 2.5.8. bestax's styles put a transparent band right below the switch, as wide as it, which takes its presses too, so the switch and the band make a target 24px tall. The track, the text and the layout around them stay as they are. Another switch, or a Bulma form control or button, that comes after it in the page paints over the band and keeps its own presses, so a switch stacked on one of those with no gap keeps the target it draws: 18px tall for a small one, and only its track for a thin one with no text. Give it room below, as the sizes example above does. Anything else that close, such as text or a plain link, sits under the band, and a press on it toggles the switch.

---

## Related

- [Checkbox](./checkbox.md) - Standard checkbox input
- [Field](./field.md) - Form field wrapper

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color`          | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color variant for the switch.                                                                                                                                                                                                                                                                                                                                         |
| `size`           | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size of the switch. A small one draws 18px tall and takes the rest of its 24px target from a transparent band right below it, so leave it room below: stacked flush on another switch or a control, it keeps the 18px.                                                                                                                                                |
| `isRounded`      | `boolean`                                                                       | `false` | Use rounded switch style.                                                                                                                                                                                                                                                                                                                                             |
| `isThin`         | `boolean`                                                                       | `false` | Use thin switch style. With no text, a thin switch is only as tall as its track and takes the rest of its 24px target from a transparent band right below it, so leave it room below: stacked flush on another switch or a control, it keeps the height it draws.                                                                                                     |
| `isOutlined`     | `boolean`                                                                       | `false` | Use outlined switch style.                                                                                                                                                                                                                                                                                                                                            |
| `isRtl`          | `boolean`                                                                       | `false` | Right-to-left layout (label on left).                                                                                                                                                                                                                                                                                                                                 |
| `passiveType`    | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color when the switch is in the off/passive state.                                                                                                                                                                                                                                                                                                                    |
| `textColor`      | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`         | —       | Text color helper.                                                                                                                                                                                                                                                                                                                                                    |
| `children`       | `React.ReactNode`                                                               | —       | Label content for the switch.                                                                                                                                                                                                                                                                                                                                         |
| `message`        | `React.ReactNode`                                                               | —       | Help or validation text under the switch. It describes the `<input>` through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Pass `aria-invalid={false}` for a red switch that isn't invalid.                                          |
| `messageColor`   | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                          |
| `role`           | `React.AriaRole`                                                                | —       | The input's role. Unset, the input is a native checkbox, so a screen reader announces the switch as a checkbox. Pass `"switch"` to have it announced as a switch. The input's checked state still carries the value, so `checked`, `onChange` and the form value work the same either way.                                                                            |
| `bind`           | `FieldBinding<boolean \| null \| undefined>`                                    | —       | Ties the switch to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds `true` or `false`, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `checked` and `defaultChecked`. `value` stays yours. |
| `checked`        | `boolean`                                                                       | —       | Controlled checked state.                                                                                                                                                                                                                                                                                                                                             |
| `defaultChecked` | `boolean`                                                                       | `false` | Default checked state for uncontrolled usage.                                                                                                                                                                                                                                                                                                                         |
| `disabled`       | `boolean`                                                                       | `false` | Whether the switch is disabled.                                                                                                                                                                                                                                                                                                                                       |
| `className`      | `string`                                                                        | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                               |
| `onChange`       | `(event: React.ChangeEvent<HTMLInputElement>) => void`                          | —       | Callback when switch state changes.                                                                                                                                                                                                                                                                                                                                   |
| `ref`            | `React.Ref<HTMLInputElement>`                                                   | —       | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                   |
| `...`            | All standard `<input>` attributes and Bulma helper props                        | —       | Helper props go on the outer `<label>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                 |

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

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Switch` registers these variables on its own `.switch` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                         | Sass Variable                 | Default                            |
| ------------------------------------ | ----------------------------- | ---------------------------------- |
| `--bulma-switch-width`               | `$switch-width`               | `2.75em`                           |
| `--bulma-switch-height`              | `$switch-height`              | `1.5em`                            |
| `--bulma-switch-padding`             | `$switch-padding`             | `0.1875em`                         |
| `--bulma-switch-border-width`        | `$switch-border-width`        | `1px`                              |
| `--bulma-switch-background`          | `$switch-background`          | `var(--bulma-grey-light)`          |
| `--bulma-switch-circle-color`        | `$switch-circle-color`        | `var(--bulma-scheme-main)`         |
| `--bulma-switch-active-color`        | `$switch-active-color`        | `var(--bulma-primary)`             |
| `--bulma-switch-radius`              | `$switch-radius`              | `var(--bulma-radius-rounded)`      |
| `--bulma-switch-label-gap`           | `$switch-label-gap`           | `0.5em`                            |
| `--bulma-switch-transition-duration` | `$switch-transition-duration` | `var(--bulma-duration)`            |
| `--bulma-switch-circle-shadow`       | `$switch-circle-shadow`       | `0 2px 3px rgba(10, 10, 10, 0.1)`  |
| `--bulma-switch-focus-shadow`        | `$switch-focus-shadow`        | `0 0 0 0.125em rgba(0, 0, 0, 0.1)` |
| `--bulma-switch-thin-height`         | `$switch-thin-height`         | `0.75em`                           |
| `--bulma-switch-thin-circle-size`    | `$switch-thin-circle-size`    | `1.25em`                           |

<!-- /bestax:generated cssvars -->

The circle is `$switch-circle-color-light`, `var(--bulma-white-ter)` by default, a soft gray
rather than white, when the OS prefers a light scheme or the switch sits in a light scheme pinned
the way Bulma reads one: `data-theme="light"` or `.theme-light` on the switch or an element around
it, `data-bestax-theme` and `.bestax-theme-light` in a prefixed build. `Theme`'s `colorMode` writes
the attribute on `<html>`. A dark pin on the switch or anywhere around it gives
`$switch-circle-color`, even with a light pin closer in. A `--bulma-switch-circle-color` set on the
switch draws one color on every scheme.
