---
title: ColorPicker
sidebar_label: ColorPicker
description: 'The `ColorPicker` component is a panel for choosing a color: a saturation and brightness square, a hue slider, and the value as text, with alpha and swatches when asked for.'
---

# ColorPicker

## Overview

<!-- bestax:generated overview -->

The `ColorPicker` component is a panel for choosing a color: a saturation and brightness square, a hue slider, and the value as text, with alpha and swatches when asked for.

<!-- /bestax:generated overview -->

Reach for it wherever people choose a color on the page itself: a brand color in a settings
page, the color of a label or a calendar, or a chart series. Drag in the square for saturation and
brightness, pick the hue on the slider below it, or type a value into the field. Every part works
from the keyboard, and the value is a CSS color string you can save, send with a form, or hand to
[`Theme`](../helpers/theme.md).

The value is written in HSL by default, the way Bulma builds its own colors, or in hex or RGB with
`format`. `alpha` adds a slider for transparency, `swatches` adds preset colors, and the parts let
you lay it out your own way.

:::info
Bulma has no color picker, so `ColorPicker` brings its own styles, in `bestax.css` and its
variants, or in `extras.css` next to your own Bulma.
:::

:::tip No JavaScript needed?
For a plain color well, the browser's own `<Input type="color" />` works with no picker at all. It
can't be empty, takes alpha only in Safari, offers fixed colors only in Firefox for Android, and
gives hex only. See [`Input`](./input.md#choosing-a-color).
:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { ColorPicker } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Give it a `label` and, uncontrolled, a `defaultValue`. Without one it starts on black.

```tsx live
<ColorPicker label="Brand color" defaultValue="hsl(202, 67%, 36%)" />
```

### Formats

`format` writes the value as `hsl` (the default), `hex` or `rgb`. A value you give it can be in
any of them, or a CSS color name; what it hands back is always in `format`.

```tsx live
<Columns>
  {(['hsl', 'hex', 'rgb'] as const).map(format => (
    <Column key={format} isNarrow>
      <ColorPicker label={format} format={format} defaultValue="tomato" />
    </Column>
  ))}
</Columns>
```

### Alpha

`alpha` adds a slider for transparency and writes it into the value: `hsla()`, `#rrggbbaa` or
`rgba()`. Without it, the value is always solid.

```tsx live
<ColorPicker label="Highlight" alpha defaultValue="hsla(171, 100%, 41%, 0.6)" />
```

### Swatches

`swatches` adds preset colors, a string each or `{ color, label }` with a name a screen reader
says and a tooltip shows. They're a radio group: the arrow keys move between them and choose.

```tsx live
<ColorPicker
  label="Label color"
  format="hex"
  defaultValue="#00d1b2"
  swatches={[
    { color: '#1e6b99', label: 'Ocean' },
    { color: '#00d1b2', label: 'Turquoise' },
    { color: '#ff6685', label: 'Pink' },
    { color: '#ffdd57', label: 'Sunflower' },
    { color: '#4a4a4a', label: 'Charcoal' },
  ]}
/>
```

### The Page's Theme Colors

`swatches="bulma"` shows the page's primary, link, info, success, warning and danger, read from
Bulma's CSS variables in the browser, so a themed app shows its own, and a theme changed while the
picker is open shows at once. Their names are English; in another language, pass the same list
yourself: `{ color: 'var(--bulma-primary)', label: 'Primär' }`.

```tsx live
<ColorPicker label="Accent" swatches="bulma" />
```

### Controlled, and Saving When Done

`onChange` fires on every step of a drag, so the value on screen follows the pointer.
`onChangeEnd` fires once a change is done, when the drag ends, or with `onChange` for a key, a
swatch or a typed value, which makes it the place to save.

```tsx live
function example() {
  const [color, setColor] = useState('hsl(348, 86%, 61%)');
  const [saved, setSaved] = useState(color);
  return (
    <>
      <ColorPicker
        label="Danger"
        value={color}
        onChange={setColor}
        onChangeEnd={setSaved}
      />
      <Paragraph mt="3">
        Showing <Code>{color}</Code>, saved <Code>{saved}</Code>
      </Paragraph>
    </>
  );
}
```

### Theming With It

An HSL value splits straight into the channels [`Theme`](../helpers/theme.md) takes, so a picker
can set a page's primary color.

```tsx live
function example() {
  const [brand, setBrand] = useState('hsl(202, 67%, 36%)');
  const [h, s, l] = brand.match(/[\d.]+/g) ?? [];
  return (
    <Columns>
      <Column isNarrow>
        <ColorPicker label="Primary" value={brand} onChange={setBrand} />
      </Column>
      <Column>
        <Theme primaryH={h} primaryS={`${s}%`} primaryL={`${l}%`}>
          <Buttons>
            <Button color="primary">Primary</Button>
            <Button color="primary" isOutlined>
              Outlined
            </Button>
          </Buttons>
        </Theme>
      </Column>
    </Columns>
  );
}
```

### Picking From the Screen

`eyeDropper` adds a button that picks a color from anywhere on the screen, where the browser has
the EyeDropper API, which today is desktop Chromium. Elsewhere the button isn't there.

```tsx live
<ColorPicker label="Sample a color" eyeDropper />
```

### In a Form

With `name`, a hidden input sends the value with the form. Inside a disabled
[`Fieldset`](./fieldset.md), or with `disabled`, every part is off.

```tsx live
<form onSubmit={event => event.preventDefault()}>
  <ColorPicker label="Calendar color" name="calendarColor" format="hex" />
  <ColorPicker label="Locked" disabled defaultValue="#ff6685" />
</form>
```

### Right to Left

In a right-to-left page the square's saturation and the sliders run from the right, and the arrow
keys follow the screen. Inside a [`LocaleProvider`](../helpers/localeprovider.md) with a `locale`,
the numbers it says are written in that locale; `labels` translates the words.

```tsx live
<LocaleProvider locale="ar" dir="rtl">
  <ColorPicker
    label="اللون"
    labels={{
      area: 'التشبع والسطوع',
      saturation: 'التشبع',
      brightness: 'السطوع',
      hue: 'تدرج اللون',
      value: 'قيمة اللون',
    }}
    defaultValue="hsl(150, 60%, 40%)"
  />
</LocaleProvider>
```

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the color, validates it with a schema, and shows the field's error as the picker's `message`.

The form holds the color as a string. A pick is written in the control's `format`, and a default
value stays as you wrote it, so write it in that format too. Submit this one as it is.

```tsx live
import { z } from 'zod';

function ThemeForm() {
  const schema = z.object({
    accent: z.string().refine(color => color !== '#ffffff', {
      error: 'White text needs a darker color than white',
    }),
  });
  const form = useForm({ schema, defaultValues: { accent: '#ffffff' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Theme"
      onSubmit={values => setSaved(values.accent)}
    >
      <ColorPicker
        bind={form.field('accent')}
        label="Accent color"
        format="hex"
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Give It a Default Value

A picker always shows a color, so it has no empty value and there's no way to take a pick back. A
required color needs a default value. Without one, or with `""`, the form holds no color and the
picker shows black, so the submit fails on a field that looks answered.

```tsx
// Shows black, and fails until a color is picked.
const form = useForm({
  schema: z.object({ accent: z.string().min(1) }),
  defaultValues: { accent: '' },
});

// Shows black, and submits black.
const form = useForm({
  schema: z.object({ accent: z.string().min(1) }),
  defaultValues: { accent: '#000000' },
});
```

If "no color" has to be possible, bind a [`ColorInput`](./colorinput.md#with-bestax-forms), which can be
empty.

#### Swatches

Every `ColorPicker` prop passes through: `swatches`, `alpha`, `eyeDropper`, `children` and the
rest.

```tsx live
function LabelForm() {
  const form = useForm({ defaultValues: { color: '#3273dc' } });

  return (
    <Form form={form} aria-label="Label" onSubmit={() => {}}>
      <ColorPicker
        bind={form.field('color')}
        label="Label color"
        format="hex"
        swatches={['#3273dc', '#48c774', '#ffdd57', '#f14668']}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

The form's value changes on every step of a drag. To save when a drag is done, use
`onChangeEnd`, which is still `ColorPicker`'s own.

### Compound (dot-notation) usage

The parts make a layout of your own: `ColorPicker.Area`, `ColorPicker.HueSlider`,
`ColorPicker.AlphaSlider`, `ColorPicker.Swatches` and `ColorPicker.Input`, with anything else
between them. They share the color of the `ColorPicker` around them, and each is also exported on
its own, as `ColorPickerArea` and so on. Keep `ColorPicker.Input` in unless the value is shown as
text some other way.

```tsx live
<ColorPicker
  aria-label="Accent"
  format="hex"
  defaultValue="#00d1b2"
  swatches={['#1e6b99', '#00d1b2', '#ff6685', '#ffdd57']}
>
  <ColorPicker.Swatches />
  <ColorPickerArea />
  <ColorPicker.HueSlider />
  <ColorPicker.Input />
</ColorPicker>
```

---

## Accessibility

- **The square is one 2D slider made of two native range inputs**, saturation and brightness,
  the way React Aria builds it. Only the input for the axis moved last is a tab stop, and the
  other is hidden until a key moves it, so a screen reader lists one control, "Saturation and
  brightness, 2D slider", with value text such as "Saturation 50%, Brightness 80%", the moved
  channel first. On a touch device both inputs stay exposed, so a touch screen reader can adjust
  each with its own gestures.
- **Keys in the square:** the arrows move by 1, with Shift by 10; Page Up and Page Down move
  brightness by 10, and Home and End move saturation by 10. Focus follows the axis a key moved.
- **The sliders** are native range inputs named "Hue" and "Alpha", read as "171 degrees" and
  "50%". The arrows step by 1, with Shift or Page Up and Page Down by 10, and Home and End go to
  the ends.
- **Right to left,** the horizontal arrows follow the screen.
- **Pointer:** a press anywhere on the square or a track sets the value there, so nothing needs a
  drag (WCAG 2.5.7), and the sliders, the square and the swatch buttons are at least 24 by 24 CSS
  pixels (WCAG 2.5.8).
- **Swatches** are a radio group named "Swatches": each swatch is a radio named by its label or
  its color, the chosen one checked and marked by a check and a ring as well as its color.
- **The value is always in words:** the field shows it and takes a typed color, and a value it
  can't read is marked invalid and put back when you leave the field. An `aria-invalid` or
  `aria-errormessage` you give `ColorPicker.Input` goes on that field rather than the row around
  it, so a screen reader hears it with the field. Ones you give the `ColorPicker` reach that field
  as well, unless `ColorPicker.Input` has either of its own.
- **The group** is named by its `label`, or by `aria-label`.
- **Strings** come from `labels`, with English defaults.
- **Forced colors:** the square, the tracks and the swatches keep their colors with an edge in the
  system's text color, and the chosen swatch's ring is drawn in the system's highlight color.
- **The eye dropper** button is named "Pick a color from the screen" and only appears where the
  browser can do it.
- The `message` describes the group through `aria-describedby`, after any ids you pass there, as the label names it.
- **Errors:** with a `message`, `messageColor="danger"` marks the value field of a `ColorPicker.Input` `aria-invalid`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins. That's in the default layout or among parts of your own, and a `ColorPicker.Input` given an `aria-invalid` or `aria-errormessage` of its own keeps its own. The picker's group isn't marked, since ARIA doesn't support `aria-invalid` on a group, so a layout with no `ColorPicker.Input` has nothing to mark.

---

## Related Components

- [`ColorSwatch`](../elements/colorswatch.md): Shows a color without choosing one.
- [`Input`](./input.md#choosing-a-color): `type="color"`, the browser's own color well, with no JavaScript.
- [`Slider`](./slider.md): A range of numbers rather than of colors.
- [`Theme`](../helpers/theme.md): Takes an HSL value's channels to theme a page.
- [`focusControl`](../helpers/focuscontrol.md): Focuses the control through its ref, which holds the `<div>` around it.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: ColorPicker Stories](https://bestax.io/storybook/?path=/story/form-colorpicker--default)
- [WAI-ARIA Authoring Practices: Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)
- [React Aria: ColorArea](https://react-spectrum.adobe.com/react-aria/ColorArea.html)
- [MDN: EyeDropper API](https://developer.mozilla.org/en-US/docs/Web/API/EyeDropper_API)

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`      | `string`                                                                        | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `label`          | `React.ReactNode`                                                               | —       | Field label naming the picker's group, through `aria-labelledby`. Dropped inside an outer `Field`, whose own label names it instead. An `aria-label` or `aria-labelledby` you set wins over either.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `labelProps`     | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `value`          | `string`                                                                        | —       | The color, controlled: any CSS color the picker reads (hex, `rgb()`, `hsl()` or a color name), in any format, since `onChange` hands back the `format` asked for. One it can't read leaves the picker showing the last color it could. A value it gave you comes back without moving the thumbs, and a gray or black keeps the hue and saturation the user had.                                                                                                                                                                                                                                                                                                                  |
| `defaultValue`   | `string`                                                                        | —       | The color to start with, uncontrolled. Black without one. A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called. A reset doesn't call `onChangeEnd`.                                                                                                                                                                                                                                                                                                                                                                                             |
| `onChange`       | `(value: string) => void`                                                       | —       | Called with the color, in `format`, as it changes: on every step of a drag, and on a key, a swatch, a typed value or the eye dropper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onChangeEnd`    | `(value: string) => void`                                                       | —       | Called with the color, in `format`, once a change is done: when a drag ends, and with `onChange` for a key, a swatch, a typed value or the eye dropper. The place to save it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `format`         | `'hsl'` \| `'hex'` \| `'rgb'`                                                   | `'hsl'` | How the value is written: `'hsl'` (`hsl(171, 100%, 41%)`), Bulma's own color space and what `Theme`'s `primaryH`, `primaryS` and `primaryL` take, `'hex'` (`#00d1b2`) or `'rgb'` (`rgb(0, 209, 178)`). With `alpha`, `hsla()`, `#rrggbbaa` and `rgba()`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `alpha`          | `boolean`                                                                       | `false` | Adds an alpha slider and writes the alpha into the value. Without it, the value is always solid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `swatches`       | `ColorPickerSwatch[]` \| `'bulma'`                                              | —       | Preset colors shown as a radio group under the picker: a list of CSS colors, each a string or `{ color, label }`, or `"bulma"` for the page's primary, link, info, success, warning and danger, from Bulma's CSS variables, so a themed app shows its own. A color the picker can't read as written, such as a `var()`, is read off the page each time the picker renders, so after a theme change the swatches show the new colors at once and the chosen one is marked again on the picker's next render, which a `Theme` around it causes. The `"bulma"` names are English; for others, pass the list yourself, such as `{ color: 'var(--bulma-primary)', label: 'Primär' }`. |
| `eyeDropper`     | `boolean`                                                                       | `false` | Adds a button that picks a color from anywhere on the screen, where the browser has the EyeDropper API (desktop Chromium today). Elsewhere, and until the page hydrates, it isn't shown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `disabled`       | `boolean`                                                                       | `false` | Disables every part. A disabled `Fieldset` around it does too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `name`           | `string`                                                                        | —       | Form field name. When set, a hidden input carries the value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `form`           | `string`                                                                        | —       | The id of the form the hidden input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labels`         | `ColorPickerLabels`                                                             | —       | The strings it says, each with an English default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `children`       | `React.ReactNode`                                                               | —       | Parts for a layout of your own: `ColorPicker.Area`, `ColorPicker.HueSlider`, `ColorPicker.AlphaSlider`, `ColorPicker.Swatches` and `ColorPicker.Input`, with anything else between them. Without children, the picker shows the square, the hue slider, the alpha slider with `alpha`, the value, and the swatches when there are some.                                                                                                                                                                                                                                                                                                                                          |
| `bind`           | `FieldBinding<string \| null \| undefined>`                                     | —       | Ties the picker to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the picked color, as a string in `format`, a change and a blur reach it, and the field's error shows as its `message`. It takes the place of `name`, `value` and `defaultValue`. A picker always shows a color, so a field holding none shows black and stays empty until one is picked. Give it a default, or bind a `ColorInput`, which can be empty.                                                                                                                                                  |
| `labelSize`      | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `horizontal`     | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `message`        | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                                                        |
| `messageColor`   | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fieldClassName` | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ref`            | `React.Ref<HTMLDivElement>`                                                     | —       | Ref forwarded to the picker's `<div>`. It doesn't take focus itself, so focus the control through it with `focusControl`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `aria-label`     | `string`                                                                        | —       | Names the picker's group when there's no `label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onFocus`        | `React.FocusEventHandler<HTMLDivElement>`                                       | —       | Called once, as focus comes into the control from outside it, and not as it moves between its parts: every part of the picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onBlur`         | `React.FocusEventHandler<HTMLDivElement>`                                       | —       | Called once, as focus leaves the control as a whole, and not as it moves between its parts: every part of the picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`            | All standard `<div>` attributes and Bulma helper props                          | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Types:**

- `ColorPickerLabels`: The strings a color picker says, each with an English default. A key left out, or set to an empty string, keeps its default. Its fields:
  - `area`: `string` — Names the saturation and brightness square. Default `'Saturation and brightness'`.
  - `areaRoleDescription`: `string` — What a screen reader calls the square in place of "slider". Default `'2D slider'`.
  - `saturation`: `string` — The square's horizontal channel, in its value text. Default `'Saturation'`.
  - `brightness`: `string` — The square's vertical channel, in its value text. Default `'Brightness'`.
  - `hue`: `string` — Names the hue slider. Default `'Hue'`.
  - `alpha`: `string` — Names the alpha slider. Default `'Alpha'`.
  - `degrees`: `string` — The unit after the hue's number in its value text, "171 degrees". Inside a `LocaleProvider` with a `locale`, that locale writes the number and its unit, and this isn't used. Default `'degrees'`.
  - `value`: `string` — Names the field that shows the value as text. Default `'Color value'`.
  - `swatches`: `string` — Names the group of swatches. Default `'Swatches'`.
  - `eyeDropper`: `string` — Names the eye dropper button. Default `'Pick a color from the screen'`.
  - `chooseColor`: `string` — Names `ColorInput`'s launcher and the panel it opens. Default `'Choose color'`.
- `ColorPickerSwatch`: `string` | `{ color: string; label?: string }` — A preset color for a picker's swatches: a CSS color, or a CSS color with a name. The name labels the swatch for a screen reader and shows as its tooltip; without one, the color as written does.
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

- `ColorPicker.Area`: The saturation and brightness square, operated by pointer or by keyboard as one 2D slider.
- `ColorPicker.HueSlider`: The hue slider, from red round the spectrum and back to red.
- `ColorPicker.AlphaSlider`: The alpha slider, from see-through to solid.
- `ColorPicker.Swatches`: The swatches, a radio group of preset colors that sets the picker's color.
- `ColorPicker.Input`: The value as text you can type in, beside a preview swatch, with the eye dropper when the picker has `eyeDropper`.

### ColorPicker.Area

| Prop        | Type                                                   | Default | Description                                       |
| ----------- | ------------------------------------------------------ | ------- | ------------------------------------------------- |
| `className` | `string`                                               | —       | Additional CSS classes to apply.                  |
| `ref`       | `React.Ref<HTMLDivElement>`                            | —       | Ref forwarded to the square's `<div>`.            |
| `...`       | All standard `<div>` attributes and Bulma helper props | —       | See [Helper Props](../helpers/usebulmaclasses.md) |

### ColorPicker.HueSlider

| Prop        | Type                                                   | Default | Description                                       |
| ----------- | ------------------------------------------------------ | ------- | ------------------------------------------------- |
| `className` | `string`                                               | —       | Additional CSS classes to apply.                  |
| `ref`       | `React.Ref<HTMLDivElement>`                            | —       | Ref forwarded to the slider's `<div>`.            |
| `...`       | All standard `<div>` attributes and Bulma helper props | —       | See [Helper Props](../helpers/usebulmaclasses.md) |

### ColorPicker.AlphaSlider

| Prop        | Type                                                   | Default | Description                                       |
| ----------- | ------------------------------------------------------ | ------- | ------------------------------------------------- |
| `className` | `string`                                               | —       | Additional CSS classes to apply.                  |
| `ref`       | `React.Ref<HTMLDivElement>`                            | —       | Ref forwarded to the slider's `<div>`.            |
| `...`       | All standard `<div>` attributes and Bulma helper props | —       | See [Helper Props](../helpers/usebulmaclasses.md) |

### ColorPicker.Swatches

| Prop        | Type                                                   | Default | Description                                                                                                     |
| ----------- | ------------------------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------- |
| `className` | `string`                                               | —       | Additional CSS classes to apply.                                                                                |
| `swatches`  | `ColorPickerSwatch[]` \| `'bulma'`                     | —       | The colors to offer, in place of the picker's own `swatches`: a list, or `"bulma"` for the page's theme colors. |
| `ref`       | `React.Ref<HTMLDivElement>`                            | —       | Ref forwarded to the group's `<div>`.                                                                           |
| `...`       | All standard `<div>` attributes and Bulma helper props | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                               |

**Types:**

- `ColorPickerSwatch`: `string` | `{ color: string; label?: string }` — A preset color for a picker's swatches: a CSS color, or a CSS color with a name. The name labels the swatch for a screen reader and shows as its tooltip; without one, the color as written does.

### ColorPicker.Input

| Prop        | Type                                                   | Default | Description                                       |
| ----------- | ------------------------------------------------------ | ------- | ------------------------------------------------- |
| `className` | `string`                                               | —       | Additional CSS classes to apply.                  |
| `ref`       | `React.Ref<HTMLDivElement>`                            | —       | Ref forwarded to the row's `<div>`.               |
| `...`       | All standard `<div>` attributes and Bulma helper props | —       | See [Helper Props](../helpers/usebulmaclasses.md) |

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`ColorPicker` registers these variables on its own `.color-picker` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                              | Sass Variable                      | Default                                                                    |
| ----------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------- |
| `--bulma-color-picker-width`              | `$color-picker-width`              | `16rem`                                                                    |
| `--bulma-color-picker-gap`                | `$color-picker-gap`                | `0.75rem`                                                                  |
| `--bulma-color-picker-area-height`        | `$color-picker-area-height`        | `10rem`                                                                    |
| `--bulma-color-picker-area-radius`        | `$color-picker-area-radius`        | `var(--bulma-radius)`                                                      |
| `--bulma-color-picker-slider-height`      | `$color-picker-slider-height`      | `1.5rem`                                                                   |
| `--bulma-color-picker-track-height`       | `$color-picker-track-height`       | `0.75rem`                                                                  |
| `--bulma-color-picker-track-radius`       | `$color-picker-track-radius`       | `var(--bulma-radius-rounded)`                                              |
| `--bulma-color-picker-thumb-size`         | `$color-picker-thumb-size`         | `1.25rem`                                                                  |
| `--bulma-color-picker-thumb-border-width` | `$color-picker-thumb-border-width` | `3px`                                                                      |
| `--bulma-color-picker-thumb-color`        | `$color-picker-thumb-color`        | `hsl(0, 0%, 100%)`                                                         |
| `--bulma-color-picker-thumb-shadow`       | `$color-picker-thumb-shadow`       | `0 0 0 1px hsla(0, 0%, 0%, 0.45), inset 0 0 0 1px hsla(0, 0%, 0%, 0.45)`   |
| `--bulma-color-picker-edge-color`         | `$color-picker-edge-color`         | `hsla(var(--bulma-text-h), var(--bulma-text-s), var(--bulma-text-l), 0.2)` |
| `--bulma-color-picker-checker-color`      | `$color-picker-checker-color`      | `var(--bulma-border)`                                                      |
| `--bulma-color-picker-checker-background` | `$color-picker-checker-background` | `var(--bulma-scheme-main)`                                                 |
| `--bulma-color-picker-checker-size`       | `$color-picker-checker-size`       | `0.375rem`                                                                 |
| `--bulma-color-picker-swatch-size`        | `$color-picker-swatch-size`        | `1.5rem`                                                                   |
| `--bulma-color-picker-swatch-gap`         | `$color-picker-swatch-gap`         | `0.25rem`                                                                  |
| `--bulma-color-picker-swatch-radius`      | `$color-picker-swatch-radius`      | `var(--bulma-radius)`                                                      |
| `--bulma-color-picker-swatch-ring-color`  | `$color-picker-swatch-ring-color`  | `var(--bulma-text-strong)`                                                 |
| `--bulma-color-picker-preview-size`       | `$color-picker-preview-size`       | `1.875rem`                                                                 |
| `--bulma-color-picker-disabled-opacity`   | `$color-picker-disabled-opacity`   | `0.5`                                                                      |

<!-- /bestax:generated cssvars -->
