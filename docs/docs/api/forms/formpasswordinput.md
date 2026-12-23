---
title: FormPasswordInput
sidebar_label: FormPasswordInput
sidebar_position: 12
description: "The `FormPasswordInput` component is a `PasswordInput` bound to a field of a form: it shows the field's value behind its show and hide toggle, reports each change and blur to the form, and shows the field's error as its own `color` and `message`."
keywords:
  - password
  - sign in
  - confirm password
  - validation
  - React Hook Form
---

# FormPasswordInput

## Overview

<!-- bestax:generated overview -->

The `FormPasswordInput` component is a `PasswordInput` bound to a field of a form: it shows the field's value behind its show and hide toggle, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`PasswordInput`](../form/passwordinput.md)
with the wiring done. It takes every prop `PasswordInput` takes except `value` and
`defaultValue`, which the form holds now, and `name` says which field of the form it is.

The form holds the value, so the input is a controlled one, and React writes a controlled
input's value into its `value` attribute. The password sits in the page's markup while the field
holds it, as it does for a `PasswordInput` you pass a `value`. Reset the form once the password
is sent if the page stays up.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormPasswordInput } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

A sign-in form. Set `autoComplete` as you would on any password field, so a password manager
fills it.

```tsx live
import { z } from 'zod';

function SignIn() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    password: z.string().min(1, 'Enter your password'),
  });
  const form = useForm({ schema, defaultValues: { email: '', password: '' } });
  const [who, setWho] = useState('');

  return (
    <Form
      form={form}
      aria-label="Sign in"
      onSubmit={values => setWho(values.email)}
    >
      <FormInput name="email" label="Email" type="email" autoComplete="email" />
      <FormPasswordInput
        name="password"
        label="Password"
        autoComplete="current-password"
      />
      <FormSubmit>Sign in</FormSubmit>
      <Paragraph mt="3" role="status">
        {who && `Signed in as ${who}.`}
      </Paragraph>
    </Form>
  );
}
```

### Confirming a Password

A rule that reads two fields goes on the schema's object, with `refine`. `path` names the field
the error shows on.

```tsx live
import { z } from 'zod';

function NewPassword() {
  const schema = z
    .object({
      password: z.string().min(8, 'Use at least 8 characters'),
      confirm: z.string().min(1, 'Type the password again'),
    })
    .refine(values => values.password === values.confirm, {
      message: "The passwords don't match",
      path: ['confirm'],
    });
  const form = useForm({
    schema,
    defaultValues: { password: '', confirm: '' },
  });
  const [saved, setSaved] = useState(false);

  return (
    <Form form={form} aria-label="New password" onSubmit={() => setSaved(true)}>
      <FormPasswordInput
        name="password"
        label="New password"
        message="At least 8 characters"
        autoComplete="new-password"
      />
      <FormPasswordInput
        name="confirm"
        label="Confirm password"
        autoComplete="new-password"
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && 'Password saved.'}
      </Paragraph>
    </Form>
  );
}
```

### Show and Hide as Words

Every `PasswordInput` prop passes through, `variant` and `labels` included.

