---
title: FormCheckboxCard
sidebar_label: FormCheckboxCard
sidebar_position: 22
description: "The `FormCheckboxCard` component is a `CheckboxCard` bound to a field of a form: the form holds `true` while the card is checked and `false` while it isn't, and the field's error shows under the card and is announced with it."
keywords:
  - checkbox card
  - selectable card
  - boolean
  - validation
  - React Hook Form
  - zod
---

# FormCheckboxCard

## Overview

<!-- bestax:generated overview -->

The `FormCheckboxCard` component is a `CheckboxCard` bound to a field of a form: the form holds `true` while the card is checked and `false` while it isn't, and the field's error shows under the card and is announced with it.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`CheckboxCard`](../form/checkboxcard.md) with
the wiring done. It takes every prop `CheckboxCard` takes except `checked` and `defaultChecked`,
which the form holds now, plus a `message`, and `name` says which field of the form it is.

Reset it with the form's `reset()`. A `<button type="reset">` changes what the browser shows and not
what the form holds, so the two can differ.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormCheckboxCard } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds `true` while the card is checked.

It has no `label` or `Field` of its own, as `CheckboxCard` doesn't, so put it in a `Field` for the
spacing a form's fields have.

```tsx live
import { z } from 'zod';

function Plan() {
  const schema = z.object({
    backups: z.boolean().refine(on => on, 'This plan needs backups'),
  });
  const form = useForm({ schema, defaultValues: { backups: false } });
  const [done, setDone] = useState(false);

  return (
    <Form form={form} aria-label="Plan" onSubmit={() => setDone(true)}>
      <Field>
        <FormCheckboxCard
          name="backups"
          title="Daily backups"
          description="Kept for 30 days."
        />
      </Field>
      <FormSubmit>Order</FormSubmit>
      <Paragraph mt="3" role="status">
        {done && 'Ordered.'}
      </Paragraph>
    </Form>
  );
}
```

### Several Cards

Cards that fill one array go in [`FormCheckboxes`](./formcheckboxes.md) as plain
[`CheckboxCard`](../form/checkboxcard.md)s: the group is what's bound.

### Typing the Name

With `control={form.control}`, `name` is held to the form's boolean fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is. `value` is `CheckboxCard`'s own,
what a native post sends for a checked card, and the form never reads it.

---

## Accessibility

- **The error is read after the card's own description,** not in place of it. Both are tied to the
  `<input>` with `aria-describedby`. An `aria-describedby` of yours takes the description's place,
  as it does on `CheckboxCard`, and the error still comes after it.
- **`aria-invalid` is set on the `<input>` while the field has an error.** The danger color shows on
  a checked card, so on an unchecked one the message is what shows the error.
- **A failed submit moves focus to the card** when it's the first field with an error.
- Everything on the [`CheckboxCard` page](../form/checkboxcard.md#accessibility) applies.

---

## Related Components

- [`CheckboxCard`](../form/checkboxcard.md): The control it binds, with every prop it takes.
- [`FormCheckboxes`](./formcheckboxes.md): Several cards that fill one array.
- [`FormCheckbox`](./formcheckbox.md): The same field, drawn as a checkbox.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCheckboxCard Stories](https://bestax.io/storybook/?path=/story/forms-formcheckboxcard--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                            |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and doesn't read them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, unless this is `false`.                                                                                                                                                                                                                                                                                                                                                                   |
| `message`          | `React.ReactNode`                                                               | —       | Help text under the control, which describes its `<input>` through `aria-describedby`. The field's error takes its place while there is one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message. An error's is `danger`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `title`            | `React.ReactNode`                                                               | —       | What the option is, such as "Daily backups". It names the checkbox, so a screen reader says it with the state. Without it, the card's whole text names the checkbox, as a label's text does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `description`      | `React.ReactNode`                                                               | —       | A line or two about the option, read after the name and the state. It's the checkbox's description when `title`, `aria-label` or `aria-labelledby` names it. Without one of those it's part of the name already, so it isn't read twice.                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `children`         | `React.ReactNode`                                                               | —       | Anything else in the card, after the description, such as a price. A label holds phrasing content only, so spans, images and links: a link works and doesn't toggle the card, but a button or another input can't go inside a label at all. It isn't read when the checkbox takes focus, so put what a screen reader should hear in `title` and `description`.                                                                                                                                                                                                                                                                                                                 |
| `hasIndicator`     | `boolean`                                                                       | `true`  | Shows the checkbox at the start of the card. Without it, the card's edge alone shows the selection, and it's thicker when checked, so the selection never rests on color.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | The color of the checkbox and of a checked card's edge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `textColor`        | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`         | —       | Text color helper, on the card. The title and the children take it, and the description keeps its own color.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `indeterminate`    | `boolean`                                                                       | —       | Shows the mixed state, as in a "Select all" card when some of what it covers is checked. It's a look and an announcement only: `checked` is still the value, and a click still toggles `checked`. Set to `true` or `false`, it's controlled: a browser clears the mixed state on a click, so the component sets it again from this prop after every click and every render. Unset isn't `false`. The component leaves the input's own `indeterminate` property alone, so a ref can set it, and going from set to unset clears it once and hands it back. It has no HTML attribute, so server-rendered markup can't carry it, and a mixed card renders unmixed until hydration. |
| `className`        | `string`                                                                        | —       | Additional CSS classes, on the outer `<label>`, the card. That's the element that declares the `--bulma-checkbox-card-*` variables, and Bulma's `--bulma-card-*` ones, so a class is how to set one: `style` and the other input attributes go to the `<input>`. Name `.checkbox-card` beside your class in the selector, so it beats the card's own declaration whatever order the stylesheets load in. A `color` prop declares the active color again on `.checkbox-card.is-<color>`, which ties that selector, so leave `color` unset when a class sets it.                                                                                                                 |
| `ref`              | `React.Ref`                                                                     | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `value`            | `string`                                                                        | —       | What a form sends for the card when it's checked. Inside a `Checkboxes` group that takes `value`, `defaultValue` or `onChange`, the card is checked while the group's value holds it. A group given only `onChange` starts from the cards' own `defaultChecked`.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `...`              | All standard `<input>` attributes and Bulma helper props                        | —       | Helper props go on the outer `<label>`, the `.card`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

<!-- /bestax:generated props -->
