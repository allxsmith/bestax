---
title: FormSubmit
sidebar_label: FormSubmit
sidebar_position: 3
description: The `FormSubmit` component is a `Button` that submits its form and shows as loading while the form submits.
keywords:
  - submit button
  - loading
  - form
---

# FormSubmit

## Overview

<!-- bestax:generated overview -->

The `FormSubmit` component is a `Button` that submits its form and shows as loading while the form submits.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`. It's a [`Button`](../elements/button.md) with
`type="submit"`, and `isLoading` while the form's `formState.isSubmitting` is true, which is while
the promise `onSubmit` returned is pending. It takes every `Button` prop except `as` and `type`,
since it's always a submit button.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormSubmit } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Inside a `Form` it needs nothing but its text. This form takes a second to save, and the button
loads meanwhile.

```tsx live
function Rename() {
  const form = useForm({ defaultValues: { title: 'Quarterly report' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Rename"
      onSubmit={async values => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        setSaved(`Saved as ${values.title}`);
      }}
    >
      <FormField
        name="title"
        render={({ field }) => <Input label="Title" {...field} />}
      />
      <FormSubmit color="primary">Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}
```

### Button Props

Color, size, the light and outlined looks and the helper props are `Button`'s.

```tsx live
function Looks() {
  const form = useForm({ defaultValues: {} });

  return (
    <Form form={form} aria-label="Looks" onSubmit={() => {}}>
      <Buttons>
        <FormSubmit color="primary">Save</FormSubmit>
        <FormSubmit color="link" isOutlined>
          Save and close
        </FormSubmit>
        <FormSubmit color="success" isRounded size="small">
          Publish
        </FormSubmit>
      </Buttons>
    </Form>
  );
}
```

### Outside the Form

A submit button that sits outside its `<form>`, such as in a modal's footer, needs two things: the
form's `control`, to know when it's submitting, and the `<form>`'s id as its `form` attribute, to
submit it.

```tsx live
function Detached() {
  const form = useForm({ defaultValues: { note: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Box>
      <Form
        form={form}
        id="note-form"
        aria-label="Note"
        onSubmit={values => setSaved(`Saved: ${values.note}`)}
      >
        <FormField
          name="note"
          render={({ field }) => <Input label="Note" {...field} />}
        />
      </Form>
      <FormSubmit control={form.control} form="note-form" color="primary">
        Save note
      </FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Box>
  );
}
```

### A Wait of Your Own

`isLoading` adds to the form's own state rather than replacing it: the button is loading while
the form submits, and also whenever you say so, such as while the form's values load.

```tsx
<FormSubmit isLoading={isLoadingProfile}>Save</FormSubmit>
```

---

## Accessibility

- **It's a native submit button,** so Enter and Space press it, and Enter in any field of the form
  submits through it.
- **While the form submits** it carries `aria-busy` and `aria-disabled`, as a loading
  [`Button`](../elements/button.md#accessibility) does, and a click on it is dropped, so the form
  isn't sent twice. It isn't `disabled`, so it keeps focus, and a screen reader user isn't dropped
  to the top of the page mid-submit.
- **Say what happened when it's done.** The button going back to normal isn't announced. Put the
  result in a `role="status"` element, or an error in a `role="alert"` one, as the examples do.
- **Keep the button's text the same while it loads,** so its name doesn't change under a screen
  reader.

---

## Related Components

- [`Form`](./form.md): The form it submits.
- [`Button`](../elements/button.md): The button it renders, with every prop it takes.
- [`useForm`](./useform.md): Holds the form's state, `isSubmitting` included.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: FormSubmit Stories](https://bestax.io/storybook/?path=/story/forms-formsubmit--default)
- [React Hook Form: `formState`](https://react-hook-form.com/docs/useform/formstate)
- [Bulma: Button](https://bulma.io/documentation/elements/button/)

---

## Props

<!-- bestax:generated props -->

| Prop          | Type                                                                                                                                                        | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `control`     | `Control<TFieldValues, any, TTransformedValues>`                                                                                                            | —       | The form's `control`, for a submit button outside its `Form`, which also needs the `<form>`'s id as its `form` attribute. Inside a `Form` leave it out.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isLoading`   | `boolean`                                                                                                                                                   | `false` | Shows the button as loading, as `Button`'s does. The button is loading while the form submits whatever this is, so set it for a wait of your own, such as loading the form's values.                                                                                                                                                                                                                                                                                                                                                                                        |
| `color`       | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'white'` \| `'light'` \| `'dark'` \| `'black'` \| `'text'` \| `'ghost'` | —       | Bulma color variant for the button. `ghost` renders a link-like button; `text` renders a minimal text-only button.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `size`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                                          | —       | Size of the button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isLight`     | `boolean`                                                                                                                                                   | `false` | Applies the light variant of a colored button, such as `primary`'s. Bulma gives the grayscale colors none, so with no `color`, or with `white` or `black`, `isLight` gives the light button, as `color="light"` does, and `light` or `dark` with `isLight` looks the same as without it.                                                                                                                                                                                                                                                                                    |
| `isRounded`   | `boolean`                                                                                                                                                   | `false` | Makes the button rounded.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `isStatic`    | `boolean`                                                                                                                                                   | `false` | Draws Bulma's static look and stops the pointer. It doesn't change the element: a `<button>` with it is still a tab stop that a screen reader announces as a button and Enter and Space press, and in a form it's a submit button. A label that does nothing, such as "@gmail.com" beside an input in a `Field` with addons, is a `Button` rendered `as="span"`, which Tab skips and a screen reader reads as text.                                                                                                                                                         |
| `isFullwidth` | `boolean`                                                                                                                                                   | `false` | Makes the button full-width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isFullWidth` | `boolean`                                                                                                                                                   | `false` | **Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if both are set. Makes the button full-width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isOutlined`  | `boolean`                                                                                                                                                   | `false` | Applies outlined styling (requires color). On the dark scheme, bestax's stylesheets draw the label and border at the lightness Bulma picks for the color's text on the page wherever that's lighter, so a dark color reads there. On a surface that stays light on both schemes, give the surface Bulma's `theme-light` class (with the class prefix in a prefixed build), which keeps what's inside it on the light scheme's values.                                                                                                                                       |
| `isInverted`  | `boolean`                                                                                                                                                   | `false` | Applies inverted styling (requires color).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `isFocused`   | `boolean`                                                                                                                                                   | `false` | Applies focused styling (visual only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isActive`    | `boolean`                                                                                                                                                   | `false` | Applies active styling (visual only), with no `aria-pressed`. For a button that stays pressed, use `ToggleButton`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `isHovered`   | `boolean`                                                                                                                                                   | `false` | Applies hovered styling (visual only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isDisabled`  | `boolean`                                                                                                                                                   | `false` | Disables the button. With the default `as`, the `<button>` gets the `disabled` attribute. With any other `as`, such as a link or a component of your own, it gets `aria-disabled` and `tabIndex={-1}` in its place, its `onClick` and `onAuxClick` don't run, and bestax's CSS draws it the way Bulma draws a disabled `<button>`, which Bulma alone doesn't. With `as="a"`, neither a click nor a middle click follows the `href`. The `href` stays, though, so a browser can still open the link without a click, such as from the context menu's "Open link in new tab". |
| `className`   | `string`                                                                                                                                                    | —       | Custom class name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `textColor`   | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                                                                                     | —       | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `bgColor`     | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                                                                                     | —       | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `children`    | `React.ReactNode`                                                                                                                                           | —       | Button content.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ref`         | `React.Ref`                                                                                                                                                 | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `...`         | All standard `<button>` attributes and Bulma helper props                                                                                                   | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

<!-- /bestax:generated props -->
