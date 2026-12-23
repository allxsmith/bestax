---
title: FormRate
sidebar_label: FormRate
sidebar_position: 42
description: "The `FormRate` component is a `Rate` bound to a field of a form: the form holds the rating as a number, and the field's error shows as its own `color` and `message`."
keywords:
  - rating
  - stars
  - review
  - validation
  - React Hook Form
---

# FormRate

## Overview

<!-- bestax:generated overview -->

The `FormRate` component is a `Rate` bound to a field of a form: the form holds the rating as a number, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Rate`](../form/rate.md) with the wiring
done. It takes every prop `Rate` takes except `value` and `defaultValue`, which the form holds now,
and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormRate } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the rating as a number, and no stars is `0`. Submit this one without picking a star.

```tsx live
import { z } from 'zod';

function Review() {
  const schema = z.object({
    stars: z.number().min(1, 'Pick a rating'),
  });
  const form = useForm({ schema, defaultValues: { stars: 0 } });
  const [sent, setSent] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Review"
      onSubmit={values => setSent(values.stars)}
    >
      <FormRate name="stars" label="Rating" />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent > 0 && `Rated ${sent} out of 5.`}
      </Paragraph>
    </Form>
  );
}
```

### A Rating That Has to Be Given

`0` is a number like any other to a validator, so "required" is a minimum of 1, as above. In a form
with no schema that's `rules={{ min: { value: 1, message: 'Pick a rating' } }}` along with a default value of `0`.
Pass the message, since with no stars picked nothing else shows the error. `required` lets `0`
through, and `min` lets a field with no value through.

```tsx live
function Quick() {
  const form = useForm({ defaultValues: { stars: 0 } });

  return (
    <Form form={form} aria-label="Quick review" onSubmit={() => {}}>
      <FormRate
        name="stars"
        label="Rating"
        rules={{ min: { value: 1, message: 'Pick a rating' } }}
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

### An Optional Rating

Picking the current star again takes the rating back to `0`, and a field with no value shows no
stars too. If `0` isn't something your server should see, turn it into "no rating" in the schema.

```tsx live
import { z } from 'zod';

function Feedback() {
  const schema = z.object({
    stars: z.number().transform(stars => stars || null),
  });
  const form = useForm({ schema, defaultValues: { stars: 3 } });
  const [sent, setSent] = useState('');

  return (
    <Form
      form={form}
      aria-label="Feedback"
      onSubmit={values => setSent(JSON.stringify(values))}
    >
      <FormRate
        name="stars"
        label="Rating"
        message="Pick the same star again to take it back"
      />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && `Sent ${sent}`}
      </Paragraph>
    </Form>
  );
}
```

### Half Stars

Every `Rate` prop passes through: `precision`, `max`, `iconName`, `texts` and the rest.

```tsx live
function Service() {
  const form = useForm({ defaultValues: { service: 3.5 } });

  return (
    <Form form={form} aria-label="Service" onSubmit={() => {}}>
      <FormRate name="service" label="Service" precision={0.5} showScore />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's number fields, an optional or nullable one
included, as [`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the group's description.** `Rate` ties its `message` to its `radiogroup` with
  `aria-describedby`, so a screen reader reads the error after the label when the stars take
  focus.
- **`aria-invalid` is set on that group while the field has an error.** With no stars picked, the
  message is all that turns red, since `color` paints the filled ones.
- **A failed submit moves focus to the group** when it's the first field with an error, and the
  arrow keys set the rating from there.
- **Moving from the group to a star, or from one star to another, counts as a blur**
  ([#2918](https://github.com/allxsmith/bestax/issues/2918)), so a form with `mode: 'onBlur'` can
  check the old rating as a new one is clicked, and show its error until focus leaves the stars.
  `mode: 'onTouched'`, which checks each change after the first blur, doesn't leave it there.
- Everything on the [`Rate` page](../form/rate.md#accessibility) applies.

---

## Related Components

- [`Rate`](../form/rate.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormSlider`](./formslider.md): A number on a track.
- [`FormNumberinput`](./formnumberinput.md): A number to type or step.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormRate Stories](https://bestax.io/storybook/?path=/story/forms-formrate--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                                                                                                                               |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `label`            | `React.ReactNode`                                                               | —       | Field label naming the rating group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` container — uses your `labelProps.id` when provided, otherwise a generated one; it also replaces the fallback `aria-label` (`labels.group`, "Rating" by default). Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`), and replaces that fallback too. An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own, and leaves the fallback. |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `form`             | `string`                                                                        | —       | Optional id of the form this hidden input belongs to (use when the input lives outside the form element).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `max`              | `number`                                                                        | `5`     | Maximum rating value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                            | —       | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `showScore`        | `boolean`                                                                       | `false` | Show the numeric score next to stars, written the way the `locale` of a `LocaleProvider` around it writes numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `showText`         | `boolean`                                                                       | `false` | Show custom text based on value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `texts`            | `string[]`                                                                      | —       | Array of text labels for each rating value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onChange`         | `(value: number) => void`                                                       | —       | Callback when rating changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `customIcon`       | `(props: RateIconProps) => React.ReactNode`                                     | —       | Custom icon renderer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `spaced`           | `boolean`                                                                       | `false` | Add spacing between icons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `rtl`              | `boolean`                                                                       | `false` | Renders the stars in reverse order and adds `is-rtl`, whose style reverses them back. So on its own it changes nothing you see, only the order a screen reader meets the stars in, which it reverses. The stars follow the direction of the page, or of a wrapper's `dir`, with this prop or without: in a right-to-left one they run right to left, the built-in star or an `iconName` icon fills a half star from its right, and the pointer reads a star's fraction from its right edge. Set `dir="rtl"` on the page or a wrapper for that, and leave this prop off.                                                                                                                                                                                                         |
| `iconName`         | `string`                                                                        | —       | Custom icon name for the rating stars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `iconLibrary`      | `'fa'` \| `'mdi'` \| `'ion'` \| `'material-icons'` \| `'material-symbols'`      | —       | Icon library to use (defaults to ConfigProvider value or 'fa').                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `iconVariant`      | `string`                                                                        | —       | Icon style variant (e.g., 'solid', 'outlined').                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `iconFeatures`     | `string` \| `string[]`                                                          | —       | Additional icon modifiers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color of the active rating icons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `precision`        | `number`                                                                        | `1`     | Rating precision (e.g., `0.5` for half stars).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `customText`       | `string`                                                                        | —       | Custom text displayed next to the rating.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `labels`           | `{ group?: string; star?: (value: number) => string }`                          | —       | The names a screen reader hears, for another language: the group's fallback name and each star's. Unset, they're English, "Rating" and "3 stars". A `LocaleProvider` doesn't change them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `horizontal`       | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`          | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName`   | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `className`        | `string`                                                                        | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ref`              | `React.Ref<HTMLElement>`                                                        | —       | Ref forwarded to the container element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onFocus`          | `React.FocusEventHandler<HTMLElement>`                                          | —       | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the group and its stars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onBlur`           | `React.FocusEventHandler<HTMLElement>`                                          | —       | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the group and its stars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`              | All standard `<div>` attributes and Bulma helper props                          | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

- `RateIconProps`: Props for individual rate icons. Its fields:
  - `index`: `number` — **Required.** The index of this icon (0-based)
  - `isActive`: `boolean` — **Required.** Whether this icon is currently active (filled)
  - `isHovered`: `boolean` — **Required.** Whether this icon is currently hovered
  - `value`: `number` — **Required.** The current value
  - `fillPercent`: `number` — **Required.** Fill percentage for partial icons (0-100). Used with precision < 1. On a right-to-left page the pointer reads a star's fraction from its right edge, so fill from the icon's inline start, for example with `inset-inline-start`, to fill the side the pointer is over.

<!-- /bestax:generated props -->
