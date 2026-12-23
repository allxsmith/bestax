## The checkout: checkout

`src/blocks/checkout/` is a demo store's checkout, from the form to the confirmation. It takes the
test-card-field block's numbers and no others, so nothing here can charge anyone.

- **`useCheckout(options)`** holds what was typed, what it comes to, what is wrong and the sending.
  Give it the `cart` store, the `shippingOptions`, the same `promos` the cart page uses, a `tax` (an
  amount in cents, or a function of the sums and the address) and `placeOrder`. Hand what it returns
  to each part as `checkout`.
- **The parts** are `CheckoutDemoNotice`, `CheckoutProblems`, then in a `CheckoutForm`:
  `CheckoutContact`, `CheckoutAddress`, `CheckoutShipping`, `CheckoutPayment` and `CheckoutSubmit`.
  `CheckoutSummary` goes beside the form, and `CheckoutSummaryBar` is the same folded behind one
  line, for a phone. Keep both outside the form, since the promo code is a form of its own.
- **A section of the store's own**, such as a delivery day or a gift note, is a `CheckoutSection`
  between the others. Return its problems from `check`, each with the DOM id of its field, call
  `clearProblem(id)` when that field changes, and pass its value in `data`, which the order keeps.
- **`extras`** are what is paid for beside the goods, such as gift wrap: `{ id, label, amount }` in
  cents, worked out from the store's own section. Each is a row of the sums and the order keeps it.
  They are taxed only if your `tax` function uses the `extras` it is given.
- **Saved addresses** go in `CheckoutAddress`'s `before`, with the picked one's id as
  `saved`, which leaves the fields out. Set every key with `setAddress` on a pick.
  `addressProblems(address)` checks an address in a form of your own in the same words.
- **A problem** is `{ field, message, detail }`. `CheckoutProblems` lists them all, each a link that
  moves the focus to its field, and takes the focus itself on each try that finds one. `placeOrder`
  answers with the same shape, so a server's "sold out" shows the same way. A `detail` on
  `cardNumber` is shown in a box over the card.
- **`initial`** fills the form from an account and may arrive late: it never replaces what the buyer
  typed. **`credit`** is what something else covers, such as a gift card, held to the total, and
  with nothing left to pay no card is asked for. In a checkout of several steps,
  `check('contact', 'address')` checks those parts and returns whether they passed.
- **The draft** given to `placeOrder` has the card's last four digits and what the test card stands
  for, never its number. Keep it that way.
- **Once placed**, `onPlaced(order)` is called and the cart is emptied. Open the confirmation there,
  and look at `checkout.order` before showing an empty cart.
- **The confirmation** is `OrderThanks`, `OrderProgress`, `OrderFacts` with `orderFacts(order)`, and
  the cart block's `OrderSummary` with `OrderLines` as its `lines` and `orderSummaryRows(totals)` as
  its `rows` and `amountDue(totals)` as its `total`, so what a gift card covered comes
  off. An account's order page can use the same ones.
- **The mock**: `createMockOrders` gives a `placeOrder` that declines the card that declines, keeps
  the orders in the browser beside the `seed` ones, and sends `orderReceipt(order, { store, link })`
  with the `send` it's given. In a store with no accounts, `send` is a `createDemoInbox(key)`'s,
  whose `start()` goes in `src/main.tsx` before the page viewer. Give it an `onReset` that clears
  the orders and the cart, for the viewer's reset. An order still being placed when they're cleared
  is refused, and order numbers go on from the last one, so an old link opens no other order. Keep
  `CheckoutProblems` in the page's empty state too, with the problems that name no field, since the
  cart is empty by the time that refusal comes. With the auth kit, leave `onReset` out
  and send to the kit's own outbox from a mock handler. For a real store, replace `placeOrder` with a
  request.
- The addresses are American: a state from `US_REGIONS`, or from the `regions` you give
  `useCheckout`, and a ZIP code,
  which `useCheckout.ts` checks.
- **The block's own tests** stay in the bestax repository, in
  `templates/_blocks/checkout/test/browser.mjs`, and a project doesn't get them. A fix made to the
  block there needs a test in that file.
