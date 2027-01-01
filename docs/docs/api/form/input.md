---
title: Input
sidebar_label: Input
description: The `Input` component provides a Bulma-styled text input, supporting colors, sizes, rounded corners, static state, hover/focus/loading states, and Bulma helper props.
---

# Input

## Overview

<!-- bestax:generated overview -->

The `Input` component provides a Bulma-styled text input, supporting colors, sizes, rounded corners, static state, hover/focus/loading states, and Bulma helper props.

<!-- /bestax:generated overview -->

It is suitable for all standard text input types.

---

## Import

<!-- bestax:generated import -->

```tsx
import {
  Input,
  Field,
  Control,
  Button,
  Select,
  Icon,
} from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

`Input` is a convenience component that internally composes `Field` and `Control`. For most form fields, use `<Input>` directly with its props (`label`, `color`, `size`, `iconLeftName`, `message`, `horizontal`, etc.). Reach for explicit `<Field>` + `<Control>` composition only when you need a layout the convenience props can't express — most commonly **form addons**, **grouped controls**, or **horizontal layouts that mix multiple sub-fields**.

### Default Input

A standard text input. The `placeholder` prop provides hint text for the user.

```tsx live
<Input label="Default" placeholder="Default input" />
```

---

### Color Inputs

The `color` prop applies Bulma color modifiers to the input. Use it to visually distinguish input fields based on context or validation state.

```tsx live
<>
  <Input label="Primary" color="primary" placeholder="Primary input" />
  <Input label="Link" color="link" placeholder="Link input" />
  <Input label="Info" color="info" placeholder="Info input" />
  <Input label="Success" color="success" placeholder="Success input" />
  <Input label="Warning" color="warning" placeholder="Warning input" />
  <Input label="Danger" color="danger" placeholder="Danger input" />
</>
```

---

### Sizes

The `size` prop controls the input's size. Options: `"small"`, `"medium"`, `"large"` (default is normal).

```tsx live
<>
  <Input label="Small" size="small" placeholder="Small input" />
  <Input label="Normal" placeholder="Normal input" />
  <Input label="Medium" size="medium" placeholder="Medium input" />
  <Input label="Large" size="large" placeholder="Large input" />
</>
```

---

### Style: Rounded

The `isRounded` prop gives the input rounded corners for a softer appearance.

```tsx live
<Input label="Rounded" isRounded placeholder="Rounded input" />
```

---

### States

`isHovered`, `isFocused`, and `isLoading` force the corresponding state on the input. A screen reader doesn't hear the spinner, so the loading one says so in its `message` as well.

```tsx live
<>
  <Input label="Normal" placeholder="Normal state" />
  <Input label="Hover" isHovered placeholder="Hovered state" />
  <Input label="Focus" isFocused placeholder="Focused state" />
  <Input
    label="Loading"
    isLoading
    message="Loading…"
    placeholder="Loading state"
  />
</>
```

---

### Loading States by Size

The loading indicator at every input size. Use `controlSize` on `<Input>` to scale the spinner to match.

```tsx live
<>
  <Input
    label="Loading Small"
    size="small"
    controlSize="small"
    isLoading
    message="Loading…"
    placeholder="Loading small"
  />
  <Input
    label="Loading Normal"
    isLoading
    message="Loading…"
    placeholder="Loading normal"
  />
  <Input
    label="Loading Medium"
    size="medium"
    controlSize="medium"
    isLoading
    message="Loading…"
    placeholder="Loading medium"
  />
  <Input
    label="Loading Large"
    size="large"
    controlSize="large"
    isLoading
    message="Loading…"
    placeholder="Loading large"
  />
</>
```

---

### Disabled & Read Only

Disabled inputs cannot be interacted with; read-only inputs can be focused but not edited.

```tsx live
<>
  <Input label="Disabled" disabled placeholder="Disabled input" />
  <Input label="Read Only" readOnly value="Read only value" />
