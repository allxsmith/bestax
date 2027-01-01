---
title: TextArea
sidebar_label: TextArea
description: The `TextArea` component provides a Bulma-styled multi-line text input, supporting color, size, hover/focus/loading states, a fixed size or one that grows with its content, and Bulma helper props.
---

# TextArea

## Overview

<!-- bestax:generated overview -->

The `TextArea` component provides a Bulma-styled multi-line text input, supporting color, size, hover/focus/loading states, a fixed size or one that grows with its content, and Bulma helper props.

<!-- /bestax:generated overview -->

---

## Import

<!-- bestax:generated import -->

```tsx
import { TextArea, Field, Control } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

`TextArea` is a convenience component that internally composes `Field` and `Control`. For most multi-line inputs, use `<TextArea>` directly with its props (`label`, `color`, `size`, `rows`, `hasFixedSize`, `hasAutoSize`, `isLoading`, `message`, `horizontal`, etc.). Bulma doesn't document textareas in addons or grouped layouts, so the convenience form covers nearly every case. Reach for explicit `<Field>` + `<Control>` only for very custom layouts.

### Default

A standard multi-line text input. The `placeholder` prop provides hint text.

```tsx live
<TextArea label="Default" placeholder="e.g. Hello world" />
```

---

### Row Count

Set the `rows` prop to control the visible number of text lines.

```tsx live
<TextArea label="Rows" rows={10} placeholder="10 rows" />
```

---

### Colors

The `color` prop applies Bulma color modifiers to visually distinguish input fields based on context or validation state.

```tsx live
<>
  <TextArea label="Primary" color="primary" placeholder="Primary textarea" />
  <TextArea label="Link" color="link" placeholder="Link textarea" />
  <TextArea label="Info" color="info" placeholder="Info textarea" />
  <TextArea label="Success" color="success" placeholder="Success textarea" />
  <TextArea label="Warning" color="warning" placeholder="Warning textarea" />
  <TextArea label="Danger" color="danger" placeholder="Danger textarea" />
</>
```

---

### Sizes

The `size` prop controls the overall size of the textarea.

```tsx live
<>
  <TextArea label="Small" size="small" placeholder="Small textarea" />
  <TextArea label="Normal" placeholder="Normal textarea" />
  <TextArea label="Medium" size="medium" placeholder="Medium textarea" />
  <TextArea label="Large" size="large" placeholder="Large textarea" />
</>
```

---

### States

`isHovered`, `isFocused`, and `isLoading` force the corresponding state on the textarea. A screen reader doesn't hear the spinner, so the loading one says so in its `message` as well.

```tsx live
<>
  <TextArea label="Normal" placeholder="Normal textarea" />
  <TextArea label="Hover" isHovered placeholder="Hovered textarea" />
  <TextArea label="Focus" isFocused placeholder="Focused textarea" />
  <TextArea
    label="Loading"
    isLoading
    message="Loading…"
    placeholder="Loading textarea"
  />
</>
```

---

### Loading States by Size

The loading indicator at every textarea size. Use `controlSize` on `<TextArea>` to scale the spinner to match.

```tsx live
<>
  <TextArea
    label="Loading Small"
    size="small"
    controlSize="small"
    isLoading
    message="Loading…"
    placeholder="Small loading textarea"
  />
  <TextArea
    label="Loading Normal"
    isLoading
    message="Loading…"
    placeholder="Normal loading textarea"
  />
  <TextArea
    label="Loading Medium"
    size="medium"
    controlSize="medium"
    isLoading
    message="Loading…"
    placeholder="Medium loading textarea"
  />
  <TextArea
    label="Loading Large"
    size="large"
    controlSize="large"
    isLoading
    message="Loading…"
    placeholder="Large loading textarea"
  />
</>
```

---

### Disabled & Read Only

Disabled textareas cannot be interacted with; read-only textareas can be focused but not edited.

```tsx live
<>
  <TextArea label="Disabled" disabled placeholder="Disabled textarea" />
  <TextArea label="Read Only" readOnly value="This content is readonly" />
</>
```

---

### Fixed Size

Set `hasFixedSize` to prevent the textarea from being user-resized.

```tsx live
<TextArea
  label="Fixed Size"
  hasFixedSize
  rows={3}
  placeholder="Fixed size textarea"
/>
```

---

### Auto Size

Set `hasAutoSize` to grow the textarea as its text grows, from `minRows` up to `maxRows` lines, after which it scrolls. A chat composer can start at one line:

```tsx live
<TextArea
  label="Message"
  hasAutoSize
  minRows={1}
  maxRows={6}
  placeholder="Write a message"
