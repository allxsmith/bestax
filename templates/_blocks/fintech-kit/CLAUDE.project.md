## A money demo's shared pieces: fintech-kit

`src/blocks/fintech-kit/` holds what the pages of a bank, an exchange or a brokerage demo share.

- Nothing here is real money, and the pages say so: `DemoBand` across the top of each public page,
  `DemoTag` in the app's header, `DemoNote` at the foot of its sidebar with the reset button, and
  `NotReal` in the public footer. Keep all four while the data is made up.
- Keep every business, person, rate and figure invented: no real bank, exchange, broker or card
  network, by name, logo or card design.
- `money` writes dollars and cents with a true minus sign, `dollars` whole dollars, `shortDay` a
  date as "Dec 19" and `ending` the last four digits of an account as "••0003".
- `typedAmount` reads a typed amount: `1,500.25` is a number, and `1,5` is NaN rather than fifteen.
- `demoStore(database, key, seed)` keeps a piece of made-up data in IndexedDB: `read`, `update`
  with a function of the data, and `reset` back to the seed. Call it from the mock API's
  handlers, never from a page.
- `BrandMark` is the brand in a navbar (`compact` in an app's header), `PageHeader` a signed-in page's heading,
  `Callout` a soft box that says one thing, `Figure` a number under its label, and `PaymentRow`
  one payment in a list.
- `StatusTag` says how something stands in a tag that follows the color mode. Use it rather than
  Tag's `isLight`, which stays pale in dark mode.
- `useChange` runs a change to that data, loads the page's figures again and keeps what went
  wrong. Start the router with `useTransitions: false`, a `startApp` option, or what a page says
  after `run` can come before the figures do. `useSavedChoice` does the same for a choice that
  saves as it's picked, one save at a time, so the newest pick is what's kept. `SavedSwitch` is a
  switch built on it, and `FreezeSwitch` the one that freezes a card. `ResetButton` puts the seed
  back, and `ChoiceGrid` sets the radio cards of a `Radios` in even columns.
- `useAnswer` is React Router's `useActionData`, kept until the page calls `drop`. The router forgets
  an answer as the page loads again, which `useChange` or an order that fills makes any page do. Draw
  a dialog from this one, and it stays until it's closed.
- A form that takes a card uses the test-card-field block, which takes only the demo's own test
  numbers.
