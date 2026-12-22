## Placing an order: order-ticket

`src/blocks/order-ticket/` holds `OrderTicket`, the form that places an order: a side, an order
type, an amount and what it comes to.

- The ticket keeps no market. The page holds `side`, `type` and `amount`, works out the `summary`
  lines (price, fee, total) and words the `submit` button, so the sums live in one place.
- `amount` is the text as typed. Check it in the page and hand back `problem`, which the ticket
  shows under the field and ties to it.
- `quick` gives the buttons under the amount, each a label and the amount it sets. `share` and
  `onShare` add a slider for the share of the balance, 0 to 100. Leave them out for none.
- `sides` renames the two sides (Yes and No, say), `types` fills the order type select, and
  `prefix` and `suffix` put a unit either side of the amount.
- Children sit over the amount: a picker for what to trade, or a limit price.
- `onSubmit` places the order. While its promise is open the button waits and a second press does
  nothing.
- Every ticket ends "Demo, no real money." and `notice` says what the order really does. Keep it
  while the orders are made up.