</>
```

---

### Static State

The `isStatic` prop styles the input as static text, useful for displaying values alongside editable fields. It changes only the styling, so the example adds `readOnly` to stop edits.

```tsx live
<>
  <Input horizontal label="Username" isStatic readOnly value="Static value" />
  <Input horizontal label="Password" placeholder="Editable value" />
</>
```

---

### With Icons (Left and Right)

Add icons via the `iconLeftName` / `iconRightName` shortcuts on `<Input>`.

```tsx live
<>
  <Input
    label="Username"
    iconLeftName="user"
    iconRightName="check"
    placeholder="With icons"
  />
  <Input
    label="Email"
    iconLeftName="envelope"
    iconRightName="exclamation-triangle"
    placeholder="Another input"
  />
</>
```

---

### With Icons and Size Variations

Match the input size to the icon size via the `size` + `iconLeftSize` / `iconRightSize` props.

```tsx live
<>
  <Input
    label="Small"
    size="small"
    iconLeftName="user"
    iconLeftSize="small"
    iconRightName="check"
    iconRightSize="small"
    placeholder="Icons left/right small"
  />
  <Input
    label="Normal"
    iconLeftName="user"
    iconRightName="check"
    placeholder="Icons left/right normal"
  />
  <Input
    label="Medium"
    size="medium"
    iconLeftName="user"
    iconLeftSize="medium"
    iconRightName="check"
    iconRightSize="medium"
    placeholder="Icons left/right medium"
  />
  <Input
    label="Large"
    size="large"
    iconLeftName="user"
    iconLeftSize="large"
    iconRightName="check"
    iconRightSize="large"
    placeholder="Icons left/right large"
  />
</>
```

---

### Help Text Colors

Pair `color` and `messageColor` to produce success and danger validation states with matching help text.

```tsx live
<>
  <Input
    autoComplete="username"
    label="Username"
    color="success"
    value="bulma"
    message="This username is available"
    messageColor="success"
    iconLeftName="user"
    iconRightName="check"
    onChange={() => {}}
  />
  <Input
    autoComplete="email"
    label="Email"
    type="email"
    color="danger"
    value="hello@"
    message="This email is invalid"
    messageColor="danger"
    iconLeftName="envelope"
    iconRightName="exclamation-triangle"
    onChange={() => {}}
  />
</>
```

---

### Visually Hidden Label for Screen Readers

A field the design shows with no label still needs one for screen readers. Keep the `label` and hide it from view with `labelProps={{ className: 'is-sr-only' }}`. It stays the input's name and takes no space. `visibility="sr-only"` on the `Input` won't do it: `Input` puts its helper props on the `<input>`, so that hides the input instead.

```tsx live
<Input
  autoComplete="email"
  label="Email"
  labelProps={{ className: 'is-sr-only' }}
  type="email"
  placeholder="you@example.com"
/>
```

---

### Form Addons

For multi-control rows like input + button, drop down to manual `Field` + `Control` composition. Use `<Field hasAddons>` with multiple `<Control>` children. Use `<Control isExpanded>` on the input so it fills the available space.

A `hasAddons` Field names none of the controls it holds, and a placeholder disappears once the reader starts typing, so give each input a name of its own: a visible label on an outer `Field`, wired to it with `labelProps={{ htmlFor }}` and a matching `id`, as these examples do, or an `aria-label`, as the country code `Select` below has.

#### Input + Button

```tsx live
<Field label="Repository" labelProps={{ htmlFor: 'addons-repository' }}>
  <Field hasAddons>
    <Control isExpanded>
      <Input id="addons-repository" placeholder="Find a repository" />
    </Control>
    <Control>
      <Button color="info">Search</Button>
    </Control>
  </Field>
