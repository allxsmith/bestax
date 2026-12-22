## What the store is built with: store-kit

`src/blocks/store-kit/` is shared by the store's blocks (the product card, the variant picker,
the cart) and by the pages: how money is written, what a product and a variant are, and the cart.

- **Amounts are whole numbers in the currency's smallest unit**, cents for dollars, so sums never
  round badly. `formatMoney(amount, { currency, locale, cents })` writes one: `$128` for 12800,
  and `$128.00` with `cents: 'always'`, as a summary's column wants.
- **`Price`** writes a price, and with `was` a sale: the new price in the danger color beside the
  old one struck through, each named for a screen reader ("Now", "Was").
- **`Product`** is what a card shows (`id`, `name`, `href`, `price`, `was`, `colors`, `rating`,
  `reviews`) and **`Variant`** one option of a picker (`value`, `label`, and where they apply
  `color`, `price`, `extra`, `stock`). A product's picture is never in the data: the page draws it.
- **`createCartStore(key)`** makes the cart, kept in the browser's `localStorage` under `key`.
  Make one in a module of the template's and import it wherever the cart is read or changed.
  `add(line)` adds a line or, when one with the same `id` is there, adds to its quantity up to
  the line's `max`, so give each variant of a product its own `id` (`shirt-clay-m`). `setQuantity`, `remove`, `setPromo` and
  `clear` do the rest. A line carries `name`, `price`, `details` (what was picked, for the eye),
  `max` and `data` (what was picked, for the page to draw its picture from). The cart sets a line's
  `addedAt`, which tells one that was taken out and added again from the one before.
- **`useCart(store)`** reads the cart in a component: `lines`, `promo`, `count` and `subtotal`.
  The server and the first paint see an empty cart, and the saved one follows.
- **`cartTotals(state, { shipping, freeShippingOver, promos })`** works out what an order comes
  to: `subtotal`, the `promo` in force with its `discount`, `shipping` (absent when no `shipping`
  is given) and `total`. `promos` maps
  a code to the percent it takes off. A cart page and a checkout page call it with the same
  options, so they agree.
- The cart works where storage is refused (a private window, an embedded preview): it lives in
  memory for the visit. What was saved is checked when read, and a line that isn't one is dropped.
- Nothing here charges anyone. A checkout built on it is a demo until it has a server.
