## The cart: cart

`src/blocks/cart/` draws the cart the store kit keeps (`createCartStore`, in
`src/blocks/store-kit/`). Make one store in a module of the template's and hand it to these.

- **`CartItems`** is every line of the cart: `store`, and `picture`, a function that draws a
  line's picture from the line (`line.productId`, and `line.data`, what was picked). Each line has
  a stepper from one to the line's `max` and a Remove. `note` adds something under a line, such
  as a low-stock `Tag`, `href` links its name to the product, and `compact` is the drawer's size.
  It renders nothing while the cart is empty, so the page shows its own `EmptyState` then. Give
  that state's heading an id and pass it as `focusWhenEmpty`: removing a line moves the focus to
  the next Remove, and removing the last one moves it there. In a `CartDrawer` it's the title.
  **`CartItem`** is one line, for a page that keeps its lines elsewhere.
- **`FreeShippingBar`** takes the cart's `subtotal` and the amount shipping is free `over`, in
  cents, and says how far there is to go, or that it's reached.
- **`OrderSummary`** is a Box of rows over a total. `cartSummaryRows(totals)` makes the rows from
  the store kit's `cartTotals`, and a page can add or write its own (`{ label, value, tone }`).
  `promo` adds the code field: `onApply(code)` returns a line saying why a code doesn't work, or
  nothing when it does (then call `store.setPromo(code)`), `applied` shows the code in force and
  `onRemove` takes it off. `lines` shows what is being bought under
  the title, as a checkout does. Its children go under the total: the checkout button, the promises.
  Leave `promo` out for a summary that only reads, as on a checkout's last step.
- **`CartDrawer`** is the cart in a bestax `Sidebar` from the page's end. Open it when something
  is added. Its children are the body (a `FreeShippingBar`, `CartItems compact`, a
  `CartSuggestion`), and its foot shows `subtotal` over `viewCart` and `checkout`, each a link
  with `href` or a button with `onClick`.
- **`CartSuggestion`** is a pairing with an Add button, for the drawer.
- A checkout page reads the same store: `useCart(store)` for the lines, `cartTotals` with the
  same options as the cart page, and `OrderSummary` for the sums.
- `money` on each is passed to `formatMoney`, and `labels` holds the words, for another language.