</Field>
```

#### Input + Static Suffix

A static button draws a fixed prefix or suffix, such as an email domain. `isStatic` only styles it, so render it `as="span"`, which Tab skips and a screen reader reads as text.

```tsx live
<Field label="Email" labelProps={{ htmlFor: 'addons-email-username' }}>
  <Field hasAddons>
    <Control isExpanded>
      <Input id="addons-email-username" placeholder="Your email" />
    </Control>
    <Control>
      <Button as="span" isStatic>
        @gmail.com
      </Button>
    </Control>
  </Field>
</Field>
```

#### Select + Input + Button

```tsx live
<Field label="Phone number" labelProps={{ htmlFor: 'addons-phone' }}>
  <Field hasAddons>
    <Control>
      <Select autoComplete="tel-country-code" aria-label="Country code">
        <option>+1</option>
        <option>+44</option>
        <option>+33</option>
      </Select>
    </Control>
    <Control isExpanded>
      <Input
        autoComplete="tel-national"
        id="addons-phone"
        type="tel"
        placeholder="Your phone number"
      />
    </Control>
    <Control>
      <Button color="primary">Call</Button>
    </Control>
  </Field>
</Field>
```

#### Centered Addons

Pass `hasAddons="centered"` to center the addon group on the row.

```tsx live
<Field hasAddons="centered">
  <Control>
    <Button>Yes</Button>
  </Control>
  <Control>
    <Button>Maybe</Button>
  </Control>
  <Control>
    <Button>No</Button>
  </Control>
</Field>
```

#### Right-Aligned Addons

Pass `hasAddons="right"` to right-align the group.

```tsx live
<Field hasAddons="right">
  <Control>
    <Button>Yes</Button>
  </Control>
  <Control>
    <Button>Maybe</Button>
  </Control>
  <Control>
    <Button>No</Button>
  </Control>
