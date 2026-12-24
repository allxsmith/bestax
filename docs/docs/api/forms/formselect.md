---
title: FormSelect
sidebar_label: FormSelect
sidebar_position: 25
description: "The `FormSelect` component is a `Select` bound to a field of a form: the form holds the picked option's value, or an array of them with `multiple`, and the field's error shows as the select's own `color` and `message`."
keywords:
  - select
  - dropdown
  - multiple select
  - validation
  - React Hook Form
  - zod
---

# FormSelect

## Overview

<!-- bestax:generated overview -->

The `FormSelect` component is a `Select` bound to a field of a form: the form holds the picked option's value, or an array of them with `multiple`, and the field's error shows as the select's own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Select`](../form/select.md) with the
wiring done. It takes every prop `Select` takes except `value` and `defaultValue`, which the form
holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormSelect } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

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
      <FormSelect name="plan" label="Plan" message="You can change it later">
        <option value="">Pick a plan</option>
        <option value="free">Free</option>
        <option value="team">Team</option>
        <option value="studio">Studio</option>
      </FormSelect>
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {picked && `You picked ${picked}.`}
      </Paragraph>
    </Form>
  );
}
```

### Several Values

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
      <FormSelect name="days" label="Open on" multiple multipleSize={3}>
        <option value="fri">Friday</option>
        <option value="sat">Saturday</option>
        <option value="sun">Sunday</option>
      </FormSelect>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Numbers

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
      <FormSelect name="seats" label="Seats">
        <option value="">Pick a size</option>
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="5">5</option>
      </FormSelect>
      <FormSubmit>Price it</FormSubmit>
      <Paragraph mt="3" role="status">
        {cost > 0 && `That's $${cost} a month.`}
      </Paragraph>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, and with `multiple` to its
string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the select's description.** `Select` ties its `message` to the `<select>` with
  `aria-describedby`, so a screen reader reads the error after the label.
- **`aria-invalid` is set on the `<select>` while the field has an error,** and its border turns red.
- **A failed submit moves focus to the select** when it's the first field with an error.
- Everything on the [`Select` page](../form/select.md#accessibility) applies.

---

## Related Components

- [`Select`](../form/select.md): The control it binds, with every prop it takes.
- [`FormCombobox`](./formcombobox.md): A list you can type in to narrow.
- [`FormRadios`](./formradios.md): One value from a few, all on screen.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormSelect Stories](https://bestax.io/storybook/?path=/story/forms-formselect--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `multiple`         | `boolean`                                                                                                                          | —       | Allows multiple selections. The field then holds an array of the selected options' values, so `name` is held to the array fields. Write it as a literal, since it decides the field's type.                                                                                                                                                                                                                                                                                                                                                                     |
| `name`             | `FieldPath<TFieldValues>`                                                                                                          | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                             |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                                                   | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                                            | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                               |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                                                              | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                          |
| `shouldUnregister` | `boolean`                                                                                                                          | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `disabled`         | `boolean`                                                                                                                          | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                             |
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
| `message`          | `React.ReactNode`                                                                                                                  | —       | Help or validation text under the select. It describes the `<select>` through `aria-describedby`, after any ids you pass there.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `controlClassName` | `string`                                                                                                                           | —       | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `isRounded`        | `boolean`                                                                                                                          | `false` | Rounded select corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isActive`         | `boolean`                                                                                                                          | `false` | Applies Bulma's is-active modifier.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isHovered`        | `boolean`                                                                                                                          | `false` | Forces hovered state on the inner select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isFocused`        | `boolean`                                                                                                                          | `false` | Forces focused state on the inner select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isFullwidth`      | `boolean`                                                                                                                          | `false` | Makes the select span the full width of parent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `isFullWidth`      | `boolean`                                                                                                                          | `false` | **Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if both are set. Makes the select span the full width of parent.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `className`        | `string`                                                                                                                           | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `multipleSize`     | `number`                                                                                                                           | —       | Number of visible options in multiselect.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `children`         | `React.ReactNode`                                                                                                                  | —       | `<option>` elements.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `ref`              | `React.Ref`                                                                                                                        | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`              | All standard `<select>` attributes and Bulma helper props                                                                          | —       | Helper props go on the `.select` wrapper `<div>`, with `className`. The other attributes go on the `<select>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                |

<!-- /bestax:generated props -->
