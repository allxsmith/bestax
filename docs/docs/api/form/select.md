---
title: Select
sidebar_label: Select
description: The `Select` component provides a Bulma-styled dropdown for selecting one or more options.
---

# Select

## Overview

<!-- bestax:generated overview -->

The `Select` component provides a Bulma-styled dropdown for selecting one or more options.

<!-- /bestax:generated overview -->

It supports color, size, rounded corners, loading, hover/focus state, multiselect, fullwidth, icons, and Bulma helper props.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Select, Field, Control } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

`Select` is a convenience component that internally composes `Field` and `Control`. For most form fields, use `<Select>` directly with its props (`label`, `color`, `size`, `iconLeftName`, `message`, `horizontal`, etc.). Reach for explicit `<Field>` + `<Control>` composition only when you need a layout the convenience props can't express — most commonly **form addons**, **horizontal layouts that mix multiple sub-fields**, or **fullwidth selects inside addons**.

### Default Select

A standard dropdown. The `children` prop provides the `<option>` elements.

```tsx live
<Select label="Default">
  <option value="">Please select</option>
  <option value="option1">Option 1</option>
  <option value="option2">Option 2</option>
</Select>
```

---

### Multi Select

Set the `multiple` prop to enable multi-selection. The `multipleSize` prop controls how many options are visible at once.

```tsx live
<Select label="Multi Select" multiple multipleSize={10}>
  <option value="huck">Huckleberry Finn</option>
  <option value="tom">Tom Sawyer</option>
  <option value="becky">Becky Thatcher</option>
  <option value="jim">Jim</option>
  <option value="pap">Pap Finn</option>
  <option value="duke">The Duke</option>
  <option value="king">The King</option>
  <option value="widow">Widow Douglas</option>
  <option value="judge">Judge Thatcher</option>
  <option value="sid">Sid Sawyer</option>
</Select>
```

---

### Colored Select

The `color` prop applies Bulma color modifiers.

```tsx live
<>
  <Select label="Primary" color="primary">
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </Select>
  <Select label="Link" color="link">
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </Select>
  <Select label="Info" color="info">
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </Select>
  <Select label="Success" color="success">
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </Select>
  <Select label="Warning" color="warning">
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </Select>
  <Select label="Danger" color="danger">
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </Select>
</>
```

---

### Rounded Style

The `isRounded` prop gives the select rounded corners.

```tsx live
<Select label="Rounded" isRounded>
  <option value="">Please select</option>
  <option value="option1">Option 1</option>
  <option value="option2">Option 2</option>
</Select>
```

---

### Sizes

The `size` prop controls the select's size.

```tsx live
<>
  <Select label="Small" size="small">
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
    <option value="option2">Option 2</option>
  </Select>
  <Select label="Normal">
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
    <option value="option2">Option 2</option>
  </Select>
  <Select label="Medium" size="medium">
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
    <option value="option2">Option 2</option>
  </Select>
  <Select label="Large" size="large">
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
    <option value="option2">Option 2</option>
  </Select>
</>
```

---

### States

`isHovered`, `isFocused`, and `isLoading` force the corresponding state on the select. A screen reader doesn't hear the spinner, so the loading one says so in its `message` as well.

```tsx live
<>
  <Select label="Normal">
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
  </Select>
  <Select label="Hover" isHovered>
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
  </Select>
  <Select label="Focus" isFocused>
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
  </Select>
  <Select label="Loading" isLoading message="Loading options…">
    <option value="">Please select</option>
    <option value="option1">Option 1</option>
  </Select>
</>
```

---

### Loading States by Size

The loading indicator at every select size.

```tsx live
<>
  <Select
    label="Loading Small"
    size="small"
    isLoading
    message="Loading options…"
  >
    <option value="">Please select</option>
  </Select>
  <Select label="Loading Normal" isLoading message="Loading options…">
    <option value="">Please select</option>
  </Select>
  <Select
    label="Loading Medium"
    size="medium"
    isLoading
    message="Loading options…"
  >
    <option value="">Please select</option>
  </Select>
  <Select
    label="Loading Large"
    size="large"
    isLoading
    message="Loading options…"
  >
    <option value="">Please select</option>
  </Select>
</>
```

---

### Disabled

Use the native `disabled` attribute to disable the select.

```tsx live
<Select label="Disabled" disabled>
  <option value="">Cannot change</option>
</Select>
```

---

### With Icons

