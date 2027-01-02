---
title: Numberinput
sidebar_label: Numberinput
description: The `Numberinput` component provides a number input with increment/decrement buttons.
---

# Numberinput

## Overview

<!-- bestax:generated overview -->

The `Numberinput` component provides a number input with increment/decrement buttons.

<!-- /bestax:generated overview -->

It's ideal for quantity selectors, step inputs, and any numeric value that benefits from easy +/- adjustment.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Numberinput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

The component is exported as `Numberinput`; a deprecated `NumberInput` alias names the same component for imports written with camel-case spelling, and `NumberInputProps` is the matching deprecated alias of the `NumberinputProps` type.

### Basic Numberinput

A simple number input with +/- buttons.

```tsx live
function example() {
  const [value, setValue] = useState(5);
  return (
    <Block>
      <Numberinput label="Quantity" value={value} onChange={setValue} />
      <Paragraph mt="2">Value: {value}</Paragraph>
    </Block>
  );
}
```

---

### With Min and Max

Number input with value constraints.

```tsx live
function example() {
  const [quantity, setQuantity] = useState(1);
  return (
    <Block>
      <Numberinput
        label="Quantity (1-10)"
        value={quantity}
        onChange={setQuantity}
        min={1}
        max={10}
        color="primary"
      />
    </Block>
  );
}
```

---

### Color Variants

Number inputs with different button colors.

```tsx live
<Block display="flex" flexDirection="column">
  <Numberinput aria-label="Quantity" defaultValue={5} color="primary" />
  <Numberinput aria-label="Quantity" defaultValue={5} color="success" />
  <Numberinput aria-label="Quantity" defaultValue={5} color="info" />
  <Numberinput aria-label="Quantity" defaultValue={5} color="warning" />
  <Numberinput aria-label="Quantity" defaultValue={5} color="danger" />
</Block>
```

---

### Size Variants

Number inputs in different sizes.

```tsx live
<Block display="flex" flexDirection="column">
  <Numberinput
    aria-label="Quantity"
    defaultValue={5}
    size="small"
    color="primary"
  />
  <Numberinput aria-label="Quantity" defaultValue={5} color="primary" />
  <Numberinput
    aria-label="Quantity"
    defaultValue={5}
    size="medium"
    color="primary"
  />
  <Numberinput
    aria-label="Quantity"
    defaultValue={5}
    size="large"
    color="primary"
  />
</Block>
```

---

### Controls Position

Different positions for the +/- buttons.

```tsx live
<Block display="flex" flexDirection="column">
  <Block>
    <Numberinput
      label="Both sides (default)"
      defaultValue={5}
      controlsPosition="both"
      color="primary"
    />
  </Block>
  <Block>
    <Numberinput
      label="Left only"
      defaultValue={5}
      controlsPosition="left"
      color="info"
    />
  </Block>
  <Block>
    <Numberinput
      label="Right only"
      defaultValue={5}
      controlsPosition="right"
      color="success"
    />
  </Block>
</Block>
```

---

### Rounded Buttons

Number input with rounded +/- buttons.

```tsx live
<Numberinput
  aria-label="Quantity"
  defaultValue={5}
  controlsRounded
  color="primary"
/>
```

---

### Custom Step

Number input with custom step increment.

```tsx live
function example() {
  const [value, setValue] = useState(0);
  return (
    <Block>
      <Numberinput
        label="Step by 10"
        value={value}
        onChange={setValue}
        step={10}
        min={0}
        max={100}
        color="info"
      />
      <Paragraph mt="2">Value: {value}</Paragraph>
    </Block>
  );
}
```

---

### Read-only Input

Number input where you can only use the buttons or the arrow keys, not type. A screen reader
still announces it as read-only, so say that the buttons set it in its label, or in its `message`
where it renders one.

```tsx live
<Numberinput
  label="Seats"
  message="Set it with the buttons."
  defaultValue={5}
  editable={false}
  color="primary"
/>
```

---

### Fully Read-only

`readOnly` shows the value and lets nothing change it. The input can't be typed in, the buttons
are disabled and the arrow keys do nothing. Unlike `disabled`, the field still takes focus and
its value still posts with a form. To stop only typing and keep the buttons, use
`editable={false}`, above.

