---
title: Checkboxes
sidebar_label: Checkboxes
description: The `Checkboxes` component wraps multiple `Checkbox` components in a Bulma-styled group.
---

# Checkboxes

## Overview

<!-- bestax:generated overview -->

The `Checkboxes` component wraps multiple `Checkbox` components in a Bulma-styled group.

<!-- /bestax:generated overview -->

Use for lists of boolean choices, such as preference lists or to-do checklists.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Checkboxes, Checkbox } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Grouped Checkboxes

This example demonstrates the `Checkboxes` component wrapping multiple `Checkbox` children. Use this pattern for lists of boolean options, such as to-do lists or preference selections. Each `Checkbox` receives its own label via the `children` prop.

```tsx live
<Checkboxes>
  <Checkbox> Make the bed </Checkbox>
  <Checkbox> Brush teeth </Checkbox>
  <Checkbox> Do homework </Checkbox>
  <Checkbox> Feed the pet </Checkbox>
  <Checkbox> Take out the trash </Checkbox>
  <Checkbox> Clean your room </Checkbox>
  <Checkbox> Set the table </Checkbox>
  <Checkbox> Help with dishes </Checkbox>
  <Checkbox> Water the plants </Checkbox>
  <Checkbox> Put away toys </Checkbox>
</Checkboxes>
```

---

### Disabling the Group

`disabled` on the group disables every box in it, the way a disabled [`Fieldset`](./fieldset.md) does. Each box takes it as the default for its own `disabled`, so one with `disabled={false}` stays enabled. With `as="fieldset"` the `<fieldset>` gets the native attribute too, and the browser then disables every box whatever its own prop says.

```tsx live
<Checkboxes label="Delivery" name="delivery-disabled" disabled>
  <Checkbox value="standard">Standard</Checkbox>
  <Checkbox value="express">Express</Checkbox>
  <Checkbox value="pickup">Pick up</Checkbox>
</Checkboxes>
```

---

### Focus and Blur

`onFocus` and `onBlur` are for the group as a whole. Each fires once, as focus comes into the group and as it leaves, and not as focus moves from one box to the next. That's what a form needs to mark the field touched and validate it when the user is done with it. That holds for a click from one box to the next too: while either handler is set, the group cancels the mouse press on a box's label, which would otherwise take focus off the group for a moment. Dragging to select a label's text doesn't start there then. The `ref` holds the group element: the `<div>`, or the `<fieldset>` with `as="fieldset"`.

```tsx live
function TouchedGroup() {
  const [touched, setTouched] = useState(false);
  return (
    <>
      <Checkboxes
        label="Delivery"
        name="delivery-touched"
        onBlur={() => setTouched(true)}
        message={touched ? 'You left the group.' : 'Tab through the group.'}
      >
        <Checkbox value="standard">Standard</Checkbox>
        <Checkbox value="express">Express</Checkbox>
        <Checkbox value="pickup">Pick up</Checkbox>
      </Checkboxes>
      <Button onClick={() => setTouched(false)}>Reset</Button>
    </>
  );
}
```

---

### Context-Aware Rendering

The `Checkboxes` component is context-aware: it detects whether it is already inside a `Field` or `Control` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in Field+Control), inside a `Field` (it skips its own Field), or inside both `Field` and `Control` (it renders only the raw checkbox group).

#### Default (with label)

The simplest usage — the component automatically renders its own Field and Control wrappers.

```tsx live
<Checkboxes label="Chores">
  <Checkbox> Make the bed </Checkbox>
  <Checkbox> Brush teeth </Checkbox>
  <Checkbox> Do homework </Checkbox>
</Checkboxes>
```

---

#### With Field Wrapper

When you need manual control over the Field layout, wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own, and a labeled `Field` that holds the Checkboxes directly names the group through `aria-labelledby`, with no extra wiring.

```tsx live
<Field label="Chores">
  <Checkboxes>
    <Checkbox> Make the bed </Checkbox>
    <Checkbox> Brush teeth </Checkbox>
    <Checkbox> Do homework </Checkbox>
  </Checkboxes>
</Field>
```

---

#### In a Horizontal Form