Selects support a left icon only (Bulma's chevron occupies the right). Use the `iconLeftName` shortcut on `<Select>`.

```tsx live
<Select label="With Icons" iconLeftName="person">
  <option value="huck">Huckleberry Finn</option>
  <option value="tom">Tom Sawyer</option>
  <option value="becky">Becky Thatcher</option>
  <option value="jim">Jim</option>
  <option value="pap">Pap Finn</option>
</Select>
```

---

### With Icons and Size Variations

Match the icon size to the select size.

```tsx live
<>
  <Select
    label="With Icons Small"
    size="small"
    iconLeftName="person"
    iconLeftSize="small"
  >
    <option value="huck">Huckleberry Finn</option>
    <option value="tom">Tom Sawyer</option>
  </Select>
  <Select label="With Icons Normal" iconLeftName="person">
    <option value="huck">Huckleberry Finn</option>
    <option value="tom">Tom Sawyer</option>
  </Select>
  <Select
    label="With Icons Medium"
    size="medium"
    iconLeftName="person"
    iconLeftSize="medium"
  >
    <option value="huck">Huckleberry Finn</option>
    <option value="tom">Tom Sawyer</option>
  </Select>
  <Select
    label="With Icons Large"
    size="large"
    iconLeftName="person"
    iconLeftSize="large"
  >
    <option value="huck">Huckleberry Finn</option>
    <option value="tom">Tom Sawyer</option>
  </Select>
</>
```

---

### Form Addons

For multi-control rows like select + input + button, drop down to manual `Field` + `Control` composition.

#### Currency Select + Input + Button

A common pattern: a small select acting as a unit picker (currency, country code), an expanded input, and a submit button.

```tsx live
<Field label="Amount" labelProps={{ htmlFor: 'transfer-amount' }}>
  <Field hasAddons>
    <Control>
      <Select aria-label="Currency">
        <option>$</option>
        <option>£</option>
        <option>€</option>
      </Select>
    </Control>
    <Control isExpanded>
      <Input id="transfer-amount" type="text" placeholder="Amount of money" />
    </Control>
    <Control>
      <Button>Transfer</Button>
    </Control>
  </Field>
</Field>
```

#### Fullwidth Select + Button

Use `isFullwidth` on the Select with `isExpanded` on its Control to make the dropdown grow to fill the row.

```tsx live
<Field label="Country" labelProps={{ htmlFor: 'fullwidth-country' }}>
  <Field hasAddons>
    <Control isExpanded>
      <Select autoComplete="country" id="fullwidth-country" isFullwidth>
        <option>United States</option>
        <option>United Kingdom</option>
        <option>Canada</option>
        <option>France</option>
        <option>Germany</option>
      </Select>
    </Control>
    <Control>
      <Button color="primary">Choose</Button>
    </Control>
  </Field>
</Field>
```

---

### Horizontal — Select in Narrow Field

In horizontal forms, mark the inner `<Field narrow>` so it doesn't stretch the full row, and use `isFullwidth` on the Select to fill the narrow field.

```tsx live
<Field
  horizontal
  label="Department"
  labelProps={{ htmlFor: 'department-field' }}
>
  <Field.Body>
    <Field narrow>
      <Control>
        <Select id="department-field" isFullwidth>
          <option>Business development</option>
          <option>Marketing</option>
          <option>Sales</option>
        </Select>
      </Control>
    </Field>
  </Field.Body>
</Field>
```

---

### Context-Aware Rendering

The `Select` component is context-aware: it detects whether it is already inside a `Field` or `Control` and adjusts its rendering accordingly. You can use it standalone with a `label` prop (it wraps itself in Field+Control), inside a `Field` (it skips its own Field), or inside both `Field` and `Control` (it renders only the raw select).

#### Default (with label)

```tsx live
<Select autoComplete="country" label="Country">
  <option value="">Please select</option>
  <option value="us">United States</option>
  <option value="gb">United Kingdom</option>
  <option value="ca">Canada</option>
</Select>
```

---

#### With Field Wrapper

A labeled `Field` that holds the Select directly names it with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Select in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="Country" labelProps={{ htmlFor: 'country-field' }}>
      <Field.Body>
        <Field>
          <Select autoComplete="country" id="country-field">
            <option value="">Please select</option>
            <option value="us">United States</option>
            <option value="gb">United Kingdom</option>
            <option value="ca">Canada</option>
          </Select>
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
      label="Country"
      labelProps={{ htmlFor: 'country-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="globe">
            <Select autoComplete="country" id="country-field-control">
              <option value="">Please select</option>
              <option value="us">United States</option>
              <option value="gb">United Kingdom</option>
              <option value="ca">Canada</option>
            </Select>
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control`, `Select` renders no `Control` of its own, so the props it would hand one, such as the left icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above. Its `isLoading` still works there, since the select draws that spinner itself.

Inside a `Control` with no `Field` around it, `Select` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the picked value, or an array of them with `multiple`, validates it with a schema, and shows the field's error as the select's `color` and `message`.

The field holds the picked option's value. A field that's `undefined` in `defaultValues` starts on
the empty option, so give the select one: without it, a browser shows the first option while the
form still holds nothing. Write the `undefined` out: a field with no entry in `defaultValues`
leaves the form dirty after `form.reset()`.

```tsx live
import { z } from 'zod';

function Plan() {
  const schema = z.object({
    plan: z.enum(['free', 'team', 'studio'], 'Pick a plan'),
  });
  const form = useForm({ schema, defaultValues: { plan: undefined } });
  const [picked, setPicked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Plan"
      onSubmit={values => setPicked(values.plan)}
    >
      <Select
        bind={form.field('plan')}
        label="Plan"
        message="You can change it later"
      >
        <option value="">Pick a plan</option>
        <option value="free">Free</option>
        <option value="team">Team</option>
        <option value="studio">Studio</option>
      </Select>
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {picked && `You picked ${picked}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Several Values

With `multiple`, the field holds an array of every selected option's value, and it's empty with
nothing selected. Write `multiple` as a literal, since TypeScript reads the field's type from it.

```tsx live
import { z } from 'zod';

function Days() {
  const schema = z.object({
    days: z.array(z.string()).min(1, 'Pick a day'),
  });
  const form = useForm({ schema, defaultValues: { days: [] } });

  return (
    <Form form={form} aria-label="Days" onSubmit={() => {}}>
      <Select
        bind={form.field('days')}
        label="Open on"
        multiple
        multipleSize={3}
      >
        <option value="fri">Friday</option>
        <option value="sat">Saturday</option>
        <option value="sun">Sunday</option>
      </Select>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### Numbers

An option's value is a string, so the field is one too. `z.coerce.number<string>()` in the
schema hands `onSubmit` a number, and the `<string>` keeps the field a string to TypeScript, so
`name` still takes it. Coercing turns `""` into `0`, which is a number like any other, so check
the string first when the select can be left on an empty option.

```tsx live
import { z } from 'zod';

function Seats() {
  const schema = z.object({
    seats: z.string().min(1, 'Pick a size').pipe(z.coerce.number<string>()),
  });
  const form = useForm({ schema, defaultValues: { seats: '' } });
  const [cost, setCost] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Seats"
      onSubmit={values => setCost(values.seats * 15)}
    >
      <Select bind={form.field('seats')} label="Seats">
        <option value="">Pick a size</option>
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="5">5</option>
      </Select>
      <FormSubmit>Price it</FormSubmit>
      <Paragraph mt="3" role="status">
        {cost > 0 && `That's $${cost} a month.`}
      </Paragraph>
    </Form>
  );
}
```

---

## Accessibility

- Always provide a label. Select's `label` prop is automatically associated with the `<select>` (`htmlFor` plus a generated `id`, or your own `id` if you pass one).
- When composing with `Field` instead, the `Field`'s own `label` associates with the select automatically when the select sits directly in that labeled `Field` and has no `id` of its own. A nested unlabeled `Field` (as in horizontal multi-field layouts) starts its own scope. With an `id` of your own, or across a nested `Field`, the label names the select only when you pass that `id` as `labelProps={{ htmlFor }}`.
- Use the `multiple` and `multipleSize` props for multi-select dropdowns.
- In forced colors (Windows contrast themes), which drop the shadow Bulma shows focus with, a focused select draws an outline in Bulma's focus style and width, painted in a system color, since a select has no text caret to show focus. `isFocused` draws it too. A disabled select's arrow is drawn there in the system's color for a disabled control at full strength, as the select beside it is.
- **Help text:** the `message` describes the `<select>` through `aria-describedby`, after any ids you pass there, so a screen reader reads it when the select takes focus.
- **Errors:** with a `message`, `color="danger"` marks the `<select>` `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. A red `color` alone says nothing to a screen reader, so put the error in the `message`.

---

## Related Components

- [`Control`](./control.md): For icons and loading.
- [`Field`](./field.md): For field grouping and labels.

---

## Additional Resources

- [Bulma Select Documentation](https://bulma.io/documentation/form/select/)
- [Storybook: Select Stories](https://bestax.io/storybook/?path=/story/form-select--default)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`            | `React.ReactNode`                                                                                                                  | —       | Field label. Automatically associated with the select via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                                                                                                                                                                                              |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —       | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —       | Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key — even `undefined` — overrides the automatic association and no id is generated.                                                                                                                                                                                                                                                                                                   |
| `horizontal`       | `boolean`                                                                                                                          | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `iconLeft`         | `IconProps` \| `React.ReactNode`                                                                                                   | —       | Icon props for left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                  |
| `iconLeftName`     | `string`                                                                                                                           | —       | Shortcut for left icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeftSize`     | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hasIconsLeft`     | `boolean`                                                                                                                          | `false` | Force left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isLoading`        | `boolean`                                                                                                                          | `false` | Replaces the chevron with a loading spinner. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded). The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in its `message` as well, such as `message="Loading…"`, which describes the select, so a screen reader reads it when the field takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element. |
| `isExpanded`       | `boolean`                                                                                                                          | `false` | Expand the control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `controlSize`      | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Control size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `message`          | `React.ReactNode`                                                                                                                  | —       | Help or validation text under the select. It describes the `<select>` through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the `<select>` is also marked `aria-invalid`. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                               |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `controlClassName` | `string`                                                                                                                           | —       | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `bind`             | `FieldBinding<string \| string[] \| null \| undefined>`                                                                            | —       | Ties the select to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the picked option's `value`, or an array of them with `multiple`, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                     |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `isRounded`        | `boolean`                                                                                                                          | `false` | Rounded select corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isActive`         | `boolean`                                                                                                                          | `false` | Applies Bulma's is-active modifier.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isHovered`        | `boolean`                                                                                                                          | `false` | Forces hovered state on the inner select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isFocused`        | `boolean`                                                                                                                          | `false` | Forces focused state on the inner select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isFullwidth`      | `boolean`                                                                                                                          | `false` | Makes the select span the full width of parent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `isFullWidth`      | `boolean`                                                                                                                          | `false` | **Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if both are set. Makes the select span the full width of parent.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `className`        | `string`                                                                                                                           | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `disabled`         | `boolean`                                                                                                                          | `false` | Disables the select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `multiple`         | `boolean`                                                                                                                          | `false` | Allows multiple selections.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `multipleSize`     | `number`                                                                                                                           | —       | Number of visible options in multiselect.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `children`         | `React.ReactNode`                                                                                                                  | —       | `<option>` elements.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `ref`              | `React.Ref<HTMLSelectElement>`                                                                                                     | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`              | All standard `<select>` attributes and Bulma helper props                                                                          | —       | Helper props go on the `.select` wrapper `<div>`, with `className`. The other attributes go on the `<select>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                |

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

`Select` registers these variables on its own `.select` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                               | Sass Variable                       | Default                                                                                                                  |
| ------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-input-h`                          | —                                   | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s`                          | —                                   | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-border-style`               | —                                   | `solid`                                                                                                                  |
| `--bulma-input-border-width`               | —                                   | `1px`                                                                                                                    |
| `--bulma-input-border-l`                   | —                                   | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-l`                          | `$input-l`                          | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-l-delta`             | `$input-border-l-delta`             | `0%`                                                                                                                     |
| `--bulma-input-border-color`               | `$input-border-color`               | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta`       | `$input-hover-border-l-delta`       | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta`      | `$input-active-border-l-delta`      | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h`                    | `$input-focus-h`                    | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s`                    | `$input-focus-s`                    | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l`                    | `$input-focus-l`                    | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size`          | `$input-focus-shadow-size`          | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha`         | `$input-focus-shadow-alpha`         | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l`                    | `$input-color-l`                    | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l`               | `$input-background-l`               | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta`         | `$input-background-l-delta`         | `0%`                                                                                                                     |
| `--bulma-input-height`                     | `$input-height`                     | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow`                     | `$input-shadow`                     | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color`          | `$input-placeholder-color`          | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color`             | `$input-disabled-color`             | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color`  | `$input-disabled-background-color`  | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color`      | `$input-disabled-border-color`      | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color` | `$input-disabled-placeholder-color` | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow`                      | `$input-arrow`                      | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color`                 | `$input-icon-color`                 | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color`           | `$input-icon-hover-color`           | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color`           | `$input-icon-focus-color`           | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius`                     | `$input-radius`                     | `var(--bulma-radius)`                                                                                                    |

<!-- /bestax:generated cssvars -->
