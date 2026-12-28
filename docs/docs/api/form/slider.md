---
title: Slider
sidebar_label: Slider
description: The `Slider` component provides a range slider input for selecting values within a range.
---

# Slider

## Overview

<!-- bestax:generated overview -->

The `Slider` component provides a range slider input for selecting values within a range.

<!-- /bestax:generated overview -->

It supports different sizes, colors, and optional value display.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Slider } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Slider

A simple range slider.

```tsx live
function example() {
  const [value, setValue] = useState(50);
  return (
    <Block>
      <Slider label="Volume" value={value} onChange={setValue} />
      <Paragraph mt="2">Value: {value}</Paragraph>
    </Block>
  );
}
```

---

### With Output Display

Slider showing the current value tooltip.

```tsx live
function example() {
  const [value, setValue] = useState(50);
  return (
    <Block>
      <Slider
        aria-label="Value"
        value={value}
        onChange={setValue}
        showOutput
        color="primary"
      />
      <Paragraph mt="4">Value: {value}</Paragraph>
    </Block>
  );
}
```

---

### Color Variants

Sliders with different color options.

```tsx live
<Block display="flex" flexDirection="column">
  <Slider aria-label="Value" defaultValue={50} color="primary" showOutput />
  <Slider aria-label="Value" defaultValue={50} color="success" showOutput />
  <Slider aria-label="Value" defaultValue={50} color="info" showOutput />
  <Slider aria-label="Value" defaultValue={50} color="warning" showOutput />
  <Slider aria-label="Value" defaultValue={50} color="danger" showOutput />
</Block>
```

---

### Size Variants

Sliders in different sizes.

```tsx live
<Block display="flex" flexDirection="column">
  <Block>
    <Slider label="Small" defaultValue={50} size="small" color="primary" />
  </Block>
  <Block>
    <Slider label="Normal" defaultValue={50} color="primary" />
  </Block>
  <Block>
    <Slider label="Medium" defaultValue={50} size="medium" color="primary" />
  </Block>
  <Block>
    <Slider label="Large" defaultValue={50} size="large" color="primary" />
  </Block>
</Block>
```

---

### Rounded and Circle

Slider with rounded track and circular thumb.

```tsx live
<Block display="flex" flexDirection="column">
  <Block>
    <Slider
      label="Rounded"
      defaultValue={50}
      isRounded
      color="info"
      showOutput
    />
  </Block>
  <Block>
    <Slider
      label="Circle Thumb"
      defaultValue={50}
      isCircle
      color="success"
      showOutput
    />
  </Block>
  <Block>
    <Slider
      label="Both"
      defaultValue={50}
      isRounded
      isCircle
      color="warning"
      showOutput
    />
  </Block>
</Block>
```

---

### Custom Range

Slider with custom min, max, and step values.

```tsx live
function example() {
  const [value, setValue] = useState(500);
  return (
    <Block>
      <Slider
        aria-label="Value"
        value={value}
        onChange={setValue}
        min={0}
        max={1000}
        step={50}
        showOutput
        color="primary"
      />
      <Paragraph mt="4">Value: ${value}</Paragraph>
    </Block>
  );
}
```

---

### Range Slider

Two thumbs pick a low and a high value. The label names both, so a screen reader announces "Price range Minimum value" and "Price range Maximum value". A surrounding `Field` label does the same.

```tsx live
function example() {
  const [range, setRange] = useState<[number, number]>([200, 800]);
  return (
    <Block>
      <Slider
        range
        label="Price range"
        value={range}
        onChange={setRange}
        min={0}
        max={1000}
        step={50}
        color="primary"
      />
      <Paragraph mt="4">
        ${range[0]} to ${range[1]}
      </Paragraph>
    </Block>
  );
}
```

To name the thumbs yourself, pass `ariaLabel` with both names. Each one is that thumb's whole name, so the label no longer leads it.

```tsx live
<Slider
  range
  label="Price range"
  ariaLabel={['Lowest price', 'Highest price']}
  defaultValue={[200, 800]}
  max={1000}
/>
```

---

### Custom Output Format

Slider with formatted output display.