```tsx live
function Words() {
  const form = useForm({ defaultValues: { password: '' } });

  return (
    <Form form={form} aria-label="Password" onSubmit={() => {}}>
      <FormPasswordInput
        name="password"
        label="Password"
        variant="text"
        autoComplete="current-password"
        rules={{ required: 'Enter your password' }}
      />
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the input's description.** `PasswordInput` ties its `message` to the `<input>`
  with `aria-describedby`, so a screen reader reads the error after the label when the input
  takes focus, which is where a failed submit puts it.
- **`aria-invalid` is set on the input while the field has an error,** not on the toggle, which
  keeps its own name and pressed state.
- **Set `autoComplete`,** `current-password` to sign in and `new-password` to choose one, so
  password managers and browsers fill and offer the right thing.
- **Say a password's rules before the error does,** in the `message`, so nobody has to fail once
  to learn them.
- Everything on the [`PasswordInput` page](../form/passwordinput.md#accessibility) applies.

---

## Related Components

- [`PasswordInput`](../form/passwordinput.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormInput`](./forminput.md): A bound text input, for the email beside it.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormPasswordInput Stories](https://bestax.io/storybook/?path=/story/forms-formpasswordinput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [zod: Refinements](https://zod.dev/api#refinements)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                                                                          | —                    | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                                                   | —                    | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                                            | —                    | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                                                                                             |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                                                              | —                    | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `shouldUnregister` | `boolean`                                                                                                                          | `false`              | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `disabled`         | `boolean`                                                                                                                          | `false`              | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                                                                                           |
| `label`            | `React.ReactNode`                                                                                                                  | —                    | Field label. Automatically associated with the input via `htmlFor`, using your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —                    | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —                    | Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key, even `undefined`, overrides the automatic association and no id is generated.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `horizontal`       | `boolean`                                                                                                                          | `false`              | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `iconLeft`         | `IconProps` \| `React.ReactNode`                                                                                                   | —                    | Icon props for the left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `iconLeftName`     | `string`                                                                                                                           | —                    | Shortcut for the left icon's name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `iconLeftSize`     | `'small'` \| `'medium'` \| `'large'`                                                                                               | —                    | Shortcut for the left icon's size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `hasIconsLeft`     | `boolean`                                                                                                                          | `false`              | Force the left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isLoading`        | `boolean`                                                                                                                          | `false`              | Shows a loading spinner on the `Control` it renders, at the edge the toggle uses, so the toggle isn't drawn meanwhile, and a shown password is hidden until it's back. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`, which hides the toggle too. The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in its `message` as well, such as `message="Loading…"`, which describes the input, so a screen reader reads it when the field takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element. |
| `isExpanded`       | `boolean`                                                                                                                          | `false`              | Expand the control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `controlSize`      | `'small'` \| `'medium'` \| `'large'`                                                                                               | —                    | Control size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `message`          | `React.ReactNode`                                                                                                                  | —                    | Help or validation text under the input. It describes the input through `aria-describedby`, after any ids you pass there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —                    | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `fieldClassName`   | `string`                                                                                                                           | —                    | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `controlClassName` | `string`                                                                                                                           | —                    | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `visible`          | `boolean`                                                                                                                          | —                    | Whether the password shows, when you hold the state. Setting it makes the visibility controlled: the toggle only calls `onVisibleChange`, and so does hiding again on its own. Apply that `false` and the field is a password field by the time the form reads it; keep `visible` true and the field stays shown.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `defaultVisible`   | `boolean`                                                                                                                          | `false`              | Whether the password shows at first, when the input holds its own state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onVisibleChange`  | `(visible: boolean) => void`                                                                                                       | —                    | Called with the new visibility on each toggle, and with `false` when the form submits or resets, or the page is left, which it also is on the way into the back-forward cache. React renders those hides at once, a state update you make here included, so the form reads a password field. One that fires while React is rendering or committing, which includes your `useEffect` and `useLayoutEffect` callbacks, such as a `requestSubmit()` from an effect, can't render there, and lands just after the form is read: hide the password first, or submit from an event handler.                                                                                                                                                         |
| `variant`          | `'icon'` \| `'text'`                                                                                                               | `'icon'`             | How the toggle draws itself: an eye icon with a fixed name and `aria-pressed`, or the words "Show" and "Hide" with a name that follows them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labels`           | `{ showPassword?: string; hidePassword?: string; show?: string; hide?: string }`                                                   | —                    | Translations for the toggle.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —                    | Bulma color modifier for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —                    | Size modifier for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `isRounded`        | `boolean`                                                                                                                          | `false`              | Rounded input corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isStatic`         | `boolean`                                                                                                                          | `false`              | Styles the input as static text. It stays editable; add `readOnly` to stop edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isHovered`        | `boolean`                                                                                                                          | `false`              | Applies hovered state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isFocused`        | `boolean`                                                                                                                          | `false`              | Applies focused state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `className`        | `string`                                                                                                                           | —                    | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `readOnly`         | `boolean`                                                                                                                          | `false`              | Read-only input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `autoComplete`     | `string`                                                                                                                           | `"current-password"` | Tells the browser and password managers this is an existing password. Pass `"new-password"` where the user makes one up, on a sign-up or change-password form.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `spellCheck`       | `boolean`                                                                                                                          | `false`              | Off, so a browser's spellcheck never sees the password once it shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `autoCorrect`      | `string`                                                                                                                           | `"off"`              | Off, so a phone's keyboard doesn't change what's typed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `autoCapitalize`   | `string`                                                                                                                           | `"none"`             | Off, so a phone's keyboard doesn't capitalize the first letter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `ref`              | `React.Ref<HTMLInputElement>`                                                                                                      | —                    | Ref forwarded to the `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onFocus`          | `React.FocusEventHandler<HTMLInputElement>`                                                                                        | —                    | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field and its show/hide button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onBlur`           | `React.FocusEventHandler<HTMLInputElement>`                                                                                        | —                    | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field and its show/hide button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —                    | Helper props go on the `.password-input-container` `<div>`, with `className` and `style`, so they move and size the field and its toggle together, except that the background and text helpers go on the `<input>`, since Bulma's `.input` sets its own background and font. The other attributes go on the `<input>` too. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                  |

<!-- /bestax:generated props -->
