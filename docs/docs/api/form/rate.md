---
title: Rate
sidebar_label: Rate
description: The `Rate` component provides a star/icon-based rating system.
---

# Rate

## Overview

<!-- bestax:generated overview -->

The `Rate` component provides a star/icon-based rating system.

<!-- /bestax:generated overview -->

It supports custom icons, sizes, and display options for building rating interfaces.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Rate } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Rating

A simple 5-star rating.

```tsx live
function example() {
  const [rating, setRating] = useState(3);
  return (
    <Block>
      <Rate value={rating} onChange={setRating} />
      <Paragraph mt="2">Rating: {rating} stars</Paragraph>
    </Block>
  );
}
```

---

### With Score Display

Rating showing the numeric score.

```tsx live
function example() {
  const [rating, setRating] = useState(4);
  return <Rate value={rating} onChange={setRating} showScore />;
}
```

---

### With Text Labels

Rating with descriptive text for each level.

```tsx live
function example() {
  const [rating, setRating] = useState(3);
  return (
    <Rate
      value={rating}
      onChange={setRating}
      showText
      texts={['Poor', 'Fair', 'Average', 'Good', 'Excellent']}
    />
  );
}
```

---

### With Score and Text

Both score and text displayed together.

```tsx live
function example() {
  const [rating, setRating] = useState(4);
  return (
    <Rate
      value={rating}
      onChange={setRating}
      showScore
      showText
      texts={['Terrible', 'Bad', 'OK', 'Good', 'Great']}
    />
  );
}
```

---

### Size Variants

Ratings in different sizes.

```tsx live
<Block display="flex" flexDirection="column">
  <Rate defaultValue={3} size="small" />
  <Rate defaultValue={3} />
  <Rate defaultValue={3} size="medium" />
  <Rate defaultValue={3} size="large" />
</Block>
```

---

### Custom Max Value

Rating with more than 5 stars.

```tsx live
function example() {
  const [rating, setRating] = useState(7);
  return (
    <Block>
      <Rate value={rating} onChange={setRating} max={10} showScore />
      <Paragraph mt="2">Rating: {rating} out of 10</Paragraph>
    </Block>
  );
}
```

---

### Spaced Icons

Rating with spacing between stars.

```tsx live
<Rate defaultValue={3} spaced />
```

---

### Disabled Rating

A read-only rating display.

```tsx live
<Rate value={4} disabled showScore />
```

---

### Custom Icons

Rating with custom heart icons.

```tsx live
function example() {
  const [rating, setRating] = useState(3);

  const HeartIcon = ({ isActive }: { isActive: boolean }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill={isActive ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={isActive ? 0 : 2}
      style={{ color: '#f14668' }}
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );

  return (
    <Rate
      value={rating}
      onChange={setRating}
      customIcon={({ isActive }) => <HeartIcon isActive={isActive} />}
      showScore
    />
  );
}
```

---

### Translated Names

A Rate names itself and its stars in English: "Rating" when nothing else names the group, and "1
star", "2 stars" and so on, or "3.5 stars" on the star a fractional value checks. `labels` gives
them in your language. `group` is the fallback name, and `star` turns the value a star stands for
into its name, so the plural and the way the number is written are yours. A `LocaleProvider`
doesn't change these names, so write the number with
[`useNumberFormat`](../elements/numberformatter.md#the-usenumberformat-hook), which follows the
provider's locale when you give it none.

```tsx live
function example() {
  const number = useNumberFormat('fr');

  return (
    <Rate
      defaultValue={3.5}
      precision={0.5}
      labels={{
        group: 'Note',
        star: value => `${number(value)} étoile${value >= 2 ? 's' : ''}`,
      }}
    />
  );
}
```

---

### Context-Aware Rendering

The `Rate` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in a Field), or inside a `Field` (it skips rendering its own).

#### Default (with label)

The simplest usage — the component automatically renders its own Field wrapper.

```tsx live
<Rate label="Rating" defaultValue={3} />
```

---

#### With Field Wrapper

When you need manual control over the Field layout (e.g., horizontal forms), wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own.