/>
```

Without `minRows` it starts at `rows`, or else at Bulma's textarea min height (8em), and without `maxRows` it grows to Bulma's textarea max height (40em). Those are the `--bulma-textarea-min-height` and `--bulma-textarea-max-height` variables, which `minRows` and `maxRows` set on the textarea.

```tsx live
<TextArea label="Notes" hasAutoSize placeholder="Grows from 8em to 40em" />
```

bestax's CSS sizes it with `field-sizing: content`, and gives it no resize handle, since a dragged height would stop it growing. In a browser without `field-sizing` it measures the text as it changes instead. A few things to know:

- The bounds come from bestax's CSS. With Bulma's stylesheet alone the field still grows, but `rows`, `minRows` and `maxRows` don't reliably bound it. In a modular build that's the `form/input-textarea` partial.
- An empty field is as tall as its placeholder, so a long placeholder can make it taller.
- An inline `style.height` stops it growing, and an inline `minHeight` or `maxHeight` replaces the bound it sets. Use `minRows` and `maxRows` instead.
- Where it measures, a value set on the element rather than through `value` (`ref.current.value = …`) resizes it at the next `input` event.

---

### Horizontal

Use `horizontal` to render the label to the left of the textarea.

```tsx live
<TextArea
  horizontal
  label="Question"
  placeholder="Explain how we can help you"
  rows={4}
/>
```

---

### Context-Aware Rendering

The `TextArea` component is context-aware: it detects whether it is already inside a `Field` or `Control` and adjusts its rendering accordingly. You can use it standalone with a `label` prop (it wraps itself in Field+Control), inside a `Field` (it skips its own Field), or inside both `Field` and `Control` (it renders only the raw textarea).

#### Default (with label)

```tsx live
<TextArea label="Message" placeholder="Enter your message" />
```

---

#### With Field Wrapper

A labeled `Field` that holds the TextArea directly names it with no extra wiring. In a horizontal form the label sits on the outer `Field` and the TextArea in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="Message" labelProps={{ htmlFor: 'message-field' }}>
      <Field.Body>
        <Field>
          <TextArea id="message-field" placeholder="Enter your message" />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Message"
      labelProps={{ htmlFor: 'message-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control>
            <TextArea
              id="message-field-control"
              placeholder="Enter your message"
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control`, `TextArea` renders no `Control` of its own, so the props it would hand one, such as `isLoading`, `controlSize` and `controlClassName`, do nothing there and warn in development. Set them on that `Control` instead.

Inside a `Control` with no `Field` around it, `TextArea` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the text, validates it with a schema, and shows the field's error as the text area's `color` and `message`.

Send this one with only a word or two in it.

```tsx live
import { z } from 'zod';

function Feedback() {
  const schema = z.object({
    feedback: z
      .string()
      .min(10, 'Tell us a little more')
      .max(280, 'Keep it under 280 characters'),
  });
  const form = useForm({ schema, defaultValues: { feedback: '' } });
  const [sent, setSent] = useState(false);

  return (
    <Form form={form} aria-label="Feedback" onSubmit={() => setSent(true)}>
      <TextArea
        bind={form.field('feedback')}
        label="Feedback"
        message="Up to 280 characters"
        rows={4}
      />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && 'Thanks, we got it.'}
      </Paragraph>
    </Form>
  );
}
```

#### A Count as Help Text

The form holds the text, so `form.watch` can read it for a count. Your `message` shows while
there's no error, and the error takes its place.