`as="fieldset"` renders the Checkboxes' own `Field` as a native `<fieldset>`, with the `label` as its `<legend>`. With `horizontal`, the legend is the label column, and it names the group, so there are no ids to wire.

```tsx live
<Checkboxes as="fieldset" horizontal label="Chores">
  <Checkbox> Make the bed </Checkbox>
  <Checkbox> Brush teeth </Checkbox>
  <Checkbox> Do homework </Checkbox>
</Checkboxes>
```

To compose the row from a horizontal `Field` yourself, as the next example does, the label sits on the outer `Field` and the Checkboxes in an inner one, which starts its own scope, so point the group at the label by hand: `labelProps={{ id, htmlFor: undefined }}` on that `Field` and a matching `aria-labelledby` on the Checkboxes. Nothing in the inner `Field` takes the label's `for`, so the label drops it once the page mounts and `labelProps={{ id }}` works too. The `htmlFor: undefined` keeps the `for` out of server-rendered HTML as well.

---

#### With Field and Control Wrappers

For full manual control, wrap in both Field and Control. The component detects both and renders only the raw checkbox group.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Chores"
      labelProps={{ id: 'chores-label-control', htmlFor: undefined }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Checkboxes aria-labelledby="chores-label-control">
              <Checkbox> Make the bed </Checkbox>
              <Checkbox> Brush teeth </Checkbox>
              <Checkbox> Do homework </Checkbox>
            </Checkboxes>
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control` with no `Field` around it, `Checkboxes` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the array of checked values, validates it with a schema, and shows the field's error as the group's `message`.

The field holds an array of the checked boxes' values, in the order they were checked. Give each
box a `value`, and no `name`. Submit this one with nothing checked.

```tsx live
import { z } from 'zod';

function Topics() {
  const schema = z.object({
    topics: z.array(z.string()).min(1, 'Pick at least one topic'),
  });
  const form = useForm({ schema, defaultValues: { topics: [] } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Topics"
      onSubmit={values => setSaved(values.topics.join(', '))}
    >
      <Checkboxes
        bind={form.field('topics')}
        label="Topics"
        message="You can change these"
      >
        <Checkbox value="releases">Releases</Checkbox>
        <Checkbox value="guides">Guides</Checkbox>
        <Checkbox value="events">Events</Checkbox>
      </Checkboxes>
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Following ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Cards

[`CheckboxCard`](./checkboxcard.md)s go in it the same way.

```tsx live
import { z } from 'zod';

function Extras() {
  const schema = z.object({
    extras: z.array(z.string()).max(1, 'This plan includes one add-on'),
  });
  const form = useForm({ schema, defaultValues: { extras: ['backups'] } });

  return (
    <Form form={form} aria-label="Extras" onSubmit={() => {}}>
      <Checkboxes bind={form.field('extras')} label="Add-ons">
        <CheckboxCard
          value="backups"
          title="Daily backups"
          description="Kept for 30 days."
        />
        <CheckboxCard
          value="domain"
          title="Custom domain"
          description="Bring your own."
        />
      </Checkboxes>
      <FormSubmit>Order</FormSubmit>
    </Form>
  );
}
```

---

### Compound (dot-notation) usage

`Checkbox` is also available as `Checkboxes.Checkbox`, so a checkbox group can be composed from the single `Checkboxes` import.

```tsx live
<Checkboxes name="frameworks" label="Frameworks">
  <Checkboxes.Checkbox value="react">React</Checkboxes.Checkbox>
  <Checkboxes.Checkbox value="vue">Vue</Checkboxes.Checkbox>
</Checkboxes>
```

---

## Group State

`Checkboxes` can manage the selected-values array for the entire group, matching the pattern used by React Aria's `CheckboxGroup`. It has these usage modes:

1. **Name-only**: pass just `name`. Each child `Checkbox` manages its own checked state. Backwards compatible.
2. **Controlled**: pass `value` (an array of selected values) and `onChange`. The parent owns selection; each `Checkbox` derives `checked` from `value.includes(my.value)`.
3. **Uncontrolled**: pass `defaultValue` (an array) and optionally `onChange`. The group manages internal state; `onChange` fires with the new array.
4. **Only `onChange`**: the group manages the selection as in uncontrolled mode, starting from the checkboxes' own `defaultChecked`. A box that starts checked stays checked when another is clicked, and the first array `onChange` gets holds it.

Local props (`checked`, `onChange`) on individual `Checkbox` children always win over the group context.

### Controlled

```tsx live
function ControlledCheckboxes() {
  const [tags, setTags] = React.useState(['react']);
  return (
    <div>
      <Checkboxes name="tags" value={tags} onChange={setTags}>
        <Checkbox value="react">React</Checkbox>
        <Checkbox value="vue">Vue</Checkbox>
        <Checkbox value="angular">Angular</Checkbox>
        <Checkbox value="svelte">Svelte</Checkbox>
      </Checkboxes>
      <p style={{ marginTop: '1rem' }}>
        Selected: <strong>{tags.length ? tags.join(', ') : '(none)'}</strong>
      </p>
    </div>
  );
}
```

### Uncontrolled

```tsx live
function UncontrolledCheckboxes() {
  const [latest, setLatest] = React.useState<string[]>([]);
  return (
    <div>
      <Checkboxes
        name="features"
        defaultValue={['darkmode']}
        onChange={setLatest}
      >
        <Checkbox value="darkmode">Dark mode</Checkbox>
        <Checkbox value="notifications">Notifications</Checkbox>
        <Checkbox value="analytics">Analytics</Checkbox>
      </Checkboxes>
      {latest.length > 0 && (
        <p style={{ marginTop: '1rem' }}>
          Latest: <strong>{latest.join(', ')}</strong>
        </p>
      )}
    </div>
  );
}
```

### Only onChange

```tsx live
function ListeningCheckboxes() {
  const [latest, setLatest] = React.useState<string[] | null>(null);
  return (
    <div>
      <Checkboxes name="toppings" onChange={setLatest}>
        <Checkbox value="cheese" defaultChecked>
          Cheese
        </Checkbox>
        <Checkbox value="mushrooms">Mushrooms</Checkbox>
        <Checkbox value="olives">Olives</Checkbox>
      </Checkboxes>
      {latest && (
        <p className="mt-4">
          Latest:{' '}
          <strong>{latest.length ? latest.join(', ') : '(none)'}</strong>
        </p>
      )}
    </div>
  );
}
```

---

## Form Submission

`Checkboxes` is HTML-form-compatible. Pass a `name` prop on the group and every child `Checkbox` inherits it via React context (works at any nesting depth). Each checked box submits as `name=value`, producing a standard form-encoded array (e.g., `tags=react&tags=vue`) that server-side parsers handle natively.

| Prop   | Description                                                                                                            |
| ------ | ---------------------------------------------------------------------------------------------------------------------- |
| `name` | Form field name shared by every child Checkbox. Children with their own `name` prop keep theirs (explicit > implicit). |

```tsx live
function CheckboxesFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Checkboxes name="tags">
        <Checkbox value="react" defaultChecked>
          React
        </Checkbox>
        <Checkbox value="vue" defaultChecked>
          Vue
        </Checkbox>
        <Checkbox value="angular">Angular</Checkbox>
        <Checkbox value="svelte">Svelte</Checkbox>
      </Checkboxes>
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

- By default the group is rendered as a `<div class="checkboxes" role="group">` containing labeled checkboxes.
- The `label` prop names the whole group: the rendered `<label>` gets an id (yours via `labelProps.id`, or a generated one) and the group points at it with `aria-labelledby`.
- Inside a labeled `Field`, that `Field`'s label names the group the same way.
- With `as="fieldset"`, the group is a native `<fieldset>`, named by its `<legend>` where it renders its own `Field`, or by an outer `Field`'s label through `aria-labelledby` inside one.
- An `aria-label` or `aria-labelledby` you give the group wins over either label, whether that label sits on the Checkboxes or on a `Field` around them.
- Each child should be a `Checkbox` for proper labeling and accessibility.
- The `message` describes the group through `aria-describedby`, after any ids you pass there, as the label names it. That holds with `as="fieldset"` too.
- **Errors:** a danger `messageColor` marks nothing `aria-invalid`, since ARIA doesn't support it on a group of checkboxes. The `message` is what a screen reader reads, so say what's wrong in it.
- `onFocus` and `onBlur` on the group fire once as focus enters and leaves it, not for each box, so an error shown on blur appears when the user has left the group and not while they're still choosing.
- A disabled group disables each box natively, so they leave the Tab order and are announced as unavailable. As a `<div>` the group itself carries no disabled state. With `as="fieldset"` the `<fieldset>` is disabled too.

---

## Related Components

- [`Checkbox`](./checkbox.md): Individual checkbox.
- [`Field`](./field.md): For labeled/grouped form fields.

---

## Additional Resources

- [Bulma Checkboxes Documentation](https://bulma.io/documentation/form/checkbox/#grouped-checkboxes)
- [Storybook: Checkboxes Stories](https://bestax.io/storybook/?path=/story/form-checkboxes--default)

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`          | `React.ReactNode`                                                               | —       | Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="group"` wrapper — uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own. |
| `labelProps`     | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `className`      | `string`                                                                        | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `name`           | `string`                                                                        | —       | Form field name shared by every Checkbox in the group (via context).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `value`          | `string[]`                                                                      | —       | Currently-selected values (controlled mode).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `defaultValue`   | `string[]`                                                                      | —       | Initial selected values (uncontrolled mode). A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called. With no `defaultValue`, the boxes go back to their own `defaultChecked`.                                                                                                                                                                                                                                                                                                                 |
| `onChange`       | `(values: string[]) => void`                                                    | —       | Fires when the selection changes; receives the new array. Passed without `value` or `defaultValue`, it still has the group manage the selection, starting from the checkboxes' own `defaultChecked`: a box that starts checked stays checked when another is clicked, and the first array holds it.                                                                                                                                                                                                                                                                                                                          |
| `disabled`       | `boolean`                                                                       | `false` | Disables every box in the group, the way a disabled `Fieldset` does: each takes it as the default for its own `disabled`, so one given `disabled={false}` stays enabled. Unset, the group follows a disabled `Fieldset` around it, and `false` keeps its boxes enabled inside one, though the browser still disables them there. With `as="fieldset"` the `<fieldset>` gets the native attribute too, and the browser then disables every box whatever its own prop says.                                                                                                                                                    |
| `onFocus`        | `React.FocusEventHandler<HTMLDivElement \| HTMLFieldSetElement>`                | —       | Fires when focus comes into the group from outside it, once, and not as it moves from one box to the next. The event's `target` is the box that took focus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onBlur`         | `React.FocusEventHandler<HTMLDivElement \| HTMLFieldSetElement>`                | —       | Fires when focus leaves the group as a whole, once, and not as it moves from one box to the next. The event's `target` is the box that lost focus. While this or `onFocus` is set, the group cancels the mouse press on a box's label, which would otherwise take focus off the group before the click puts it on that box, so a click from one box to the next fires neither. A drag can't start a text selection on a label then.                                                                                                                                                                                          |
| `children`       | `React.ReactNode`                                                               | —       | Checkbox elements to render in the group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `as`             | `'div'` \| `'fieldset'`                                                         | `'div'` | The element the group renders as. With `fieldset` it's a native `<fieldset>`. Where the group renders a `Field` of its own, that `Field` is the `<fieldset>` and the `label` is its `<legend>`, in the label column when `horizontal`, so the legend names the group with no ids to wire. Your other attributes then go on the `<fieldset>`, while `className` and the helper props stay on the box that lays out the checkboxes. Inside an outer `Field` there's no legend: the group element itself is the `<fieldset>`, named by that `Field`'s label as before. `div`, the default, renders the group as it always has.  |
| `bind`           | `FieldBinding<string[] \| null \| undefined>`                                   | —       | Ties the group to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds an array of the checked boxes' values, in the order they were checked, a change and a blur reach it, and the field's error shows as its `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                          |
| `labelSize`      | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `horizontal`     | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `message`        | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                    |
| `messageColor`   | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fieldClassName` | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ref`            | `React.Ref<HTMLDivElement \| HTMLFieldSetElement>`                              | —       | Ref forwarded to the group element: the `<div>`, or the `<fieldset>` with `as="fieldset"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `...`            | Bulma helper props                                                              | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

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

- [`Checkboxes.Checkbox`](checkbox.md): The `Checkbox` component provides a Bulma-styled checkbox input.

<!-- /bestax:generated props -->
