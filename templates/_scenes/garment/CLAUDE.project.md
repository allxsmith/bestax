## What just happened: garment

`src/scenes/garment/` holds `Garment`, the shop's product pictures: one drawing for each `kind`
of product, seen whole against a studio backdrop. Nothing wears them and none carries a mark.

- **A product's color is the palette.** The cloth is the palette's `body`, so
  `palette={garmentPalette('#b5654a')}` draws the product in that color, and
  `garmentPalette('#b5654a', true)` draws it on the backdrop a dark page wants. Keep each color
  with the product's data, and a color swatch only has to change which one the picture gets.
- **Seams, stitches, buttons and the outline follow the cloth**, so a product reads in any color
  on either backdrop. Leave them to the scene.
- **Each product has two closer pictures, as kinds of their own.** `coat-detail` looks at the
  part worth a second look, and `coat-cloth` at a patch of its fabric. Each is the product's own
  picture drawn larger, in the same shape, so it takes the same `palette` and `seed`.
- **Give every picture a `label`** with the product's name and color, since the default only
  says what kind of thing it is.
- The `seed` moves the creases in the cloth. Use one seed across a grid so the products match.
