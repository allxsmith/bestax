---
title: Radios
sidebar_label: Radios
description: The `Radios` component wraps multiple `Radio` components in a Bulma-styled group.
---

# Radios

## Overview

<!-- bestax:generated overview -->

The `Radios` component wraps multiple `Radio` components in a Bulma-styled group.

<!-- /bestax:generated overview -->

Use it for lists of mutually exclusive choices, such as RSVP or selection lists.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Radios, Radio } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Grouped Radios (All Disabled Example)

This example demonstrates the `Radios` component wrapping multiple `Radio` children, all with the same `name` prop for mutual exclusivity. The `disabled` prop is set on each `Radio` to render them as non-interactive. Use this pattern for lists of mutually exclusive options, such as RSVP or selection lists.

```tsx live
<Radios>
  <Radio name="event" disabled>
    {' '}
    Attend{' '}
  </Radio>
  <Radio name="event" disabled>
    {' '}
    Decline{' '}
  </Radio>
  <Radio name="event" disabled>
    {' '}
    Tentative{' '}
  </Radio>
</Radios>
```

---

### Disabling the Group

`disabled` on the group disables every radio in it, the way a disabled [`Fieldset`](./fieldset.md) does. Each radio takes it as the default for its own `disabled`, so one with `disabled={false}` stays enabled. With `as="fieldset"` the `<fieldset>` gets the native attribute too, and the browser then disables every radio whatever its own prop says.

```tsx live
<Radios label="Delivery" name="delivery-disabled" disabled>
  <Radio value="standard">Standard</Radio>
  <Radio value="express">Express</Radio>
  <Radio value="pickup">Pick up</Radio>
</Radios>
```

---

### Focus and Blur

`onFocus` and `onBlur` are for the group as a whole. Each fires once, as focus comes into the group and as it leaves, and not as focus moves from one radio to the next, as an arrow key moves it. That's what a form needs to mark the field touched and validate it when the user is done with it. That holds for a click from one radio to the next too: while either handler is set, the group cancels the mouse press on a radio's label, which would otherwise take focus off the group for a moment. Dragging to select a label's text doesn't start there then. The `ref` holds the group element: the `<div>`, or the `<fieldset>` with `as="fieldset"`.

```tsx live
function TouchedGroup() {
  const [touched, setTouched] = useState(false);
  return (
    <>
      <Radios
        label="Delivery"
        name="delivery-touched"
        onBlur={() => setTouched(true)}
        message={touched ? 'You left the group.' : 'Tab through the group.'}
      >
        <Radio value="standard">Standard</Radio>
        <Radio value="express">Express</Radio>
        <Radio value="pickup">Pick up</Radio>
      </Radios>
      <Button onClick={() => setTouched(false)}>Reset</Button>
    </>
  );
}
```

---

### Context-Aware Rendering

The `Radios` component is context-aware: it detects whether it is already inside a `Field` or `Control` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in Field+Control), inside a `Field` (it skips its own Field), or inside both `Field` and `Control` (it renders only the raw radio group).

#### Default (with label)

The simplest usage — the component automatically renders its own Field and Control wrappers.

```tsx live
<Radios label="RSVP">
  <Radio name="rsvp"> Attend </Radio>
  <Radio name="rsvp"> Decline </Radio>
  <Radio name="rsvp"> Tentative </Radio>
</Radios>
```

---

#### With Field Wrapper

When you need manual control over the Field layout, wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own, and a labeled `Field` that holds the Radios directly names the group through `aria-labelledby`, with no extra wiring.

```tsx live
<Field label="RSVP">
  <Radios>
    <Radio name="rsvp-field"> Attend </Radio>
    <Radio name="rsvp-field"> Decline </Radio>
    <Radio name="rsvp-field"> Tentative </Radio>
  </Radios>
</Field>
```

---

#### In a Horizontal Form

`as="fieldset"` renders the Radios' own `Field` as a native `<fieldset>`, which keeps `role="radiogroup"`, with the `label` as its `<legend>`. With `horizontal`, the legend is the label column, and it names the group, so there are no ids to wire.

```tsx live
<Radios as="fieldset" horizontal label="RSVP">
  <Radio name="rsvp-fieldset"> Attend </Radio>
  <Radio name="rsvp-fieldset"> Decline </Radio>
  <Radio name="rsvp-fieldset"> Tentative </Radio>
</Radios>
```