```tsx live
function example() {
  const [value, setValue] = useState(50);
  return (
    <Block>
      <Slider
        aria-label="Value"
        value={value}
        onChange={setValue}
        showOutput
        color="success"
        formatOutput={v => `${v}%`}
      />
      <Paragraph mt="4">Progress: {value}%</Paragraph>
    </Block>
  );
}
```

---

### Disabled Slider

A disabled slider that cannot be interacted with. It's drawn at `--bulma-slider-disabled-opacity`, its track and thumbs together. A range Slider is dimmed as a whole, so its ticks, their labels and its value bubbles dim with it, where a single Slider's keep their strength.

```tsx live
<Slider aria-label="Value" defaultValue={30} disabled color="primary" />
```

---

### Context-Aware Rendering

The `Slider` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in a Field), or inside a `Field` (it skips rendering its own).

#### Default (with label)

The simplest usage — the component automatically renders its own Field wrapper.

```tsx live
<Slider label="Volume" defaultValue={50} color="primary" />
```

---

#### With Field Wrapper

When you need manual control over the Field layout (e.g., horizontal forms), wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own.

A labeled `Field` that holds the Slider directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Slider in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="Volume" labelProps={{ htmlFor: 'volume-field' }}>
      <Field.Body>
        <Field>
          <Slider id="volume-field" defaultValue={50} color="primary" />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition, wrap in both Field and Control. The component detects the Field context and renders only the slider element.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Volume"
      labelProps={{ htmlFor: 'volume-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="volume-up">
            <Slider
              id="volume-field-control"
              defaultValue={50}
              color="primary"
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control` with no `Field` around it, `Slider` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the number, or the pair with `range`, validates it with a schema, and shows the field's error as the slider's `color` and `message`.

The form holds a number. Submit this one as it is.

```tsx live
import { z } from 'zod';

function Display() {
  const schema = z.object({
    brightness: z.number().min(20, 'Too dark to read below 20'),
  });
  const form = useForm({ schema, defaultValues: { brightness: 10 } });
  const [saved, setSaved] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Display"
      onSubmit={values => setSaved(values.brightness)}
    >
      <Slider bind={form.field('brightness')} label="Brightness" />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved > 0 && `Brightness is ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### A Range

With `range` the form holds a pair, `[low, high]`, in one field. Check the pair as a whole with
`refine`, and the error shows on the slider.

```tsx live
import { z } from 'zod';

function Hotels() {
  const schema = z.object({
    price: z
      .tuple([z.number(), z.number()])
      .refine(
        ([low, high]) => high - low >= 100,
        'Leave at least $100 between'
      ),
  });
  const form = useForm({ schema, defaultValues: { price: [100, 180] } });

  return (
    <Form form={form} aria-label="Filter hotels" onSubmit={() => {}}>
      <Slider
        bind={form.field('price')}
        label="Price a night"
        range
        max={400}
        step={10}
        showOutput
        formatOutput={value => `$${value}`}
      />
      <FormSubmit>Filter</FormSubmit>
    </Form>
  );
}
```

#### Give It a Default Value

A slider has no empty value: a thumb is always somewhere, and there's no way to take an answer
back. So a required slider needs a default value. Without one the form holds nothing, and the
slider shows its `min`, or `min` and `max` in a range, even a `max` that `step` doesn't land on, which the form then gets when the low thumb moves. The submit then fails on a field that looks
answered.

```tsx
// Shows 0, and fails with "expected number" until the thumb moves.
const form = useForm({ schema: z.object({ volume: z.number() }) });

// Shows 0, and submits 0.
const form = useForm({
  schema: z.object({ volume: z.number() }),
  defaultValues: { volume: 0 },
});
```

If "no answer" has to be possible, ask with another control, such as a
[`Numberinput`](./numberinput.md#with-bestax-forms), which can start empty.

#### Showing the Value

Every `Slider` prop passes through: `marks`, `ticks`, `tooltip`, `orientation` and the rest. To
show the value elsewhere in the page, watch the field.

```tsx live
function Tip() {
  const form = useForm({ defaultValues: { tip: 15 } });
  const tip = form.watch('tip');

  return (
    <Form form={form} aria-label="Tip" onSubmit={() => {}}>
      <Slider bind={form.field('tip')} label="Tip" max={30} step={5} ticks />
      <Paragraph>
        {tip}% of $80 is ${(80 * tip) / 100}
      </Paragraph>
    </Form>
  );
}
```

---

## Controlled vs Uncontrolled

### Controlled Mode

Use `value` and `onChange` to manage state externally:

```tsx
const [value, setValue] = useState(50);
<Slider label="Volume" value={value} onChange={setValue} />;
```

### Uncontrolled Mode

Use `defaultValue` for internal state management:

```tsx
<Slider label="Volume" defaultValue={50} />
```

Without one, a single Slider starts at the value it holds nearest 0, which is 0 itself when 0 is one of its steps, and a range Slider starts at `min` and the highest value it holds: `max`, or the last step below it when `max` falls between two steps.

---

## Form Submission

`Slider` uses a native `<input type="range">` and is HTML-form-compatible. In single-value mode pass a `name` prop. In range mode use `nameLow` and `nameHigh` so each thumb submits as its own field.

| Mode   | Prop(s)                                                                                                  |
| ------ | -------------------------------------------------------------------------------------------------------- |
| Single | `name` (forwarded to the single `<input type="range">`)                                                  |
| Range  | `nameLow` (low thumb), `nameHigh` (high thumb) — both render as separate `<input type="range">` elements |

To submit with a form the `Slider` sits outside of, pass that form's `id` as `form`. In range mode both thumbs take it.

```tsx live
function SliderRangeFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Slider
        range
        label="Price range"
        nameLow="priceMin"
        nameHigh="priceMax"
        defaultValue={[20, 80]}
        showOutput
      />
      <div style={{ marginTop: '1.5rem' }}>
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

- Uses native `<input type="range">` element
- The `label` prop, or the label of a `Field` the slider sits in, names its input.
- In range mode the label starts each thumb's name, so `<Slider range label="Price range" />` announces "Price range Minimum value" and "Price range Maximum value". Each thumb points `aria-labelledby` at the label and at a hidden span holding its own text, because an `aria-label` would outrank the label. The label's `for` still lands on the low thumb, so clicking the label focuses it.
- `ariaLabel` wins over the label. In range mode each entry is that thumb's whole name, with no label in front, and an empty entry counts as unset.
- An `aria-label` or `aria-labelledby` you pass straight to a range Slider names the whole Slider, so it takes the label's place at the start of both thumbs' names: `<Slider range aria-label="Budget" />` announces "Budget Minimum value" and "Budget Maximum value". An `ariaLabel` entry still wins for its own thumb. To keep a label out of the thumbs' names altogether, pass `aria-labelledby={undefined}`, and they stay "Minimum value" and "Maximum value", which a development build warns about.
- A `Field` label you wire by hand with `labelProps={{ htmlFor }}`, as in a horizontal form, gets no generated id, so give it one of your own there as well, as in `labelProps={{ htmlFor: 'price', id: 'price-label' }}`, and it starts both thumbs' names the same way. Without that `id` it reaches a range Slider only through its `for`, which the thumbs' default `aria-label` outranks, so they stay "Minimum value" and "Maximum value".
- A development build warns about a single Slider with nothing to name it: no label of its own or a `Field`'s, no `<label>` of yours pointing at it, and no `aria-label`, `aria-labelledby` or `title`. It looks once the Slider has mounted, so a label outside it counts. A range Slider warns when it leaves a thumb named only "Minimum value" or "Maximum value".
- In forced colors (Windows' contrast themes) the track and its fill would disappear, since they're painted as a gradient. bestax's styles paint the fill in the system's highlight color and the rest of the track in its text color there, so the track shows how far it's filled. The mark labels draw in its text color too, and the tick lines in its button text color, with a hairline in the page's color down the middle where a line crosses the track, so it shows on the track and on the fill. A disabled slider draws its track, thumbs, ticks and labels in its color for disabled text instead. All of them draw at full strength there.
- Has `aria-valuenow`, `aria-valuemin`, and `aria-valuemax` attributes
- The thumb's `aria-valuetext` is what `getAriaValueText` returns, or else the value bubble's text when `formatOutput` or `scale` is set, whether or not the bubble shows, so ``formatOutput={v => `$${v}`}`` announces "$41" rather than "41".
- The value bubble is an `<output>`, which a browser treats as a live region. It's set not to announce: a thumb announces its value as it's moved.
- In `auto` mode, Escape hides a value bubble that hover or focus shows, without moving the pointer or focus, as WCAG 1.4.13 asks of content that can cover what's around it. The bubble draws outside the Slider, where it can cover a label above it, and a range's two bubbles can cover each other. A thumb's bubble shows again when the pointer comes back onto that thumb or focus arrives on it. With focus on a thumb, the Escape that hides a bubble is marked used with `preventDefault()`, so a `Modal` around the Slider waits and closes on the next one. With focus elsewhere, the bubble the pointer shows hides and the key goes on to what has focus, and with no bubble showing, Escape passes straight through. A bubble `tooltip="always"` shows stays put.
- Fully keyboard accessible with arrow keys
- A range Slider's two thumbs can sit side by side, so at the default and small sizes, where a thumb is drawn under 24px, each takes presses on a box 24px square, WCAG 2.5.8's minimum target size, centred on the circle it draws. The box grows the thumb by a transparent band, so its shadow shows a little further out, and the thumb stops that band short of each end of the track. The Slider is at least 24px across its track, so the box stays inside it. Medium and large thumbs are drawn 24px or more. A single Slider's whole track takes its presses, so its thumb needs no box.
- Home and End move a thumb to the slider's ends. When `max` falls between two steps, End stops at the last step below it, the highest value the slider holds, and that's the value it reports. On a range Slider a thumb stops at the other thumb, or on the nearest step at least `minDistance` from it, or at the slider's end where there isn't that much room.
- A range Slider with no `defaultValue` starts its high thumb at that highest value too, and a single one at the value it holds nearest 0, so the thumb's `aria-valuenow`, its value bubble and its fill say where it sits.
- Focus states clearly visible
- On a right-to-left page the native range mirrors, and the fill, the tick marks and the value bubble follow it, so a value of 25 fills from the right. A vertical slider still fills from the bottom.
- In forced colors (Windows' contrast themes) the value bubble takes the page's own background, and every side of its arrow would be painted, drawing it as a square. bestax's styles outline the bubble in the system's text color there, and keep the arrow a triangle in that color, pointing at the thumb whichever side the bubble sits on.
- `aria-invalid`, `aria-errormessage`, `aria-readonly` and `aria-disabled` go on the slider's input, and on both thumbs in range mode, since the error and the state are the range's.
- The `message` describes the slider through `aria-describedby`, both thumbs in range mode. Ids you pass in `aria-describedby` go first, on the only thumb or the low one, where the other attributes go.
- **Errors:** with a `message`, `color="danger"` marks the slider, both thumbs in range mode, `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins.

---

## Related Components

- [Numberinput](./numberinput.md) - For numeric input with +/- buttons
- [Progress](../elements/progress.md) - For displaying progress

---

## Additional Resources

- [Storybook: Slider Stories](https://bestax.io/storybook/?path=/story/form-slider)

:::tip Pro Tip
Use the `formatOutput` prop to display values with units like percentages, currencies, or custom formats.
:::

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                 | Default        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `range`            | `boolean`                                                                                            | `false`        | Enables range mode with two thumbs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `value`            | `number` \| `[number, number]`                                                                       | —              | Controlled value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `defaultValue`     | `number` \| `[number, number]`                                                                       | —              | Default value for uncontrolled usage. Without it a single Slider starts at the value it holds nearest 0: 0 itself when 0 is one of its steps, `min` when 0 is below it, or the highest value it holds when 0 is above that. A range Slider starts at `min` and that highest value. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onChange`         | `(value: number) => void` \| `(value: [number, number]) => void`                                     | —              | Callback when value changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `ariaLabel`        | `string` \| `[string, string]`                                                                       | —              | ARIA label(s) for the slider thumb(s), which win over a label, the Slider's own or a surrounding `Field`'s. In range mode each entry is that thumb's whole name, and a thumb without one is named "Minimum value" or "Maximum value", after whatever names the Slider: a label, or in its place an `aria-label` or `aria-labelledby` given to the Slider, as in "Budget Minimum value" and "Budget Maximum value". An `aria-labelledby` set to `undefined` keeps every label out of both names, and a development build then warns that a thumb has only its own name.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `bind`             | `FieldBinding<number \| null \| undefined>` \| `FieldBinding<[number, number] \| null \| undefined>` | —              | Ties the thumb to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the number, and a field holding none shows as `min`, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `minDistance`      | `number`                                                                                             | `0`            | Minimum distance between thumbs in range mode. A thumb moved toward the other stops on the nearest step at least this far from it, so when this isn't a whole number of steps, the thumbs end up a little further apart. Where there isn't that much room, a thumb stops at the slider's end.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `nameLow`          | `string`                                                                                             | —              | Form field name for the low thumb. Use this in range mode so each thumb submits with its own name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `nameHigh`         | `string`                                                                                             | —              | Form field name for the high thumb.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `label`            | `React.ReactNode`                                                                                    | —              | Field label. Automatically associated with the slider input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In range mode the `htmlFor` targets the low (minimum) thumb, and the label also starts each thumb's name through `aria-labelledby`, as in "Price Minimum value" and "Price Maximum value", unless an `aria-label` or `aria-labelledby` on the Slider takes its place there. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here, naming a range Slider's thumbs the same way. A `Field` label you wire by hand to the low thumb with `labelProps.htmlFor` names the thumbs too when you also give it an `id` there, since the `Field` generates none for it. A development build warns about a Slider nothing names, and about a range one that leaves a thumb named only "Minimum value" or "Maximum value". |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                          | —              | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). In range mode an `id` here is the one the thumbs' `aria-labelledby` points at, in place of a generated one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `min`              | `number`                                                                                             | `0`            | Minimum value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `max`              | `number`                                                                                             | `100`          | Maximum value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `step`             | `number`                                                                                             | `1`            | Step increment (default: 1). The thumb sits on the steps counted from `min`, so when `max` falls between two, the highest value the slider holds is the last step below it, and End takes the thumb there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                 | —              | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                      | —              | Color variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `isRounded`        | `boolean`                                                                                            | `false`        | Use rounded track ends.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isCircle`         | `boolean`                                                                                            | `false`        | Use circular thumb.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `showOutput`       | `boolean`                                                                                            | `false`        | Show current value tooltip. The tooltip doesn't announce its changes: a thumb announces its value as it's moved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `tooltip`          | `'auto'` \| `'always'` \| `'hidden'`                                                                 | —              | Controls tooltip visibility on the thumb. The tooltip doesn't announce its changes: a thumb announces its value as it's moved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ticks`            | `boolean`                                                                                            | `false`        | Shows tick marks along the track.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `marks`            | `{ value: number; label?: React.ReactNode }[]`                                                       | —              | Custom labeled marks along the track. Each mark has `{ value: number; label?: ReactNode }`. A mark's label sits inside its tick, so outside forced colors `--bulma-slider-tick-opacity` dims the label along with the tick's line, whatever `--bulma-slider-tick-label-color` is. On a horizontal Slider the labels at `min` and `max` align inward from the track's ends, so they stay inside the Slider. On a vertical one the labels sit to the right of the track, and the Slider keeps margins for them: half a line above and below, and `--bulma-slider-vertical-label-room` (2rem) to the right, where they start. A longer label reaches past that room.                                                                                                                                                                                                                                                                                                                                 |
| `orientation`      | `'horizontal'` \| `'vertical'`                                                                       | `'horizontal'` | Orientation of the slider.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `scale`            | `(value: number) => number`                                                                          | —              | Function to scale the displayed value. With it, and no `getAriaValueText`, the output's text is also the thumb's `aria-valuetext`, whether or not the output shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `getAriaValueText` | `(value: number) => string`                                                                          | —              | Function to generate the `aria-valuetext` attribute. It wins over the text `formatOutput` and `scale` give the thumb, and it gets the value before `scale`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `formatOutput`     | `(value: number) => string`                                                                          | —              | Format function for output display. Without it, the output shows the value as it is, or inside a `LocaleProvider` with a `locale`, written the way that locale writes numbers, to at most three decimals. With it, and no `getAriaValueText`, its text is also the thumb's `aria-valuetext`, whether or not the output shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                   | —              | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `horizontal`       | `boolean`                                                                                            | `false`        | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `message`          | `React.ReactNode`                                                                                    | —              | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                      | —              | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `fieldClassName`   | `string`                                                                                             | —              | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`         | `boolean`                                                                                            | `false`        | Whether the slider is disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `className`        | `string`                                                                                             | —              | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ref`              | `React.Ref<HTMLInputElement>`                                                                        | —              | Ref forwarded to the `<input>`, the low thumb's in range mode.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onFocus`          | `React.FocusEventHandler<HTMLInputElement>`                                                          | —              | Called once, as focus comes into the control from outside it, and not as it moves between its parts: both thumbs of a `range`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `onBlur`           | `React.FocusEventHandler<HTMLInputElement>`                                                          | —              | Called once, as focus leaves the control as a whole, and not as it moves between its parts: both thumbs of a `range`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`              | All standard `<input>` attributes and Bulma helper props                                             | —              | Helper props go on the `.slider` wrapper `<div>`, with `className`. The other attributes go on the `<input>`, the low thumb's in range mode, where `form`, `aria-invalid`, `aria-errormessage`, `aria-readonly` and `aria-disabled` go on both thumbs. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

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

`Slider` registers these variables on its own `.slider` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                          | Sass Variable                  | Default                          |
| ------------------------------------- | ------------------------------ | -------------------------------- |
| `--bulma-slider-track-height`         | `$slider-track-height`         | `0.5rem`                         |
| `--bulma-slider-track-height-small`   | `$slider-track-height-small`   | `0.375rem`                       |
| `--bulma-slider-track-height-medium`  | `$slider-track-height-medium`  | `0.625rem`                       |
| `--bulma-slider-track-height-large`   | `$slider-track-height-large`   | `0.75rem`                        |
| `--bulma-slider-thumb-size`           | `$slider-thumb-size`           | `1.25rem`                        |
| `--bulma-slider-thumb-size-small`     | `$slider-thumb-size-small`     | `1rem`                           |
| `--bulma-slider-thumb-size-medium`    | `$slider-thumb-size-medium`    | `1.5rem`                         |
| `--bulma-slider-thumb-size-large`     | `$slider-thumb-size-large`     | `1.75rem`                        |
| `--bulma-slider-track-color`          | `$slider-track-color`          | `var(--bulma-border)`            |
| `--bulma-slider-fill-color`           | `$slider-fill-color`           | `var(--bulma-primary)`           |
| `--bulma-slider-thumb-color`          | `$slider-thumb-color`          | `var(--bulma-scheme-main)`       |
| `--bulma-slider-thumb-border`         | `$slider-thumb-border`         | `var(--bulma-border)`            |
| `--bulma-slider-thumb-shadow`         | `$slider-thumb-shadow`         | `0 2px 4px rgba(0, 0, 0, 0.1)`   |
| `--bulma-slider-radius`               | `$slider-radius`               | `var(--bulma-radius)`            |
| `--bulma-slider-disabled-opacity`     | `$slider-disabled-opacity`     | `0.5`                            |
| `--bulma-slider-transition-duration`  | `$slider-transition-duration`  | `var(--bulma-duration)`          |
| `--bulma-slider-output-background`    | `$slider-output-background`    | `var(--bulma-slider-fill-color)` |
| `--bulma-slider-output-color`         | `$slider-output-color`         | `var(--bulma-scheme-main)`       |
| `--bulma-slider-output-font-size`     | `$slider-output-font-size`     | `var(--bulma-size-small)`        |
| `--bulma-slider-output-font-weight`   | `$slider-output-font-weight`   | `var(--bulma-weight-medium)`     |
| `--bulma-slider-tick-width`           | `$slider-tick-width`           | `2px`                            |
| `--bulma-slider-tick-height`          | `$slider-tick-height`          | `1rem`                           |
| `--bulma-slider-tick-color`           | `$slider-tick-color`           | `var(--bulma-grey-light)`        |
| `--bulma-slider-tick-opacity`         | `$slider-tick-opacity`         | `0.5`                            |
| `--bulma-slider-tick-label-font-size` | `$slider-tick-label-font-size` | `0.75rem`                        |
| `--bulma-slider-tick-label-color`     | `$slider-tick-label-color`     | `var(--bulma-text-light)`        |
| `--bulma-slider-vertical-height`      | `$slider-vertical-height`      | `200px`                          |
| `--bulma-slider-vertical-label-room`  | `$slider-vertical-label-room`  | `2rem`                           |

<!-- /bestax:generated cssvars -->
