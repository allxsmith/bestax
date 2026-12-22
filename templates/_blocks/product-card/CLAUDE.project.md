## A product in a grid: product-card

`src/blocks/product-card/` holds `ProductCard`, one product of a shop's grid, and `salePercent`.

- `product` is a `Product` from the store kit: `name`, `href` (its page), `price` and, on sale,
  `was`, all amounts in cents, then `colors`, `rating` and `reviews`, each shown when given.
- `picture` is whatever the page draws for it: a scene, or an `Image`. The card rounds its
  corners and nothing else, so give every card of a grid a picture of the same shape.
- `badge` sits over the picture's top corner, such as a `Tag`. `salePercent(price, was)` gives
  the whole percent a sale takes off, for a badge that says so.
- `saved` and `onSavedChange` draw the heart, a toggle the page holds the state of. `onQuickAdd`
  draws "Quick add" across the picture's foot: it waits for a pointer or the keyboard's focus
  where the device hovers, and always shows where it doesn't. Leave either out and the card has
  none.
- `color` names the color the picture shows, whose chip is ringed. The chips are a key to what
  the product comes in, not controls: picking a color belongs to the product's page.
- The name is the card's one link, stretched over the whole card, with the heart and quick add
  above it. `headingAs` sets the name's heading level for the page's outline.
- `labels` holds every word the card writes, for another language. `money` is passed to
  `formatMoney`.
- Lay cards out with `Columns` (`isMultiline`), a `Column` each.