```tsx live
import { z } from 'zod';

function Bio() {
  const schema = z.object({
    bio: z.string().max(80, 'Keep it to 80 characters'),
  });
  const form = useForm({
    schema,
    defaultValues: { bio: '' },
    mode: 'onChange',
  });
  const length = form.watch('bio').length;

  return (
    <Form form={form} aria-label="Profile" onSubmit={() => {}}>
      <TextArea
        bind={form.field('bio')}
        label="Bio"
        message={`${length} of 80`}
        hasAutoSize
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### Trimming and Empty Text

The form holds the text as typed. Trimming it, or reading an empty box as "no value", is the
schema's job, so the rule lives in one place:

```tsx
const schema = z.object({
  // Trimmed, and `undefined` when nothing is left.
  note: z
    .string()
    .trim()
    .transform(text => text || undefined),
});
```

---

## Accessibility

- Always provide a label. TextArea's `label` prop is automatically associated with the `<textarea>` (`htmlFor` plus a generated `id`, or your own `id` if you pass one).
- When composing with `Field` instead, the `Field`'s own `label` associates with the textarea automatically when the textarea sits directly in that labeled `Field` and has no `id` of its own. A nested unlabeled `Field` (as in horizontal multi-field layouts) starts its own scope. With an `id` of your own, or across a nested `Field`, the label names the textarea only when you pass that `id` as `labelProps={{ htmlFor }}`.
- Use the `rows` prop to set an appropriate height for your content.
- A `hasAutoSize` textarea is still the one `<textarea>`, so its label and description stay as they are, and past `maxRows` it scrolls as any textarea does. It has no resize handle, so keep `maxRows` modest: a tall field can outgrow the screen when the page is zoomed in.
- **Help text:** the `message` describes the textarea through `aria-describedby`, after any ids you pass there, so a screen reader reads it when the textarea takes focus.
- **Errors:** with a `message`, `color="danger"` marks the textarea `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. A red `color` alone says nothing to a screen reader, so put the error in the `message`.
- A `readOnly` textarea shows Bulma's focus ring, in its own focus color, while it's focused or has `isFocused`, as one you can type in does.
- In forced colors (Windows' contrast themes), a focused `readOnly` textarea draws an outline in Bulma's focus style and width, painted in a system color. With `readOnly`, `isFocused` draws it too.

---

## Related Components

- [`Control`](./control.md): For loading.
- [`Field`](./field.md): For field grouping and labels.

---

## Additional Resources

- [Bulma Textarea Documentation](https://bulma.io/documentation/form/textarea/)
- [Storybook: TextArea Stories](https://bestax.io/storybook/?path=/story/form-textarea--default)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default                                           | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`            | `React.ReactNode`                                                                                                                  | —                                                 | Field label. Automatically associated with the textarea via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —                                                 | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —                                                 | Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key — even `undefined` — overrides the automatic association and no id is generated.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `horizontal`       | `boolean`                                                                                                                          | `false`                                           | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isLoading`        | `boolean`                                                                                                                          | `false`                                           | Shows a loading spinner on the `Control` it renders. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded). The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in its `message` as well, such as `message="Loading…"`, which describes the textarea, so a screen reader reads it when the field takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `controlSize`      | `'small'` \| `'medium'` \| `'large'`                                                                                               | —                                                 | Control size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `message`          | `React.ReactNode`                                                                                                                  | —                                                 | Help or validation text under the textarea. It describes the textarea through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the textarea is also marked `aria-invalid`. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —                                                 | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `fieldClassName`   | `string`                                                                                                                           | —                                                 | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `controlClassName` | `string`                                                                                                                           | —                                                 | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `bind`             | `FieldBinding<string \| null \| undefined>`                                                                                        | —                                                 | Ties the text area to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the text, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —                                                 | Bulma color modifier for the textarea.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —                                                 | Size modifier for the textarea.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isRounded`        | `boolean`                                                                                                                          | `false`                                           | Adds the `is-rounded` class to the `<textarea>`. Bulma styles it on `.input` only, so the textarea's corners don't change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `isStatic`         | `boolean`                                                                                                                          | `false`                                           | Adds the `is-static` class to the `<textarea>`. Bulma styles it on `.input` only, so the textarea keeps its border, background and padding.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isHovered`        | `boolean`                                                                                                                          | `false`                                           | Applies hovered state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `isFocused`        | `boolean`                                                                                                                          | `false`                                           | Applies focused state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `isActive`         | `boolean`                                                                                                                          | `false`                                           | Applies Bulma's is-active modifier.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `hasFixedSize`     | `boolean`                                                                                                                          | `false`                                           | Fixed textarea size (no resize).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `hasAutoSize`      | `boolean`                                                                                                                          | `false`                                           | Grows the textarea with its content, from `minRows` up to `maxRows`, and then scrolls. Adds the `has-auto-size` class, which bestax's CSS sizes with `field-sizing: content` and gives no resize handle. In a browser without `field-sizing` it measures the text as it changes instead. The bounds come from bestax's CSS: with Bulma's stylesheet alone the field still grows, but `rows`, `minRows` and `maxRows` don't reliably bound it. They're written in the `lh` unit, so in a browser without it (Chrome before 109, Firefox before 120, Safari before 16.4) they set no bound either. An empty field is as tall as its placeholder, so a long placeholder can make it taller. An inline `style.height` or `blockSize` stops it growing, and an inline `minHeight` or `maxHeight` (or `minBlockSize` or `maxBlockSize`) replaces the bound it sets. Where it measures, a value set on the element rather than through `value` (`ref.current.value = …`) resizes it at the next `input` event. |
| `minRows`          | `number`                                                                                                                           | `rows, or else 8em (Bulma's textarea min height)` | The fewest lines a `hasAutoSize` textarea shows. Does nothing without `hasAutoSize`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `maxRows`          | `number`                                                                                                                           | `40em (Bulma's textarea max height)`              | The most lines a `hasAutoSize` textarea grows to before it scrolls. One below `minRows` is raised to it. Does nothing without `hasAutoSize`. With no resize handle, a tall field can outgrow the screen when the page is zoomed in, so keep it modest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `className`        | `string`                                                                                                                           | —                                                 | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disabled`         | `boolean`                                                                                                                          | `false`                                           | Disables the textarea.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `readOnly`         | `boolean`                                                                                                                          | `false`                                           | Read-only textarea.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `rows`             | `number`                                                                                                                           | —                                                 | Number of visible text lines. With `hasAutoSize`, the fewest lines when `minRows` isn't set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `ref`              | `React.Ref<HTMLTextAreaElement>`                                                                                                   | —                                                 | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `...`              | All standard `<textarea>` attributes and Bulma helper props                                                                        | —                                                 | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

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

`TextArea` registers these variables on its own `.textarea` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                               | Sass Variable                       | Default                                                                                                                  |
| ------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-textarea-padding`                 | `$textarea-padding`                 | `var(--bulma-control-padding-horizontal)`                                                                                |
| `--bulma-textarea-max-height`              | `$textarea-max-height`              | `40em`                                                                                                                   |
| `--bulma-textarea-min-height`              | `$textarea-min-height`              | `8em`                                                                                                                    |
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
