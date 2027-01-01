---
title: PasswordInput
sidebar_label: PasswordInput
description: The `PasswordInput` component is a password field with a button inside it that shows what was typed.
---

# PasswordInput

## Overview

<!-- bestax:generated overview -->

The `PasswordInput` component is a password field with a button inside it that shows what was typed.

<!-- /bestax:generated overview -->

Reach for it on a sign-in form, a sign-up or change-password form, or a field for an API secret, a Wi-Fi key or anything else people type blind. Seeing what you typed helps anyone who has trouble typing accurately, and WCAG's [Accessible Authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) and NIST's [SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) both point to it.

The button sits inside the field at its right edge, where the date pickers' launcher sits on a left-to-right page. By default it's an eye named "Show password" that reports whether it's on; `variant="text"` makes it the words "Show" and "Hide". The field also asks the browser for the right things: `autocomplete="current-password"`, no spellcheck, no autocorrect and no automatic capitals, and it hides the password again when its form submits.

:::info
Bulma's control icons take no clicks, so `PasswordInput` brings a few lines of its own styles, in `bestax.css` and its variants, or in `extras.css` next to your own Bulma.
:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { PasswordInput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Give it a `label`. Type, then press the eye: the password shows, and focus and the caret stay in the field, so you can carry on typing where you were.

```tsx live
<PasswordInput label="Password" />
```

### In a Form

Leave it uncontrolled, with a `name`, and read it with `FormData` when the form submits. An uncontrolled field never writes what's typed into its `value` attribute; a controlled one carries its value there, as React writes it for any controlled input, where a stylesheet on the page could read it. When the form submits, the field goes back to a password field before your submit handler runs, so the browser doesn't keep the password among the text it suggests for other fields.

```tsx live
function SignIn() {
  const [sent, setSent] = useState('');

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent(String(data.get('password')));
      }}
    >
      <Input label="Email" type="email" name="email" autoComplete="email" />
      <PasswordInput label="Password" name="password" />
      <Button type="submit" color="primary">
        Sign in
      </Button>
      {sent && (
        <Paragraph mt="3">
          Sent a password {sent.length} characters long.
        </Paragraph>
      )}
    </form>
  );
}
```

That holds whether the form submits from a button, from Enter in a field, or from a `requestSubmit()` in an event handler. It doesn't hold for a form submitted while React is rendering or committing, which includes your `useEffect` and `useLayoutEffect` callbacks: an auto-submit after a state change, say. React can't render the hide there, so the form reads the field as it was and the password hides just after. Submit from an event handler instead, or hide the password first and submit once it has rendered.

### New Passwords

On a sign-up or change-password form, pass `autoComplete="new-password"`, which tells a password manager to offer one it makes up rather than one it saved. Say what you ask of the password in the `message`.

```tsx live
<PasswordInput
  label="New password"
  autoComplete="new-password"
  message="At least 15 characters."
/>
```

### Show and Hide as Words

`variant="text"` draws the button as the word "Show", and "Hide" while the password shows, for anyone who doesn't read the eye. Its name follows the word, "Show password" then "Hide password", so a voice control user can say what they see.

```tsx live
<PasswordInput label="Password" variant="text" />
```

### Translating

`labels` holds the button's names and words. With the `icon` variant only `showPassword` is used. With `text`, each name has to contain its word, and a development warning says so when one doesn't. A longer word than "Show" or "Hide" may want more room, through `--bulma-password-input-toggle-text-width`.

```tsx live
<PasswordInput
  label="Contraseña"
  variant="text"
  labels={{
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
    show: 'Mostrar',
    hide: 'Ocultar',
  }}
/>
```

### Showing Two Fields Together

`visible`, with `onVisibleChange`, holds the state yourself. One button then shows the current and the new password together.

```tsx live
function ChangePassword() {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <PasswordInput
        label="Current password"
        visible={visible}
        onVisibleChange={setVisible}
      />
      <PasswordInput
        label="New password"
        autoComplete="new-password"
        visible={visible}
        onVisibleChange={setVisible}
      />
    </>
  );
}
```

`onVisibleChange` is called with `false` when the form submits or resets, or the page is left, which it also is on the way into the browser's back-forward cache, so held state follows those too. Apply that `false` and the field is a password field by the time the form reads it, since React renders the change at once, your own state update included. Keep `visible` true and the field stays shown.

### Sizes, Colors and a Left Icon

`size`, `color` and `isRounded` style the input as they do on [`Input`](./input.md), and the button grows with the size. Helper props, `className` and `style` go on the container that holds the input and the button, so a margin or a width moves and sizes the two together. The background and text helpers go on the input instead, since Bulma's `.input` sets its own background and font. A left icon works as it does on `Input`; the right edge is the button's, so there's no right icon.

```tsx live
<>
  <PasswordInput label="Small" size="small" />
  <PasswordInput label="Medium, as words" size="medium" variant="text" />
  <PasswordInput
    label="With an icon"
    iconLeftName="lock"
    isRounded
    color="danger"
    message="That password isn't right."
    messageColor="danger"
  />
</>
```

### Disabled and Loading

Disabled, by its own `disabled` or a disabled [`Fieldset`](./fieldset.md), the button is disabled with the field. While `isLoading` draws the spinner, it takes the button's place, and the field hides a shown password until the button is back. A screen reader doesn't hear the spinner, so say what's happening in the `message` as well.

```tsx live
<>
  <PasswordInput label="Disabled" disabled defaultValue="hunter2" />
  <PasswordInput label="Checking" isLoading message="Checking…" />
</>
```

### Strength Recipe

`PasswordInput` doesn't score passwords. Scoring belongs to your app or your server, which can check a password against lists of breached and common ones, as NIST asks; character-class rules ("one number, one symbol") are what it asks you not to require. The example reads the field in `onChange` and passes it no `value`, so it stays uncontrolled. Once you have a score, say it in words in the `message`, so it doesn't rest on color. The `message` describes the input, so a screen reader reads the words with the field. A bar beside the words is a meter, a level in a range, so it's a native `<meter>`; [`Progress`](../elements/progress.md) is a `<progress>`, which reports how far along a task is. The words already say the level, so the bar is hidden from assistive tech, which would otherwise read its number into the field's description too.

```tsx live
function StrengthRecipe() {
  const [password, setPassword] = useState('');
  // Your app or server scores the password; this demo counts its length.
  const score = Math.min(4, Math.floor(password.length / 4));
  const words = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['danger', 'danger', 'warning', 'info', 'success'] as const;

  return (
    <PasswordInput
      label="New password"
      autoComplete="new-password"
      onChange={event => setPassword(event.target.value)}
      messageColor={password ? colors[score] : undefined}
      message={
        <>
          <meter
            min={0}
            max={4}
            low={2}
            high={3}
            optimum={4}
            value={score}
            aria-hidden="true"
          />{' '}
          Strength: {password ? words[score] : 'none yet'}
        </>
      }
    />
  );
}
```

### Right to Left

The button stays at the physical right in a right-to-left page, as Bulma's right icon does, so there it sits where the text starts. The date and time pickers' launcher moves to the end of the line instead. Moving this button with them is a separate change.

```tsx live
<LocaleProvider locale="ar" dir="rtl">
  <PasswordInput label="كلمة المرور" />
</LocaleProvider>
```

### Without the Field

`PasswordInputBase` is the input and its button with no `Field` or `Control` around it, for composing your own. Inside a labeled `Field` it's named by the label as `InputBase` is.

```tsx live
<Field label="API secret">
  <Control>
    <PasswordInputBase />
  </Control>
</Field>
```

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the password, validates it with a schema, and shows the field's error as the input's `color` and `message`.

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
      <Input
        bind={form.field('email')}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <PasswordInput
        bind={form.field('password')}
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

#### Confirming a Password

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
      <PasswordInput
        bind={form.field('password')}
        label="New password"
        message="At least 8 characters"
        autoComplete="new-password"
      />
      <PasswordInput
        bind={form.field('confirm')}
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

#### Show and Hide as Words

Every `PasswordInput` prop passes through, `variant` and `labels` included.

```tsx live
function Words() {
  const form = useForm({ defaultValues: { password: '' } });

  return (
    <Form form={form} aria-label="Password" onSubmit={() => {}}>
      <PasswordInput
        bind={form.field('password', {
          rules: { required: 'Enter your password' },
        })}
        label="Password"
        variant="text"
        autoComplete="current-password"
      />
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}
```

---

## Accessibility

- **The input** is a password field named by its `label`, and a text field while the password shows. Switching keeps its value and the selection.
- **The icon button** is a toggle button: it's named "Show password" in both states, and `aria-pressed` says whether the password shows, so a screen reader hears "Show password, toggle button, pressed". The eye takes a line through it while the password shows, and the glyphs are hidden from assistive tech.
- **The text button** changes its words, so its name changes with them, "Show password" then "Hide password", and it has no `aria-pressed`, as the [APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) asks of a toggle whose label changes. Each name contains the word on the button ([Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)).
- **Keyboard:** the button is a native `<button type="button">` in the tab order, right after the input, and Enter or Space toggles it and leaves focus on it. It never submits the form.
- **Pointer:** a press on the button leaves focus, and the caret, in the input.
- **No announcement of its own:** the button's state or its name says whether the password shows, so there's no live region repeating it.
- **Password managers and paste** work as on any password field, and `autocomplete` tells them what the field is for ([Identify Input Purpose](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html)). `spellcheck="false"` keeps a browser's spellcheck from reading the password once it shows.
- **The `value` attribute:** a controlled field carries its value in its `value` attribute, as React writes it for any controlled input, where a CSS attribute selector can read it. An uncontrolled one, read with `FormData`, never puts what's typed there.
- **Edge's own reveal button** is hidden on this input, so there's one eye, not two.
- **Focus** shows as an outline around the button. A focused `readOnly` field shows Bulma's focus ring, as one you can type in does. **Forced colors:** the glyph and the words take the system's button text color, and a disabled button its gray. A focused `readOnly` field draws an outline in Bulma's focus style and width, painted in a system color.
- **Strings** come from `labels`, with English defaults.
- **Help text:** the `message` describes the input through `aria-describedby`, after any ids you pass there, so a screen reader reads a rule such as "At least 15 characters" when the field takes focus.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. A red `color` alone says nothing to a screen reader, so put the error in the `message`.

---

## Related Components

- [`Input`](./input.md): A text field of any other kind, which `PasswordInput` builds on.
- [`PinInput`](./pininput.md): A short one-time code or PIN, with `isMasked` to hide it.
- [`Fieldset`](./fieldset.md): A disabled section of a form, which disables the field and its button.
- [`Field`](./field.md): The label and help text around the field.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: PasswordInput Stories](https://bestax.io/storybook/?path=/story/form-passwordinput--default)
- [WAI-ARIA Authoring Practices: Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
- [MDN: The autocomplete attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete)
- [GOV.UK Design System: Password input](https://design-system.service.gov.uk/components/password-input/)
- [Bulma: Input](https://bulma.io/documentation/form/input/)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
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
| `message`          | `React.ReactNode`                                                                                                                  | —                    | Help or validation text under the input. It describes the input through `aria-describedby`, after any ids you pass there. With `color="danger"`, or `messageColor="danger"` and no `color`, it's an error, so the input is also marked `aria-invalid`. Pass `aria-invalid={false}` for a red field that isn't invalid.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —                    | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `fieldClassName`   | `string`                                                                                                                           | —                    | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `controlClassName` | `string`                                                                                                                           | —                    | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `bind`             | `FieldBinding<string \| null \| undefined>`                                                                                        | —                    | Ties the input to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the password, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                        |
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
| `disabled`         | `boolean`                                                                                                                          | `false`              | Disabled input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `readOnly`         | `boolean`                                                                                                                          | `false`              | Read-only input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `autoComplete`     | `string`                                                                                                                           | `"current-password"` | Tells the browser and password managers this is an existing password. Pass `"new-password"` where the user makes one up, on a sign-up or change-password form.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `spellCheck`       | `boolean`                                                                                                                          | `false`              | Off, so a browser's spellcheck never sees the password once it shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `autoCorrect`      | `string`                                                                                                                           | `"off"`              | Off, so a phone's keyboard doesn't change what's typed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `autoCapitalize`   | `string`                                                                                                                           | `"none"`             | Off, so a phone's keyboard doesn't capitalize the first letter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `value`            | `string`                                                                                                                           | —                    | The password, controlled. React writes a controlled input's value into its `value` attribute, as it does on any input, so the password sits in the page's markup. Uncontrolled, read with `FormData`, the field never puts what's typed there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ref`              | `React.Ref<HTMLInputElement>`                                                                                                      | —                    | Ref forwarded to the `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onFocus`          | `React.FocusEventHandler<HTMLInputElement>`                                                                                        | —                    | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field and its show/hide button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onBlur`           | `React.FocusEventHandler<HTMLInputElement>`                                                                                        | —                    | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field and its show/hide button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —                    | Helper props go on the `.password-input-container` `<div>`, with `className` and `style`, so they move and size the field and its toggle together, except that the background and text helpers go on the `<input>`, since Bulma's `.input` sets its own background and font. The other attributes go on the `<input>` too. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                  |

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

`PasswordInput` registers these variables on its own `.password-input-container` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                                     | Sass Variable                             | Default                                                                                                                  |
| ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--bulma-password-input-toggle-width`            | `$password-input-toggle-width`            | `2.5em`                                                                                                                  |
| `--bulma-password-input-toggle-text-width`       | `$password-input-toggle-text-width`       | `4.5em`                                                                                                                  |
| `--bulma-password-input-toggle-color`            | `$password-input-toggle-color`            | `var(--bulma-text)`                                                                                                      |
| `--bulma-password-input-toggle-hover-color`      | `$password-input-toggle-hover-color`      | `var(--bulma-text-strong)`                                                                                               |
| `--bulma-password-input-toggle-disabled-opacity` | `$password-input-toggle-disabled-opacity` | `0.5`                                                                                                                    |
| `--bulma-input-h` ‡                              | `$input-h`                                | `var(--bulma-scheme-h)`                                                                                                  |
| `--bulma-input-s` ‡                              | `$input-s`                                | `var(--bulma-scheme-s)`                                                                                                  |
| `--bulma-input-l` ‡                              | `$input-l`                                | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-border-style` ‡                   | `$input-border-style`                     | `solid`                                                                                                                  |
| `--bulma-input-border-width` ‡                   | `$input-border-width`                     | `var(--bulma-control-border-width)`                                                                                      |
| `--bulma-input-border-l` ‡                       | `$input-border-l`                         | `var(--bulma-border-l)`                                                                                                  |
| `--bulma-input-border-l-delta` ‡                 | `$input-border-l-delta`                   | `0%`                                                                                                                     |
| `--bulma-input-border-color` ‡                   | `$input-border-color`                     | `hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-border-l) + var(--bulma-input-border-l-delta)))` |
| `--bulma-input-hover-border-l-delta` ‡           | `$input-hover-border-l-delta`             | `var(--bulma-hover-border-l-delta)`                                                                                      |
| `--bulma-input-active-border-l-delta` ‡          | `$input-active-border-l-delta`            | `var(--bulma-active-border-l-delta)`                                                                                     |
| `--bulma-input-focus-h` ‡                        | `$input-focus-h`                          | `var(--bulma-focus-h)`                                                                                                   |
| `--bulma-input-focus-s` ‡                        | `$input-focus-s`                          | `var(--bulma-focus-s)`                                                                                                   |
| `--bulma-input-focus-l` ‡                        | `$input-focus-l`                          | `var(--bulma-focus-l)`                                                                                                   |
| `--bulma-input-focus-shadow-size` ‡              | `$input-focus-shadow-size`                | `var(--bulma-focus-shadow-size)`                                                                                         |
| `--bulma-input-focus-shadow-alpha` ‡             | `$input-focus-shadow-alpha`               | `var(--bulma-focus-shadow-alpha)`                                                                                        |
| `--bulma-input-color-l` ‡                        | `$input-color-l`                          | `var(--bulma-text-strong-l)`                                                                                             |
| `--bulma-input-background-l` ‡                   | `$input-background-l`                     | `var(--bulma-scheme-main-l)`                                                                                             |
| `--bulma-input-background-l-delta` ‡             | `$input-background-l-delta`               | `0%`                                                                                                                     |
| `--bulma-input-height` ‡                         | `$input-height`                           | `var(--bulma-control-height)`                                                                                            |
| `--bulma-input-shadow` ‡                         | `$input-shadow`                           | `inset 0 0.0625em 0.125em hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.05)`        |
| `--bulma-input-placeholder-color` ‡              | `$input-placeholder-color`                | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-strong-l), 0.3)`                                        |
| `--bulma-input-disabled-color` ‡                 | `$input-disabled-color`                   | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-disabled-background-color` ‡      | `$input-disabled-background-color`        | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-border-color` ‡          | `$input-disabled-border-color`            | `var(--bulma-background)`                                                                                                |
| `--bulma-input-disabled-placeholder-color` ‡     | `$input-disabled-placeholder-color`       | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-weak-l), 0.3)`                                          |
| `--bulma-input-arrow` ‡                          | `$input-arrow`                            | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-icon-color` ‡                     | `$input-icon-color`                       | `var(--bulma-text-light)`                                                                                                |
| `--bulma-input-icon-hover-color` ‡               | `$input-icon-hover-color`                 | `var(--bulma-text-weak)`                                                                                                 |
| `--bulma-input-icon-focus-color` ‡               | `$input-icon-focus-color`                 | `var(--bulma-link)`                                                                                                      |
| `--bulma-input-radius` ‡                         | `$input-radius`                           | `var(--bulma-radius)`                                                                                                    |

‡ declared on a constituent element: values set via `className`, the `style` prop, or an ancestor are only inherited and lose — target the declaring element in your CSS.

<!-- /bestax:generated cssvars -->
