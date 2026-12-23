---
title: FormNumberinput
sidebar_label: FormNumberinput
sidebar_position: 40
description: "The `FormNumberinput` component is a `Numberinput` bound to a field of a form: the form holds a number, whether typed or stepped to, and the field's error shows as its own `color` and `message`."
keywords:
  - number input
  - stepper
  - quantity
  - validation
  - React Hook Form
---

# FormNumberinput

## Overview

<!-- bestax:generated overview -->

The `FormNumberinput` component is a `Numberinput` bound to a field of a form: the form holds a number, whether typed or stepped to, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Numberinput`](../form/numberinput.md) with
the wiring done. It takes every prop `Numberinput` takes except `value` and `defaultValue`, which
the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormNumberinput } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds a number, so the schema is `z.number()` and there's nothing to coerce. Submit this
one as it is.

```tsx live
import { z } from 'zod';

function Booking() {
  const schema = z.object({
    guests: z.number().min(2, 'Tables start at two'),
  });
  const form = useForm({ schema, defaultValues: { guests: 1 } });
  const [booked, setBooked] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Book a table"
      onSubmit={values => setBooked(values.guests)}
    >
      <FormNumberinput
        name="guests"
        label="Guests"
        min={0}
        max={12}
        message="Up to twelve at one table"
      />
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {booked > 0 && `Booked for ${booked}.`}
      </Paragraph>
    </Form>
  );
}
```

`min` and `max` are `Numberinput`'s own: a number typed outside them is pulled back in when the
input is left, so it never reaches the form. A limit you'd rather explain goes in the schema.

### Starting Empty

A field the form holds as `undefined` or `null` shows as an empty input. With no default value, a
required number fails until one is typed or stepped to, and the message for that is the schema's
own.

```tsx live
import { z } from 'zod';

function Print() {
  const schema = z.object({
    copies: z.number('Say how many copies'),
  });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Print" onSubmit={() => {}}>
      <FormNumberinput name="copies" label="Copies" min={1} />
      <FormSubmit>Print</FormSubmit>
    </Form>
  );
}
```

### An Optional Number

An optional number can start empty, but the user can't empty it again: a `Numberinput` that's
cleared and left shows its last number again, and the form keeps that number
([#2926](https://github.com/allxsmith/bestax/issues/2926)). Until that changes, give people another
way back, such as a button that sets the field to `null`. While the field is empty, the minus button
is disabled if `min` is 0 or more, so the way to a 0 is to type it, or to step up and back down.

```tsx live
import { z } from 'zod';

function Budget() {
  const schema = z.object({ budget: z.number().nullable() });
  const form = useForm({ schema, defaultValues: { budget: null } });

  return (
    <Form form={form} aria-label="Budget" onSubmit={() => {}}>
      <FormNumberinput
        name="budget"
        label="Budget"
        message="Leave it empty for no limit"
        min={0}
        step={50}
      />
      <Buttons>
        <FormSubmit>Save</FormSubmit>
        <Button type="button" onClick={() => form.setValue('budget', null)}>
          No limit
        </Button>
      </Buttons>
    </Form>
  );
}
```

Use `null` for that rather than `undefined`: React Hook Form shows a field set to `undefined` as
its default value.

### Stepper

Every `Numberinput` prop passes through: `variant`, `controlsPosition`, `step`, `size` and the
rest. While the field has an error its input turns red in either variant, in place of an
`inputColor` of yours.

```tsx live
import { z } from 'zod';