</Field>
```

---

### Password Reveal

A password field with a button that shows what was typed is [`PasswordInput`](./passwordinput.md). Its button sits inside the field and leaves focus there, and the field asks for `autocomplete="current-password"`, turns spellcheck off and hides the password again when its form submits.

```tsx live
<PasswordInput label="Password" />
```

---

### Copy Button

A copy field is an addon: a read-only `Input` holding the text, and a [`CopyButton`](../elements/copybutton.md) in the second `Control`. The button writes the text, falling back to the older copy command where the Clipboard API is missing or refused, reads "Copied" for a moment, and announces the result itself. Its announcement is portaled out of the `Control`, so Bulma still joins the two.

When nothing can write, a line under the field explains, and the input takes focus with its text selected, so the reader can copy it themselves. The line is the input's description (`aria-describedby`), and the field takes focus only once it's in the page, so a screen reader reads the instruction with the field. The button's own short failure status is the only announcement.

```tsx live
function ShareLink() {
  const id = React.useId();
  const helpId = `${id}-help`;
  const inputRef = React.useRef<HTMLInputElement>(null);
  // Counts the failed copies in a row, so each one moves focus.
  const [failures, setFailures] = useState(0);
  const link = 'https://bestax.io/docs/api/form/input';

  // Focus the field once its description is in the page, so a screen
  // reader reads the instruction with the field.
  useEffect(() => {
    if (failures === 0) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [failures]);

  return (
    <Field label="Share link" labelProps={{ htmlFor: id }}>
      <Field hasAddons>
        <Control isExpanded>
          <Input
            ref={inputRef}
            id={id}
            value={link}
            readOnly
            aria-describedby={failures > 0 ? helpId : undefined}
          />
        </Control>
        <Control>
          <CopyButton
            value={link}
            labels={{ failedStatus: "Couldn't copy the link" }}
            onCopiedChange={() => setFailures(0)}
            onCopyError={() => setFailures(count => count + 1)}
          />
        </Control>
      </Field>
      {failures > 0 && (
        <p id={helpId} className="help is-danger">
          Couldn't copy automatically. The link is selected, so copy it from the
          field.
        </p>
      )}
    </Field>
  );
}
```

---

### Choosing a Color

`type="color"` is the browser's own color well, with no JavaScript: a click opens the system's color dialog, and the value is a hex color such as `#1e6b99`. It always holds a color, so it can't be left empty, and `required` and `placeholder` don't apply to it. It takes alpha only in Safari, and Firefox for Android offers only preset colors. For an empty value, alpha, swatches, HSL, or one look on every device, use [`ColorPicker`](./colorpicker.md).

```tsx live
<Input type="color" label="Brand color" defaultValue="#1e6b99" />
```

---

### Form Group

Use `<Field grouped>` to lay multiple controls out on a single row with consistent spacing — common for form action buttons and search-style rows.

#### Grouped Buttons

```tsx live
<Field grouped>
  <Control>
    <Button color="link">Submit</Button>
  </Control>
  <Control>
    <Button>Cancel</Button>
  </Control>
</Field>
```

#### Centered Group

```tsx live
<Field grouped="centered">
  <Control>
    <Button color="link">Submit</Button>
  </Control>
  <Control>
    <Button>Cancel</Button>
  </Control>
</Field>
```

#### Right-Aligned Group

```tsx live
<Field grouped="right">
  <Control>
    <Button color="link">Submit</Button>
  </Control>
  <Control>
    <Button>Cancel</Button>
  </Control>
</Field>
```

#### Expanded Input + Button

```tsx live
<Field label="Repository" labelProps={{ htmlFor: 'grouped-repository' }}>
  <Field grouped>
    <Control isExpanded>
      <Input id="grouped-repository" placeholder="Find a repository" />
    </Control>
    <Control>
      <Button color="info">Search</Button>
    </Control>
  </Field>
</Field>
```

#### Multiline Group

`grouped="multiline"` allows the row to wrap onto multiple lines.

```tsx live
<Field grouped="multiline">
  {[
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
  ].map(label => (
    <Control key={label}>
      <Button>{label}</Button>
    </Control>
  ))}
</Field>
```

---

### Horizontal — Validation Error

Place a `color="danger"` Input and a danger help message inside the horizontal field body.

```tsx live
<Field horizontal label="Email" labelProps={{ htmlFor: 'invalid-email' }}>
  <Field.Body>
    <Field>
      <Control iconLeftName="envelope" iconRightName="exclamation-triangle">
        <Input
          autoComplete="email"
          id="invalid-email"
          type="email"
          color="danger"
          value="hello@"
          onChange={() => {}}
        />
      </Control>
      <p className="help is-danger">This email is invalid</p>
    </Field>
  </Field.Body>
</Field>
```

---

### Horizontal — Addons (Phone with Country Code)

Combine `Field horizontal` with a nested `Field hasAddons` inside the body to mix layouts.

```tsx live
<Field horizontal label="Phone" labelProps={{ htmlFor: 'phone-number' }}>
  <Field.Body>
    <Field hasAddons>
      <Control>
        <Button as="span" isStatic>
          +44
        </Button>
      </Control>
      <Control isExpanded>
        <Input
          autoComplete="tel-national"
          id="phone-number"
          type="tel"
          placeholder="Your phone number"
        />
      </Control>
    </Field>
  </Field.Body>
</Field>
```

---

### Horizontal — Submit Row

Use an empty `Field.Label` to align the submit button under the inputs above it.

```tsx live
<>
  <Field horizontal label="Name" labelProps={{ htmlFor: 'submit-row-name' }}>
    <Field.Body>
      <Field>
        <Control>
          <Input
            autoComplete="name"
            id="submit-row-name"
            placeholder="Your name"
          />
        </Control>
      </Field>
    </Field.Body>
  </Field>
  <Field horizontal>
    <Field.Label />
    <Field.Body>
      <Field>
        <Control>
          <Button color="primary">Submit</Button>
        </Control>
      </Field>
    </Field.Body>
  </Field>
</>
```

---

### Disabled Fieldset

Wrap several Inputs in a disabled [`Fieldset`](./fieldset.md) to disable every field at once.

```tsx live
<Fieldset variant="unstyled" disabled>
  <Input autoComplete="name" label="Name" placeholder="Your name" />
  <Input
    autoComplete="email"
    label="Email"
    type="email"
    placeholder="Your email"
  />
</Fieldset>
```

---

### Context-Aware Rendering

The `Input` component is context-aware: it detects whether it is already inside a `Field` or `Control` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in Field+Control), inside a `Field` (it skips its own Field), or inside both `Field` and `Control` (it renders only the raw input).