To compose the row from a horizontal `Field` yourself, as the next example does, the label sits on the outer `Field` and the Radios in an inner one, which starts its own scope, so point the group at the label by hand: `labelProps={{ id, htmlFor: undefined }}` on that `Field` and a matching `aria-labelledby` on the Radios. Nothing in the inner `Field` takes the label's `for`, so the label drops it once the page mounts and `labelProps={{ id }}` works too. The `htmlFor: undefined` keeps the `for` out of server-rendered HTML as well.

---

#### With Field and Control Wrappers

For full manual control, wrap in both Field and Control. The component detects both and renders only the raw radio group.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="RSVP"
      labelProps={{ id: 'rsvp-label-control', htmlFor: undefined }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Radios aria-labelledby="rsvp-label-control">
              <Radio name="rsvp3"> Attend </Radio>
              <Radio name="rsvp3"> Decline </Radio>
              <Radio name="rsvp3"> Tentative </Radio>
            </Radios>
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control` with no `Field` around it, `Radios` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the picked value, validates it with a schema, and shows the field's error as the group's `message`.

The field holds the picked radio's value. Give each radio a `value`, and no `name`. Give
the field `undefined` in `defaultValues` for a group that starts with nothing picked. Write it
out: a field with no entry there leaves the form dirty after `form.reset()`.

```tsx live
import { z } from 'zod';

function Shipping() {
  const schema = z.object({
    speed: z.enum(['standard', 'express'], 'Pick a shipping speed'),
  });
  const form = useForm({ schema, defaultValues: { speed: undefined } });
  const [picked, setPicked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Shipping"
      onSubmit={values => setPicked(values.speed)}
    >
      <Radios bind={form.field('speed')} label="Shipping">
        <Radio value="standard">Standard</Radio>
        <Radio value="express">Express</Radio>
      </Radios>
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {picked && `Shipping it ${picked}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Cards

[`RadioCard`](./radiocard.md)s go in the group the same way. A card is one option of the field, so
it takes no `bind` of its own.

```tsx live
import { z } from 'zod';

function Plans() {
  const schema = z.object({
    plan: z.enum(['free', 'team'], 'Pick a plan'),
  });
  const form = useForm({ schema, defaultValues: { plan: 'free' } });

  return (
    <Form form={form} aria-label="Plans" onSubmit={() => {}}>
      <Radios bind={form.field('plan')} label="Plan">
        <RadioCard value="free" title="Free" description="One project." />
        <RadioCard value="team" title="Team" description="Shared projects." />
      </Radios>
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}
```

---

### Compound (dot-notation) usage

`Radio` is also available as `Radios.Radio`, so a radio group can be composed from the single `Radios` import.

```tsx live
<Radios name="color" label="Favorite color">
  <Radios.Radio value="red">Red</Radios.Radio>
  <Radios.Radio value="green">Green</Radios.Radio>
</Radios>
```

---

## Group State

`Radios` can manage selection state for the entire group, matching the pattern used by MUI's `RadioGroup`, Radix's `RadioGroup`, and React Aria's `RadioGroup`. It has these usage modes:

1. **Name-only**: pass just `name`. Each child `Radio` manages its own checked state via `defaultChecked` or `checked`. Backwards compatible with existing usage.
2. **Controlled**: pass `value` and `onChange`. The parent owns selection; each `Radio` derives `checked` from `group.value === my.value`.
3. **Uncontrolled**: pass `defaultValue` (and optionally `onChange`). The group manages internal state; `onChange` fires on selection change.
4. **Only `onChange`**: the group manages the selection as in uncontrolled mode, starting from the radio with `defaultChecked`.

Local props (`checked`, `onChange`) on individual `Radio` children always win over the group context — useful for opt-out scenarios.

### Controlled

```tsx live
function ControlledRadios() {
  const [color, setColor] = React.useState('red');
  return (
    <div>
      <Radios name="color" value={color} onChange={setColor}>
        <Radio value="red">Red</Radio>
        <Radio value="green">Green</Radio>
        <Radio value="blue">Blue</Radio>
      </Radios>
      <p style={{ marginTop: '1rem' }}>
        Selected: <strong>{color}</strong>
      </p>
    </div>
  );
}
```

### Uncontrolled

```tsx live
function UncontrolledRadios() {
  const [last, setLast] = React.useState('');
  return (
    <div>
      <Radios name="size" defaultValue="md" onChange={setLast}>
        <Radio value="sm">Small</Radio>
        <Radio value="md">Medium</Radio>
        <Radio value="lg">Large</Radio>
      </Radios>
      {last && (
        <p style={{ marginTop: '1rem' }}>
          Last selected: <strong>{last}</strong>
        </p>
      )}
    </div>
  );
}
```

### Only onChange

```tsx live
function ListeningRadios() {
  const [last, setLast] = React.useState('');
  return (
    <div>
      <Radios name="crust" onChange={setLast}>
        <Radio value="thin">Thin</Radio>
        <Radio value="classic" defaultChecked>
          Classic
        </Radio>
        <Radio value="deep">Deep dish</Radio>
      </Radios>
      {last && (
        <p className="mt-4">
          Last selected: <strong>{last}</strong>
        </p>
      )}
    </div>
  );
}
```

---

## Form Submission

`Radios` is HTML-form-compatible. Pass a `name` prop on the group and every child `Radio` inherits it via React context (works at any nesting depth — including custom wrapper components, fragments, and conditionals). The selected value submits as `name=value` in `FormData`, like a native radio group.

| Prop   | Description                                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------- |
| `name` | Form field name shared by every child Radio. Children with their own `name` prop keep theirs (explicit > implicit). |

```tsx live
function RadiosFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Radios name="color">
        <Radio value="red" defaultChecked>
          Red
        </Radio>
        <Radio value="green">Green</Radio>
        <Radio value="blue">Blue</Radio>
      </Radios>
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

The same `name` propagation works through any wrapper of your own. Here a `Plan` component wraps a [`RadioCard`](./radiocard.md), the radio drawn as a card that's picked wherever you click it:

```tsx live
function RadiosWrappedFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  const Plan = ({ value, price }: { value: string; price: string }) => (
    <RadioCard value={value} title={value} description={price} />
  );
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Radios name="plan" defaultValue="Pro">
        <Plan value="Basic" price="$9 a month" />
        <Plan value="Pro" price="$29 a month" />
        <Plan value="Enterprise" price="Talk to us" />
      </Radios>
      <Button type="submit" color="primary">
        Submit
      </Button>
      {submitted && <pre className="mt-4">{submitted}</pre>}
    </form>
  );
}
```

---

## Accessibility

- By default the group is rendered as a `<div class="radios" role="radiogroup">` containing labeled radio buttons.
- The `label` prop names the whole group: the rendered `<label>` gets an id (yours via `labelProps.id`, or a generated one) and the group points at it with `aria-labelledby`.
- Inside a labeled `Field`, that `Field`'s label names the group the same way.
- With `as="fieldset"`, the group is a native `<fieldset>` with `role="radiogroup"`, named by its `<legend>` where it renders its own `Field`, or by an outer `Field`'s label through `aria-labelledby` inside one.
- An `aria-label` or `aria-labelledby` you give the group wins over either label, whether that label sits on the Radios or on a `Field` around them.
- Each child should be a `Radio` for proper labeling and accessibility.
- The radios share the group's `name`, or one the group generates when you give it none, so the browser treats them as one group: one Tab stop, the arrow keys move and pick, and only one is checked. A checked radio is sent with a form under that name, so pass `name` to choose the key it's sent under.
- The `message` describes the group through `aria-describedby`, after any ids you pass there, as the label names it. That holds with `as="fieldset"` too.
- **Errors:** with a `message`, `messageColor="danger"` marks the group `aria-invalid`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. `color` is the text color helper here, so it doesn't count.
- `onFocus` and `onBlur` on the group fire once as focus enters and leaves it, not for each radio or arrow key, so an error shown on blur appears when the user has left the group and not while they're still choosing.
- A disabled group disables each radio natively, so they leave the Tab order and are announced as unavailable. As a `<div>` the group itself carries no disabled state. With `as="fieldset"` the `<fieldset>` is disabled too.

---

## Related Components

- [`Radio`](./radio.md): Individual radio button.
- [`Field`](./field.md): For labeled/grouped form fields.

---

## Additional Resources

- [Bulma Radios Documentation](https://bulma.io/documentation/form/radio/#grouped-radios)
- [Storybook: Radios Stories](https://bestax.io/storybook/?path=/story/form-radios--default)

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label`          | `React.ReactNode`                                                               | —       | Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` wrapper — uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own.                      |
| `labelProps`     | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `className`      | `string`                                                                        | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `name`           | `string`                                                                        | —       | Form field name shared by every Radio in the group (via context). Without one, the group generates a name, since a browser groups radios by their name: that's what makes them one Tab stop the arrow keys move through, with one checked at a time. A checked radio is then sent with a form under the generated name, so pass `name` to choose the key it's sent under. A generated name comes from React's `useId`, which repeats across React roots, so on a page with more than one, pass `name` or give each root an `identifierPrefix`. A `name` on a single Radio still wins for that Radio.                                                   |
| `value`          | `string`                                                                        | —       | Currently-selected value (controlled mode).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `defaultValue`   | `string`                                                                        | —       | Initial selected value (uncontrolled mode). A reset of the group's form puts the choice back to this, and calls `onChange` with it when that changes the choice. With no `defaultValue` the radios go back to their own `defaultChecked`, and `onChange`, which takes a radio's value, isn't called unless a radio is picked again. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                  |
| `onChange`       | `(value: string) => void`                                                       | —       | Fires when the selection changes; receives the value picked. Passed without `value` or `defaultValue`, it still has the group manage the selection, starting from the radio with `defaultChecked`.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`       | `boolean`                                                                       | `false` | Disables every radio in the group, the way a disabled `Fieldset` does: each takes it as the default for its own `disabled`, so one given `disabled={false}` stays enabled. Unset, the group follows a disabled `Fieldset` around it, and `false` keeps its radios enabled inside one, though the browser still disables them there. With `as="fieldset"` the `<fieldset>` gets the native attribute too, and the browser then disables every radio whatever its own prop says.                                                                                                                                                                         |
| `onFocus`        | `React.FocusEventHandler<HTMLDivElement \| HTMLFieldSetElement>`                | —       | Fires when focus comes into the group from outside it, once, and not as it moves from one radio to the next. The event's `target` is the radio that took focus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onBlur`         | `React.FocusEventHandler<HTMLDivElement \| HTMLFieldSetElement>`                | —       | Fires when focus leaves the group as a whole, once, and not as it moves from one radio to the next, as an arrow key moves it. The event's `target` is the radio that lost focus. While this or `onFocus` is set, the group cancels the mouse press on a radio's label, which would otherwise take focus off the group before the click puts it on that radio, so a click from one radio to the next fires neither. A drag can't start a text selection on a label then.                                                                                                                                                                                |
| `children`       | `React.ReactNode`                                                               | —       | **Required.** Radio elements to render in the group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `as`             | `'div'` \| `'fieldset'`                                                         | `'div'` | The element the group renders as. With `fieldset` it's a native `<fieldset>` that keeps `role="radiogroup"`. Where the group renders a `Field` of its own, that `Field` is the `<fieldset>` and the `label` is its `<legend>`, in the label column when `horizontal`, so the legend names the group with no ids to wire. Your other attributes then go on the `<fieldset>`, while `className` and the helper props stay on the box that lays out the radios. Inside an outer `Field` there's no legend: the group element itself is the `<fieldset>`, named by that `Field`'s label as before. `div`, the default, renders the group as it always has. |
| `bind`           | `FieldBinding<string \| null \| undefined>`                                     | —       | Ties the group to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the picked radio's `value`, a change and a blur reach it, and the field's error shows as its `message`. It takes the place of `name`, `value` and `defaultValue`. One radio holds no field, so bind the group.                                                                                                                                                                                                                                                                  |
| `labelSize`      | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `horizontal`     | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `message`        | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                              |
| `messageColor`   | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `fieldClassName` | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`            | `React.Ref<HTMLDivElement \| HTMLFieldSetElement>`                              | —       | Ref forwarded to the group element: the `<div>`, or the `<fieldset>` with `as="fieldset"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`            | Bulma helper props                                                              | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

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

**Subcomponents:**

- [`Radios.Radio`](radio.md): The `Radio` component provides a Bulma-styled radio button input with flexible labels and helper classes.

<!-- /bestax:generated props -->