```tsx live
<Numberinput
  label="Seats"
  message="Set by your plan."
  defaultValue={5}
  readOnly
/>
```

---

### Letting It Be Empty

A Numberinput holds a number: clear it and leave, and the last number comes back. `allowEmpty`
lets it be cleared instead, for an optional number or a required one you want to check as
missing. A cleared field stays empty and `onChange` is called with `null`. Hold that `null` in a
`value` you control, since the old number would go straight back in the field. A `value` that
goes back to `undefined` after you gave one reads as empty too.

```tsx live
function OptionalGuests() {
  const [guests, setGuests] = useState<number | null>(2);
  return (
    <>
      <Numberinput
        label="Guests (optional)"
        allowEmpty
        min={0}
        value={guests}
        onChange={setGuests}
      />
      <p className="mt-2">Value: {guests === null ? 'null' : guests}</p>
    </>
  );
}
```

An empty field has no number to hold to `min` and `max`, and a step from it starts at 0. It posts
an empty string with a form.

---

### Buttons in Another Language

The buttons show only a sign or an arrow, so a screen reader and speech input go by their names,
"Increase value" and "Decrease value". In another language, `labels` names them in the page's
language. Here the page is English, so a `lang="fr"` around the field tells a screen reader to
read it in French.

```tsx live
<Block lang="fr">
  <Numberinput
    label="Quantité"
    defaultValue={2}
    min={1}
    labels={{ increase: 'Augmenter', decrease: 'Diminuer' }}
  />
</Block>
```

---

### Disabled State

A disabled number input.

```tsx live
<Numberinput aria-label="Quantity" defaultValue={5} disabled />
```

---

### Context-Aware Rendering

The `Numberinput` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in a Field), or inside a `Field` (it skips rendering its own).

:::note
The plus and minus buttons sit in a row of their own. Inside a `Field` they render bare instead, without that row, so they join the row of a `Field` with `hasAddons` or `grouped` (set `bare` to choose either way). Inside a `Control` they keep their own row, because a `Control` stacks what it holds. The stepper variant always keeps its own row.

A labeled `Field` names the Numberinput it holds, but not one with `hasAddons` or `grouped`, since those hold several controls. Label that row with `labelProps={{ htmlFor }}` and a matching `id` on the Numberinput.
:::

#### Default (with label)

The simplest usage — the component automatically renders its own Field wrapper.

```tsx live
<Numberinput
  label="Quantity"
  defaultValue={1}
  min={1}
  max={10}
  color="primary"
/>
```

---

#### With Field Wrapper

When you need manual control over the Field layout (e.g., horizontal forms), wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own. A plain `Field` lays out no row, so pass `bare={false}` to keep the buttons in a row of their own.

A labeled `Field` that holds the Numberinput directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Numberinput in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Quantity"
      labelProps={{ htmlFor: 'quantity-field' }}
    >
      <Field.Body>
        <Field>
          <Numberinput
            id="quantity-field"
            bare={false}
            defaultValue={1}
            min={1}
            max={10}
            color="primary"
          />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition, wrap in both Field and Control. The Field wrapper is detected and its own Field is skipped, and inside the Control the buttons keep their own row. Leave icons and `isLoading` off that Control: Bulma places them at its edges, where the buttons sit, and its icon rules would also restyle the glyphs inside the buttons. For a spinner, set `isLoading` on the Numberinput itself. That Control belongs in a plain `Field`: in a `Field` with `hasAddons` or `grouped`, put the Numberinput in directly, where it renders bare and joins that row.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Quantity"
      labelProps={{ htmlFor: 'quantity-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Numberinput
              id="quantity-field-control"
              defaultValue={1}
              min={1}
              max={10}
              color="primary"
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the number, validates it with a schema, and shows the field's error as the input's `color` and `message`.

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
      <Numberinput
        bind={form.field('guests')}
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

#### Starting Empty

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
      <Numberinput bind={form.field('copies')} label="Copies" min={1} />
      <FormSubmit>Print</FormSubmit>
    </Form>
  );
}
```

#### An Optional Number

An input the user clears stays empty, and the form holds `null` for it. So a number that may be
left out is `z.number().nullable()`: `.optional()` alone turns down the `null` a cleared input
leaves. A required number that's cleared fails with the schema's message, as in the example above.
A step from an empty input starts at 0.

```tsx live
import { z } from 'zod';