A labeled `Field` that holds the Rate directly names the group through `aria-labelledby`, with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Rate in an inner one, which starts its own scope, so these examples point the group at the label by hand: `labelProps={{ id, htmlFor: undefined }}` on that `Field` and a matching `aria-labelledby` on the Rate. Nothing in the inner `Field` takes the label's `for`, so the label drops it once the page mounts and `labelProps={{ id }}` works too. The `htmlFor: undefined` keeps the `for` out of server-rendered HTML as well.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Rating"
      labelProps={{ id: 'rating-label', htmlFor: undefined }}
    >
      <Field.Body>
        <Field>
          <Rate aria-labelledby="rating-label" defaultValue={3} />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition, wrap in both Field and Control. The component detects the Field context and renders only the rating element.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Rating"
      labelProps={{ id: 'rating-label-control', htmlFor: undefined }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Rate aria-labelledby="rating-label-control" defaultValue={3} />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control` with no `Field` around it, `Rate` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the rating, validates it with a schema, and shows the field's error as the rating's `color` and `message`.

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
      <Rate bind={form.field('stars')} label="Rating" />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent > 0 && `Rated ${sent} out of 5.`}
      </Paragraph>
    </Form>
  );
}
```

#### A Rating That Has to Be Given

`0` is a number like any other to a validator, so "required" is a minimum of 1, as above. In a form
with no schema that's `rules={{ min: { value: 1, message: 'Pick a rating' } }}` along with a default value of `0`.
Pass the message, since with no stars picked nothing else shows the error. `required` lets `0`
through, and `min` lets a field with no value through.

```tsx live
function Quick() {
  const form = useForm({ defaultValues: { stars: 0 } });

  return (
    <Form form={form} aria-label="Quick review" onSubmit={() => {}}>
      <Rate
        bind={form.field('stars', {
          rules: { min: { value: 1, message: 'Pick a rating' } },
        })}
        label="Rating"
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

#### An Optional Rating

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
      <Rate
        bind={form.field('stars')}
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

#### Half Stars

Every `Rate` prop passes through: `precision`, `max`, `iconName`, `texts` and the rest.

```tsx live
function Service() {
  const form = useForm({ defaultValues: { service: 3.5 } });

  return (
    <Form form={form} aria-label="Service" onSubmit={() => {}}>
      <Rate
        bind={form.field('service')}
        label="Service"
        precision={0.5}
        showScore
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

---

## Controlled vs Uncontrolled

### Controlled Mode

Use `value` and `onChange` to manage state externally:

```tsx
const [rating, setRating] = useState(3);
<Rate value={rating} onChange={setRating} />;
```

### Uncontrolled Mode

Use `defaultValue` for internal state management:

```tsx
<Rate defaultValue={3} />
```

---

## Click Behavior

Clicking the same star twice will deselect it (set value to 0). This allows users to clear their rating if needed.

---

## Form Submission

`Rate` is an HTML form element. Pass a `name` prop and the current rating value is rendered as a hidden `<input type="hidden">` inside the component, so it's included in `FormData` on submit and posts to the server like any native input. A `disabled` Rate, or one inside a disabled [`Fieldset`](./fieldset.md), posts nothing, as a disabled native input doesn't.

| Prop   | Description                                                                                               |
| ------ | --------------------------------------------------------------------------------------------------------- |
| `name` | Form field name. When set, a hidden input is rendered.                                                    |
| `form` | Optional id of the form this hidden input belongs to (use when the input lives outside the form element). |

Submit the form below and inspect the resulting `FormData` entries:

```tsx live
function RateFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Rate name="rating" defaultValue={3} showScore />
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

- Uses `role="radiogroup"` for the container
- The `label` prop names the group via `aria-labelledby` (the rendered `<label>` gets an id — yours via `labelProps.id`, or a generated one); without a label the container falls back to an `aria-label` of `labels.group`, "Rating" by default. Inside a labeled `Field`, that `Field`'s label names the group the same way and replaces the fallback. An `aria-label` or `aria-labelledby` you set on the Rate yourself wins over either label
- Each star has `role="radio"` with `aria-checked`, and the star the value falls in is the checked one, so the value travels with it. A fractional value names that star by the value itself ("3.5 stars")
- The names are English unless you set `labels`: `labels.star` names each star from the value it stands for, in your language, and a `LocaleProvider` doesn't change them
- Focus stays on the group, which points `aria-activedescendant` at the checked star, so a screen reader announces it as the arrow keys change the value
- Full keyboard navigation with arrow keys
- Home/End keys jump to 0/max values
- `disabled` sets `aria-disabled` on the group and on every star, so a screen reader announces them as unavailable, and takes the group out of the tab order
- In forced colors (Windows' contrast themes) a disabled Rate draws at full strength rather than dimmed: its empty stars, the empty part of a partly filled one, and its score and text in the system's color for disabled text, and its filled parts in the text color rather than the highlight, so an icon's filled and empty stars, which differ only by color, still show the value
- In forced colors (Windows' contrast themes) the built-in star or an `iconName` icon a value only partly fills draws its filled part as a filled star is drawn: in the system's highlight color, or its text color while the Rate is disabled. A `customIcon` draws its own partial fill, so its forced colors are its own
- On a right-to-left page, or inside a wrapper with `dir="rtl"`, the stars run right to left, the built-in star or an `iconName` icon fills a half star from its right, and the pointer reads a star's fraction from its right edge. The `rtl` prop doesn't change any of that. It only reverses the order a screen reader meets the stars in, so set `dir` instead
- The `message` describes the group through `aria-describedby`, after any ids you pass there, so a screen reader reads it when the group takes focus
- **Errors:** with a `message`, `messageColor="danger"` marks the group `aria-invalid`, so a screen reader hears that it's invalid as well as why. `color` is the icons' look, so red hearts with a help message aren't marked. Pass `aria-invalid={false}` when a red message doesn't mean an error. An `aria-invalid` you pass always wins.

---

## Related Components

- [Slider](./slider.md) - For selecting numeric values with a range
- [Input](./input.md) - For text input

---

## Additional Resources

- [Storybook: Rate Stories](https://bestax.io/storybook/?path=/story/form-rate)

:::tip Pro Tip
Use the `texts` prop to provide context for each rating level, helping users understand what each star value means.
:::

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`          | `React.ReactNode`                                                               | —       | Field label naming the rating group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` container — uses your `labelProps.id` when provided, otherwise a generated one; it also replaces the fallback `aria-label` (`labels.group`, "Rating" by default). Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`), and replaces that fallback too. An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own, and leaves the fallback. |
| `labelProps`     | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`        | `React.ReactNode`                                                               | —       | Help or validation text under the rating. It describes the rating group through `aria-describedby`, after any ids you pass there. With `messageColor="danger"` it's an error, so the group is also marked `aria-invalid`, whatever the icons' `color`. Pass `aria-invalid={false}` for a red message that isn't an error.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `name`           | `string`                                                                        | —       | Form field name. When set, a hidden input is rendered. It's disabled with the Rate, so a disabled Rate posts nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `form`           | `string`                                                                        | —       | Optional id of the form this hidden input belongs to (use when the input lives outside the form element).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `value`          | `number`                                                                        | —       | Controlled value (0 to max).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `defaultValue`   | `number`                                                                        | `0`     | Default value for uncontrolled usage. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `max`            | `number`                                                                        | `5`     | Maximum rating value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `size`           | `'small'` \| `'medium'` \| `'large'`                                            | —       | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `disabled`       | `boolean`                                                                       | `false` | Whether the rating is disabled. A disabled Rate ignores clicks and keys, leaves the tab order, and sets `aria-disabled` on the group and on every star, so a screen reader announces them as unavailable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `showScore`      | `boolean`                                                                       | `false` | Show the numeric score next to stars, written the way the `locale` of a `LocaleProvider` around it writes numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `showText`       | `boolean`                                                                       | `false` | Show custom text based on value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `texts`          | `string[]`                                                                      | —       | Array of text labels for each rating value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onChange`       | `(value: number) => void`                                                       | —       | Callback when rating changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `customIcon`     | `(props: RateIconProps) => React.ReactNode`                                     | —       | Custom icon renderer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `spaced`         | `boolean`                                                                       | `false` | Add spacing between icons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `rtl`            | `boolean`                                                                       | `false` | Renders the stars in reverse order and adds `is-rtl`, whose style reverses them back. So on its own it changes nothing you see, only the order a screen reader meets the stars in, which it reverses. The stars follow the direction of the page, or of a wrapper's `dir`, with this prop or without: in a right-to-left one they run right to left, the built-in star or an `iconName` icon fills a half star from its right, and the pointer reads a star's fraction from its right edge. Set `dir="rtl"` on the page or a wrapper for that, and leave this prop off.                                                                                                                                                                                                         |
| `iconName`       | `string`                                                                        | —       | Custom icon name for the rating stars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `iconLibrary`    | `'fa'` \| `'mdi'` \| `'ion'` \| `'material-icons'` \| `'material-symbols'`      | —       | Icon library to use (defaults to ConfigProvider value or 'fa').                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `iconVariant`    | `string`                                                                        | —       | Icon style variant (e.g., 'solid', 'outlined').                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `iconFeatures`   | `string` \| `string[]`                                                          | —       | Additional icon modifiers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `color`          | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color of the active rating icons. It's their look and never an error, so `danger` with a `message` doesn't mark the rating `aria-invalid`. A danger `messageColor` does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `precision`      | `number`                                                                        | `1`     | Rating precision (e.g., `0.5` for half stars).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `customText`     | `string`                                                                        | —       | Custom text displayed next to the rating.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `labels`         | `{ group?: string; star?: (value: number) => string }`                          | —       | The names a screen reader hears, for another language: the group's fallback name and each star's. Unset, they're English, "Rating" and "3 stars". A `LocaleProvider` doesn't change them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `bind`           | `FieldBinding<number \| null \| undefined>`                                     | —       | Ties the rating to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the rating, and `0` for none, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `labelSize`      | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `horizontal`     | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `messageColor`   | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName` | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `className`      | `string`                                                                        | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ref`            | `React.Ref<HTMLElement>`                                                        | —       | Ref forwarded to the container element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onFocus`        | `React.FocusEventHandler<HTMLElement>`                                          | —       | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the group and its stars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onBlur`         | `React.FocusEventHandler<HTMLElement>`                                          | —       | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the group and its stars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`            | All standard `<div>` attributes and Bulma helper props                          | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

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
- `RateIconProps`: Props for individual rate icons. Its fields:
  - `index`: `number` — **Required.** The index of this icon (0-based)
  - `isActive`: `boolean` — **Required.** Whether this icon is currently active (filled)
  - `isHovered`: `boolean` — **Required.** Whether this icon is currently hovered
  - `value`: `number` — **Required.** The current value
  - `fillPercent`: `number` — **Required.** Fill percentage for partial icons (0-100). Used with precision < 1. On a right-to-left page the pointer reads a star's fraction from its right edge, so fill from the icon's inline start, for example with `inset-inline-start`, to fill the side the pointer is over.

<!-- /bestax:generated props -->

### RateIconProps

| Prop        | Type      | Description                                     |
| ----------- | --------- | ----------------------------------------------- |
| `index`     | `number`  | The index of this icon (0-based).               |
| `isActive`  | `boolean` | Whether this icon is currently active (filled). |
| `isHovered` | `boolean` | Whether this icon is currently hovered.         |
| `value`     | `number`  | The current value.                              |

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Rate` registers these variables on its own `.rate` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                         | Sass Variable                 | Default                    |
| ------------------------------------ | ----------------------------- | -------------------------- |
| `--bulma-rate-color-inactive`        | `$rate-color-inactive`        | `var(--bulma-grey-light)`  |
| `--bulma-rate-color-active`          | `$rate-color-active`          | `hsl(48, 100%, 50%)`       |
| `--bulma-rate-color-hover`           | `$rate-color-hover`           | `hsl(48, 100%, 67%)`       |
| `--bulma-rate-icon-size`             | `$rate-icon-size`             | `1.5em`                    |
| `--bulma-rate-icon-size-small`       | `$rate-icon-size-small`       | `1em`                      |
| `--bulma-rate-icon-size-medium`      | `$rate-icon-size-medium`      | `2em`                      |
| `--bulma-rate-icon-size-large`       | `$rate-icon-size-large`       | `2.5em`                    |
| `--bulma-rate-font-icon-size`        | `$rate-font-icon-size`        | `1.35em`                   |
| `--bulma-rate-font-icon-size-small`  | `$rate-font-icon-size-small`  | `0.9em`                    |
| `--bulma-rate-font-icon-size-medium` | `$rate-font-icon-size-medium` | `1.8em`                    |
| `--bulma-rate-font-icon-size-large`  | `$rate-font-icon-size-large`  | `2.25em`                   |
| `--bulma-rate-gap`                   | `$rate-gap`                   | `0.5rem`                   |
| `--bulma-rate-spaced-gap`            | `$rate-spaced-gap`            | `0.25rem`                  |
| `--bulma-rate-score-weight`          | `$rate-score-weight`          | `600`                      |
| `--bulma-rate-score-color`           | `$rate-score-color`           | `var(--bulma-text-strong)` |
| `--bulma-rate-text-color`            | `$rate-text-color`            | `var(--bulma-text)`        |
| `--bulma-rate-text-size`             | `$rate-text-size`             | `0.875em`                  |
| `--bulma-rate-transition-duration`   | `$rate-transition-duration`   | `var(--bulma-duration)`    |
| `--bulma-rate-disabled-opacity`      | `$rate-disabled-opacity`      | `0.5`                      |
| `--bulma-rate-pop-scale`             | `$rate-pop-scale`             | `1.2`                      |

<!-- /bestax:generated cssvars -->
