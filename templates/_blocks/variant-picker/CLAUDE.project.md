## A product's options: variant-picker

`src/blocks/variant-picker/` holds three pickers, each a group of real radios, so the arrow keys,
a form and a screen reader meet what they expect. Each takes `options` (the store kit's
`Variant`: a `value` and a `label`), the picked `value`, and `onChange`.

- **`SwatchPicker`** is colors as round swatches, each option's `color` painting one. The picked
  one is ringed and checked, and the line over them says its name ("Color: Clay"). `note` follows
  the name, such as what the color adds to the price. `size="large"` is for a fabric, and
  `hideLabel` leaves the line to a screen reader, for a row of swatches beside a label of the
  page's own.
- **`SizePicker`** is sizes as buttons. An option with `stock: 0` is struck through and can't be
  picked, and one with `stock` at or under `lowStock` carries a dot, with a line under the sizes
  that says both in words. `onSizeGuide` draws the "Size guide" button: the page opens its own
  guide, in a `Modal`. `columns` sets how many buttons a row holds.
- **The size error.** The picker starts with nothing picked. When the buyer adds to the bag
  without a size, set `error` to a line that says what to do, and call `focusPicker(id)` with
  the `id` given to the picker. Clear `error` in `onChange`. The preview's `App.tsx` shows the
  whole of it.
- **`OptionCards`** is options on bestax `RadioCard`s in `columns`, for a choice that wants a
  line of words: `description` under the label, `media` (an `Icon` or a small drawing) beside it,
  and `price` or `extra` (written "+$80"), in cents. `compact` draws small cards with a color dot,
  for a choice such as a sofa's legs, and `showPicked` writes the pick in the line over them.
  Below a narrow phone's width the full cards take a row each.
- `variant-picker.css` draws the library's `Radio` as a swatch and as a button, which no prop
  does. Change the look there, and keep the picked state showing two ways (the ring and the
  check, the fill and the weight), never by color alone.