function Budget() {
  const schema = z.object({ budget: z.number().nullable() });
  const form = useForm({ schema, defaultValues: { budget: null } });

  return (
    <Form form={form} aria-label="Budget" onSubmit={() => {}}>
      <Numberinput
        bind={form.field('budget')}
        label="Budget"
        message="Leave it empty for no limit"
        min={0}
        step={50}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

To empty it from code, use `form.setValue('budget', null)` rather than `undefined`: React Hook Form
shows a field set to `undefined` as its default value.

#### Stepper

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
      <Numberinput bind={form.field('drops')} label="Drops" variant="stepper" />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

---

## Controlled vs Uncontrolled

### Controlled Mode

Use `value` and `onChange` to manage state externally:

```tsx
const [quantity, setQuantity] = useState(1);
<Numberinput
  label="Quantity"
  value={quantity}
  onChange={setQuantity}
  min={1}
  max={10}
/>;
```

### Uncontrolled Mode

Use `defaultValue` for internal state management:

```tsx
<Numberinput label="Quantity" defaultValue={5} min={0} max={100} />
```

---

## Accessibility

- Uses native number input element
- The `label` prop, or the label of a `Field` the Numberinput sits in, names its input. A `Field` with `hasAddons` or `grouped` holds several controls and names none, so wire that one with `labelProps={{ htmlFor }}` and a matching `id`.
- A development build warns about a Numberinput with nothing to name it: no label of its own or a `Field`'s, no `<label>` of yours pointing at it, and no `aria-label`, `aria-labelledby`, `title` or `placeholder`. It looks once the Numberinput has mounted, so a label outside it counts. A plusminus `bare` Numberinput outside a `Field` renders no label, so its `label` doesn't name it.
- Has `aria-valuenow`, `aria-valuemin`, and `aria-valuemax` attributes, with `aria-valuenow` left off while the field holds no number, or a number outside `min` and `max` that's still being typed
- The increase and decrease buttons are named "Increase value" and "Decrease value", in both variants, and `labels` names them in the page's language
- Arrow keys increment/decrement the value
- With `editable={false}` the input is read-only, so nothing can be typed in, but the arrow keys and the buttons still change the value. When `required` is also set (without `readOnly`), the input drops native `readonly` for `aria-readonly="true"` and `inputMode="none"` so browser form validation still stops an empty field while typing, pasting, cutting, dropping, and focused mouse-wheel stepping remain blocked. A screen reader announces the field as read-only all the same, so say that the buttons set it in its label, or in its `message` where it renders one
- With `allowEmpty`, a cleared field has no `aria-valuenow`, as any field with no number, and neither button is disabled for being at `min` or `max`
- With `readOnly` the input is read-only and stays in the tab order, both buttons are disabled, and the arrow keys change nothing, so what a screen reader announces as read-only can't be changed
- A focused input with `editable={false}` shows Bulma's focus ring, as one you can type in does
- In forced colors (Windows' contrast themes), a focused input with `editable={false}` draws an outline in Bulma's focus style and width, painted in a system color
- While you edit, the field can be empty, hold a lone `-` on the way to a negative number, or hold a number outside `min` and `max` on the way to one inside them, such as the `2` of `25` when `min` is 10. `onChange` waits for a number in range. Enter or leaving the field clamps a number outside them and reports it, or puts the last value back when the field holds no number. From a number outside them, a step toward them lands on the nearer one and a step away does nothing, and with no number a step starts from the last value
- The +/- buttons stay out of the Tab order, and a press on one leaves focus where it was, in the input when it had it, so the arrow keys keep working after a click and a button that disables at `min` or `max` doesn't take focus with it. A press on a button that's already disabled reaches nothing, as a press on any text does, so focus leaves the input then
- Buttons are disabled at min/max boundaries, and while the field holds a number typed outside them, the one that would step further out is disabled
- In forced colors (Windows' contrast themes), a disabled Numberinput isn't faded as a whole, and in the stepper variant those disabled buttons draw at full strength in the system's color for a disabled control.
- The stepper variant stacks its buttons, each half the input's height: 19px at the default size and 14px small, under the 24px minimum target size of WCAG 2.5.8. bestax's styles give each one a transparent band, as wide as it, out past the stepper, which takes its presses too, so the button and the band make a target 24px tall: up from the increase button and down from the decrease one, so neither covers the other. The bands reach 5px past a default stepper and 10px past a small one. Nothing laid out moves and nothing new is drawn, though a pointer over a band shows the button's hover shade. A band takes presses from whatever sits that close, such as text or a plain link, or the bottom edge of a label right above a small stepper. A Bulma control or button right below paints over the decrease band and keeps its own presses, and two steppers stacked closer than their bands share the gap, where the lower one's increase band takes the presses. So leave that room above and below a stepper. The medium and large steppers' buttons are 24px tall or more and get no band.
- The `message` describes the number input through `aria-describedby`, after any ids you pass there, so a screen reader reads it when the input takes focus.
- **Errors:** with a `message`, `inputColor="danger"` marks the input `aria-invalid`, so a screen reader hears that it's invalid as well as why. With no `inputColor`, the buttons' `color` counts, and with neither, `messageColor`. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins.

---

## Related Components

- [Slider](./slider.md) - For selecting values with a range slider
- [Input](./input.md) - For general text/number input

---

## Additional Resources

- [Storybook: Numberinput Stories](https://bestax.io/storybook/?path=/story/form-numberinput)

:::tip Pro Tip
Set `editable={false}` when you want users to step the value with the buttons or the arrow keys rather than type it.
:::

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                     | Default       | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`            | `React.ReactNode`                                                                                        | —             | Field label. Automatically associated with the number input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Not rendered either by a plusminus `bare` Numberinput outside a `Field`. A development build warns about a Numberinput nothing names.                                                                                                                                                                                                                                                                                                               |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                              | —             | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `value`            | `number` \| `null`                                                                                       | —             | Controlled value. With `allowEmpty`, `null` is an empty field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `defaultValue`     | `number` \| `null`                                                                                       | —             | Default value for uncontrolled usage. With `allowEmpty`, `null` is an empty field. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value, as given: a default outside `min` and `max` isn't clamped. Without `allowEmpty`, `onChange` only takes a number, so a reset that empties the field isn't reported. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                 |
| `allowEmpty`       | `boolean`                                                                                                | `false`       | Lets the field be emptied. With `true`, a cleared field stays empty, `onChange` is called with `null` for it, and `value` and `defaultValue` take `null` for an empty field too. Hold the `null` it reports in a `value` you control, and not the old number, which goes straight back in the field. A `value` that goes back to `undefined` after you gave one is an empty field as well, where an `undefined` from the start leaves the value to the Numberinput. Without it, Enter or leaving a cleared field puts the last value back and `onChange` only ever gets a number. An empty field has no number to hold to `min` and `max`, and a step from it starts at 0.                                                                                                                   |
| `min`              | `number`                                                                                                 | —             | Minimum allowed value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `max`              | `number`                                                                                                 | —             | Maximum allowed value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `step`             | `number`                                                                                                 | `1`           | Step increment (default: 1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                     | —             | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'light'` \| `'dark'` | —             | Color variant for buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `inputColor`       | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                          | —             | Color of the input field itself. With a `message`, `danger` also marks the input `aria-invalid`. The buttons' `color` counts there only without this.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `controlsPosition` | `'left'` \| `'right'` \| `'both'`                                                                        | `'both'`      | Position of +/- buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `controlsRounded`  | `boolean`                                                                                                | `false`       | Use rounded buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `compact`          | `boolean`                                                                                                | `false`       | Uses compact button spacing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `bare`             | `boolean`                                                                                                | `auto`        | Renders the plusminus controls without a `.field` row of their own, so they join the row of a `Field` with `hasAddons` or `grouped` they sit in. On by default inside a `Field`, unless a `Control` is anywhere above it: a `Control` stacks its children, so there the controls keep their own row. Bare plusminus controls render no `message`, so put help text after that row yourself.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `variant`          | `'plusminus'` \| `'stepper'`                                                                             | `'plusminus'` | Style variant for the control buttons. A `"stepper"` stacks them, each half the input's height. At the default and small sizes each takes the rest of its 24px target from a transparent band out past the stepper, up from the increase button and down from the decrease one: 5px past a default stepper and 10px past a small one. So leave that room above and below it, and between two stacked steppers. A band takes presses from text or a plain link that close, while a Bulma control or button right below paints over the decrease band and keeps its own.                                                                                                                                                                                                                       |
| `labels`           | `{ increase?: string; decrease?: string }`                                                               | —             | The buttons' names, in your app's language, in both variants.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `disabled`         | `boolean`                                                                                                | `false`       | Whether the input is disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `readOnly`         | `boolean`                                                                                                | `false`       | Shows the value and lets nothing change it: no typing, and the buttons are disabled and the arrow keys do nothing. The field still takes focus and its value still posts with a form. To stop only typing and keep the buttons, use `editable={false}`. Beside `editable={false}`, `readOnly` stops the buttons too, and an explicit `readOnly={false}` lets the input be typed in.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `editable`         | `boolean`                                                                                                | `true`        | Whether the input can be typed in. With `false` the input is `readOnly`, so nothing can be typed or pasted, but the arrow keys and the buttons still change the value, and a screen reader announces the field as read-only all the same. Say that the buttons set it in its label, or in its `message` where it renders one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isLoading`        | `boolean`                                                                                                | `false`       | Shows a loading spinner on the input's control. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded). Use this rather than `isLoading` on a `Control` around the Numberinput: that spinner sits at the `Control`'s right edge, on top of whichever button is there, while this one stays inside the input. The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in its `message` as well, where it renders one, or in text you tie to the input with `aria-describedby`, which a screen reader reads when the input takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element. |
| `exponential`      | `boolean`                                                                                                | `false`       | Enables exponential step increments when holding buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onChange`         | `(value: number) => void` \| `(value: number \| null) => void`                                           | —             | Called with the new value, within `min` and `max`. While the field is edited it isn't called for a number typed outside them, such as the `2` of `25` when `min` is 10: Enter or leaving the field clamps that number and calls it, and a step toward `min` and `max` calls it with the nearer one, while a step away from them does nothing. It isn't called either while the field is empty or holds text that isn't a number yet, such as a lone `-`: Enter or leaving the field puts the last value back, and a step starts from the last value. With `allowEmpty` that changes for an empty field: it stays empty, and this is called with `null`.                                                                                                                                      |
| `bind`             | `FieldBinding<number \| null \| undefined>`                                                              | —             | Ties the input to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds a number, or `null` for an empty field, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`. The field can always be emptied, as with `allowEmpty`, so `onChange` can get `null`. An error turns the input red as well as the buttons.                                                                                                                                                                                                                                                                                   |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                       | —             | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `horizontal`       | `boolean`                                                                                                | `false`       | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `message`          | `React.ReactNode`                                                                                        | —             | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                                                                                                                                                                    |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                          | —             | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fieldClassName`   | `string`                                                                                                 | —             | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `className`        | `string`                                                                                                 | —             | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `ref`              | `React.Ref<HTMLElement>`                                                                                 | —             | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                 | —             | Helper props go on the outer `.numberinput` `<div>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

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

`Numberinput` registers these variables on its own `.numberinput` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                                     | Sass Variable                             | Default                    |
| ------------------------------------------------ | ----------------------------------------- | -------------------------- |
| `--bulma-numberinput-stepper-width`              | `$numberinput-stepper-width`              | `2.5em`                    |
| `--bulma-numberinput-stepper-border-color`       | `$numberinput-stepper-border-color`       | `var(--bulma-border)`      |
| `--bulma-numberinput-stepper-button-color`       | `$numberinput-stepper-button-color`       | `var(--bulma-text-weak)`   |
| `--bulma-numberinput-stepper-button-hover-color` | `$numberinput-stepper-button-hover-color` | `var(--bulma-text-strong)` |
| `--bulma-numberinput-stepper-button-hover-bg`    | `$numberinput-stepper-button-hover-bg`    | `var(--bulma-background)`  |
| `--bulma-numberinput-disabled-opacity`           | `$numberinput-disabled-opacity`           | `0.5`                      |
| `--bulma-numberinput-rounded-button-size`        | `$numberinput-rounded-button-size`        | `2.5em`                    |

<!-- /bestax:generated cssvars -->