function Dose() {
  const schema = z.object({
    drops: z.number().max(10, 'No more than ten drops'),
  });
  const form = useForm({ schema, defaultValues: { drops: 12 } });

  return (
    <Form form={form} aria-label="Dose" onSubmit={() => {}}>
      <FormNumberinput name="drops" label="Drops" variant="stepper" />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's number fields, an optional or nullable one
included, as [`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the input's description.** `Numberinput` ties its `message` to its `<input>` with
  `aria-describedby`, so a screen reader reads the error after the label when the input takes
  focus.
- **`aria-invalid` is set on that input while the field has an error.**
- **A failed submit moves focus to the input** when it's the first field with an error.
- **Inside a `Field` of yours, plusminus controls show no message.** They join that `Field`'s row,
  as a `Numberinput` does there, so the error marks the input but its text shows nowhere. Give
  `FormNumberinput` its own `label` instead of wrapping it, or use `variant="stepper"`, which keeps
  its message.
- Everything on the [`Numberinput` page](../form/numberinput.md#accessibility) applies.

---

## Related Components

- [`Numberinput`](../form/numberinput.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormSlider`](./formslider.md): A number picked by eye, on a track.
- [`FormInput`](./forminput.md): A text input, whose `type="number"` holds a string.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormNumberinput Stories](https://bestax.io/storybook/?path=/story/forms-formnumberinput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                     | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                                                | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                         | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                  | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and reads only `deps` from them: the names of the fields to check again when this one changes, for an error that depends on both.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                                    | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `shouldUnregister` | `boolean`                                                                                                | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `disabled`         | `boolean`                                                                                                | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `label`            | `React.ReactNode`                                                                                        | —       | Field label. Automatically associated with the number input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Not rendered either by a plusminus `bare` Numberinput outside a `Field`. A development build warns about a Numberinput nothing names.                                                                                                                                                                                                                                                                                                               |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                              | —       | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `allowEmpty`       | `false`                                                                                                  | `false` | Lets the field be emptied. With `true`, a cleared field stays empty, `onChange` is called with `null` for it, and `value` and `defaultValue` take `null` for an empty field too. Hold the `null` it reports in a `value` you control, and not the old number, which goes straight back in the field. A `value` that goes back to `undefined` after you gave one is an empty field as well, where an `undefined` from the start leaves the value to the Numberinput. Without it, Enter or leaving a cleared field puts the last value back and `onChange` only ever gets a number. An empty field has no number to hold to `min` and `max`, and a step from it starts at 0.                                                                                                                   |
| `min`              | `number`                                                                                                 | —       | Minimum allowed value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `max`              | `number`                                                                                                 | —       | Maximum allowed value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `step`             | `number`                                                                                                 | —       | Step increment (default: 1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                     | —       | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'light'` \| `'dark'` | —       | Color variant for buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `inputColor`       | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                          | —       | Color of the input field itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `controlsPosition` | `'left'` \| `'right'` \| `'both'`                                                                        | —       | Position of +/- buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `controlsRounded`  | `boolean`                                                                                                | `false` | Use rounded buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `compact`          | `boolean`                                                                                                | `false` | Uses compact button spacing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `bare`             | `boolean`                                                                                                | `auto`  | Renders the plusminus controls without a `.field` row of their own, so they join the row of a `Field` with `hasAddons` or `grouped` they sit in. On by default inside a `Field`, unless a `Control` is anywhere above it: a `Control` stacks its children, so there the controls keep their own row. Bare plusminus controls render no `message`, so put help text after that row yourself.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `variant`          | `'plusminus'` \| `'stepper'`                                                                             | —       | Style variant for the control buttons. A `"stepper"` stacks them, each half the input's height. At the default and small sizes each takes the rest of its 24px target from a transparent band out past the stepper, up from the increase button and down from the decrease one: 5px past a default stepper and 10px past a small one. So leave that room above and below it, and between two stacked steppers. A band takes presses from text or a plain link that close, while a Bulma control or button right below paints over the decrease band and keeps its own.                                                                                                                                                                                                                       |
| `labels`           | `{ increase?: string; decrease?: string }`                                                               | —       | The buttons' names, in your app's language, in both variants.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `readOnly`         | `boolean`                                                                                                | `false` | Shows the value and lets nothing change it: no typing, and the buttons are disabled and the arrow keys do nothing. The field still takes focus and its value still posts with a form. To stop only typing and keep the buttons, use `editable={false}`. Beside `editable={false}`, `readOnly` stops the buttons too, and an explicit `readOnly={false}` lets the input be typed in.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `editable`         | `boolean`                                                                                                | `false` | Whether the input can be typed in. With `false` the input is `readOnly`, so nothing can be typed or pasted, but the arrow keys and the buttons still change the value, and a screen reader announces the field as read-only all the same. Say that the buttons set it in its label, or in its `message` where it renders one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isLoading`        | `boolean`                                                                                                | `false` | Shows a loading spinner on the input's control. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded). Use this rather than `isLoading` on a `Control` around the Numberinput: that spinner sits at the `Control`'s right edge, on top of whichever button is there, while this one stays inside the input. The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in its `message` as well, where it renders one, or in text you tie to the input with `aria-describedby`, which a screen reader reads when the input takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element. |
| `exponential`      | `boolean`                                                                                                | `false` | Enables exponential step increments when holding buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onChange`         | `(value: number) => void`                                                                                | —       | Called with the new value, within `min` and `max`. While the field is edited it isn't called for a number typed outside them, such as the `2` of `25` when `min` is 10: Enter or leaving the field clamps that number and calls it, and a step toward `min` and `max` calls it with the nearer one, while a step away from them does nothing. It isn't called either while the field is empty or holds text that isn't a number yet, such as a lone `-`: Enter or leaving the field puts the last value back, and a step starts from the last value. With `allowEmpty` that changes for an empty field: it stays empty, and this is called with `null`.                                                                                                                                      |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                       | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `horizontal`       | `boolean`                                                                                                | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `message`          | `React.ReactNode`                                                                                        | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                          | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fieldClassName`   | `string`                                                                                                 | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `className`        | `string`                                                                                                 | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `ref`              | `React.Ref<HTMLElement>`                                                                                 | —       | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                 | —       | Helper props go on the outer `.numberinput` `<div>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

<!-- /bestax:generated props -->