#### Default (with label)

The simplest usage — the component automatically renders its own Field and Control wrappers.

```tsx live
<Input autoComplete="username" label="Username" placeholder="Enter username" />
```

---

#### With Field Wrapper

When you need manual control over the Field layout (e.g., horizontal forms), wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own.

A labeled `Field` that holds the Input directly names it with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Input in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Username"
      labelProps={{ htmlFor: 'username-field' }}
    >
      <Field.Body>
        <Field>
          <Input
            autoComplete="username"
            id="username-field"
            placeholder="Enter username"
          />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual control (e.g., adding icons via Control), wrap in both Field and Control. The component detects both and renders only its raw element.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Username"
      labelProps={{ htmlFor: 'username-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="user">
            <Input
              autoComplete="username"
              id="username-field-control"
              placeholder="Enter username"
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control`, `Input` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, the icon props, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead, as `iconLeftName` is above.

Inside a `Control` with no `Field` around it, `Input` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### Bound to a Field

`bind` ties the input to one field of a form, and every control here that holds a value takes it.
The field gives the control its `name` and value, hears each change and blur, and passes its error,
which shows in red in place of your `message`.

What it takes is a `FieldBinding`: an object whose `connect` returns an element that reads the
field and draws the control with it. That element holds the field's state, so typing renders the
control and not the form around it. A form library can make one, and so can a few lines over a
store of your own.

```tsx live
import type { FieldBinding, FieldState } from '@allxsmith/bestax-bulma';

function Profile() {
  const [bind] = useState<FieldBinding<string>>(() => {
    const Handle = ({
      draw,
    }: {
      draw: (field: FieldState<string>) => React.ReactElement;
    }) => {
      const [value, setValue] = useState('');
      const [isTouched, setIsTouched] = useState(false);
      return draw({
        name: 'handle',
        value,
        setValue,
        onBlur: () => setIsTouched(true),
        error: isTouched && value.length < 3 && 'Use at least 3 characters',
      });
    };
    return { connect: draw => <Handle draw={draw} /> };
  });

  return <Input label="Handle" message="Shown on your profile" bind={bind} />;
}
```

`setValue` gets the new value rather than an event, whichever control calls it: text here, a number
from a `Numberinput`, `true` or `false` from a `Checkbox`.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the value, validates it with a schema, and shows the field's error as the input's `color` and `message`.

Pass `form.field` the field's name and it's bound. Submit this one empty: each field shows its error,
and focus goes to the first one.

```tsx live
import { z } from 'zod';

function Signup() {
  const schema = z.object({
    name: z.string().min(1, 'Enter your name'),
    email: z.email('Enter an email address'),
  });
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Sign up"
      onSubmit={values => setSaved(values.email)}
    >
      <Input bind={form.field('name')} label="Name" autoComplete="name" />
      <Input
        bind={form.field('email')}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <FormSubmit>Sign up</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Signed up ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Help Text and the Error

A `message` of yours is help text. The field's error takes its place while there is one, with
`color="danger"` on the input, and your `message` and `color` come back once it's fixed.

```tsx live
import { z } from 'zod';

function Username() {
  const schema = z.object({
    username: z
      .string()
      .min(3, 'Use at least 3 characters')
      .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, digits and underscores'),
  });
  const form = useForm({
    schema,
    defaultValues: { username: '' },
    mode: 'onTouched',
  });

  return (
    <Form form={form} aria-label="Profile" onSubmit={() => {}}>
      <Input
        bind={form.field('username')}
        label="Username"
        message="Shown on your profile"
        iconLeftName="user"
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### Numbers

The form holds what's typed, as a string, for every `type` you type into. With `type="number"`
the field is still `"42"`, and an empty input is `""`. Turning that into a number is the schema's job:
`z.coerce.number()` does it, and `onSubmit` gets the number. The same goes for trimming, or for
reading an empty string as "no value": write it in the schema, with `transform` or `preprocess`,
so the rule lives in one place and the input stays a plain text field.

```tsx live
import { z } from 'zod';

function Order() {
  const schema = z.object({
    quantity: z.coerce
      .number()
      .int('Whole boxes only')
      .min(1, 'Order at least one'),
  });
  const form = useForm({ schema, defaultValues: { quantity: '' } });
  const [total, setTotal] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Order"
      onSubmit={values => setTotal(values.quantity * 12)}
    >
      <Input
        bind={form.field('quantity')}
        label="Boxes"
        type="number"
        inputMode="numeric"
      />
      <FormSubmit>Order</FormSubmit>
      <Paragraph mt="3" role="status">
        {total > 0 && `That's ${total} bottles.`}
      </Paragraph>
    </Form>
  );
}
```

For a number field with steppers, bind a [`Numberinput`](./numberinput.md), which holds a
number. `Input` isn't for `type="checkbox"`, `"radio"` or `"file"`, which hold no text: bind
[`Checkbox`](./checkbox.md), [`Radios`](./radios.md) or [`File`](./file.md).

#### Your Own Handlers

An `onChange`, `onBlur` or `ref` of yours still works. Your handler runs first, then the form's.

```tsx live
function Coupon() {
  const form = useForm({ defaultValues: { coupon: '' } });
  const [typed, setTyped] = useState(0);

  return (
    <Form form={form} aria-label="Coupon" onSubmit={() => {}}>
      <Input
        bind={form.field('coupon')}
        label="Coupon"
        onChange={() => setTyped(count => count + 1)}
      />
      <Paragraph role="status">Changed {typed} times</Paragraph>
    </Form>
  );
}
```

#### Outside a Form

`form.field` needs no `Form` around the control, so an `Input` binds from anywhere, such as a filter
that submits nothing.

```tsx live
function Filter() {
  const form = useForm({ defaultValues: { query: '' } });
  const query = form.watch('query');

  return (
    <Block>
      <Input
        bind={form.field('query')}
        label="Filter"
        placeholder="Type to filter"
      />
      <Paragraph role="status">
        {query ? `Showing matches for ${query}` : 'Showing everything'}
      </Paragraph>
    </Block>
  );
}
```

#### Rules Without a Schema

In a form with no `schema`, React Hook Form's `rules` validate the field.

```tsx live
function Discount() {
  const form = useForm({ defaultValues: { code: '' } });

  return (
    <Form form={form} aria-label="Discount" onSubmit={() => {}}>
      <Input
        bind={form.field('code', {
          rules: {
            required: 'Enter the code',
            pattern: { value: /^[A-Z]{4}\d{2}$/, message: 'Like SAVE10' },
          },
        })}
        label="Discount code"
      />
      <FormSubmit>Apply</FormSubmit>
    </Form>
  );
}
```

---

## Accessibility

- Always provide a label. The `label` prop is automatically associated with the input (`htmlFor` plus a generated `id`, or your own `id` if you pass one), so clicking the label focuses the input and assistive technology announces it.
- When composing with `Field` instead, the `Field`'s own `label` associates with the input automatically when the input sits directly in that labeled `Field` and has no `id` of its own. A nested unlabeled `Field` (as in horizontal multi-field layouts) starts its own scope. With an `id` of your own, or across a nested `Field`, the label names the input only when you pass that `id` as `labelProps={{ htmlFor }}`.
- Use the correct input `type` for semantics (`text`, `email`, etc.).
- **Help text:** the `message` describes the input through `aria-describedby`, after any ids you pass there, so a screen reader reads it when the input takes focus.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. A red `color` alone says nothing to a screen reader, so put the error in the `message`.
- A `readOnly` input shows Bulma's focus ring, in its own focus color, while it's focused or has `isFocused`, as one you can type in does, unless it's `isStatic`, which reads as plain text.
- In forced colors (Windows' contrast themes), a focused `readOnly` input draws an outline in Bulma's focus style and width, painted in a system color. With `readOnly`, `isFocused` draws it too.

---

## Related Components

- [`Control`](./control.md): For icons and loading.
- [`Field`](./field.md): For field grouping and labels.

---

## Additional Resources

- [Bulma Input Documentation](https://bulma.io/documentation/form/input/)
- [Storybook: Input Stories](https://bestax.io/storybook/?path=/story/form-input--default)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`            | `React.ReactNode`                                                                                                                  | —       | Field label. Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                                                                                                                                                                                                                                                                                                                |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —       | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —       | Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key — even `undefined` — overrides the automatic association and no id is generated.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `horizontal`       | `boolean`                                                                                                                          | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `iconLeft`         | `IconProps` \| `React.ReactNode`                                                                                                   | —       | Icon props for left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `iconRight`        | `IconProps` \| `React.ReactNode`                                                                                                   | —       | Icon props for right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `iconLeftName`     | `string`                                                                                                                           | —       | Shortcut for left icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconRightName`    | `string`                                                                                                                           | —       | Shortcut for right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeftSize`     | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconRightSize`    | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hasIconsLeft`     | `boolean`                                                                                                                          | `false` | Force left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasIconsRight`    | `boolean`                                                                                                                          | `false` | Force right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isLoading`        | `boolean`                                                                                                                          | `false` | Shows a loading spinner on the `Control` it renders. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded). The spinner sits at the right edge, where `iconRight` also sits, and the two overlap; leave the right icon out while loading. The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in text that describes it, tied to it with `aria-describedby`, which a screen reader reads when the field takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element. |
| `isExpanded`       | `boolean`                                                                                                                          | `false` | Expand the control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `controlSize`      | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Control size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `message`          | `React.ReactNode`                                                                                                                  | —       | Help or validation text under the input. It describes the input through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                           |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fieldClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `controlClassName` | `string`                                                                                                                           | —       | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `bind`             | `FieldBinding<string \| null \| undefined>`                                                                                        | —       | Ties the input to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the text, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`. The text is a string for every `type`: with `type="number"` it's still `"42"`, and turning it into a number is the schema's job. Not for `type="checkbox"`, `"radio"` or `"file"`: bind a `Checkbox`, `Radios` or `File`.                                                                                                                     |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isRounded`        | `boolean`                                                                                                                          | `false` | Rounded input corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isStatic`         | `boolean`                                                                                                                          | `false` | Styles the input as static text. It stays editable; add `readOnly` to stop edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isHovered`        | `boolean`                                                                                                                          | `false` | Applies hovered state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isFocused`        | `boolean`                                                                                                                          | `false` | Applies focused state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `className`        | `string`                                                                                                                           | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `disabled`         | `boolean`                                                                                                                          | `false` | Disabled input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `readOnly`         | `boolean`                                                                                                                          | `false` | Read-only input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ref`              | `React.Ref<HTMLInputElement>`                                                                                                      | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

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

`Input` registers these variables on its own `.input` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                               | Sass Variable                       | Default                                                                                                                  |
| ------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-input-h`                          | `$input-h`                          | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s`                          | `$input-s`                          | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l`                          | `$input-l`                          | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style`               | `$input-border-style`               | `solid`                                                                                                                  |
| `--bulma-input-border-width`               | `$input-border-width`               | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l`                   | `$input-border-l`                   | `var(--bulma-border-l)`                                                                                                  |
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
