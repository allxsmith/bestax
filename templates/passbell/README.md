# Shop till and kitchen screen

A demo of a lunch room's till and the kitchen screen it sends orders to, from Passbell, an invented
app. Its dial is the next half hour, and shows when each thing has to go on so that everything on an
order comes up together. It's built with [bestax](https://bestax.io), React components for Bulma v1,
its charts with bestax-charts and its forms with bestax-forms.

**It's a demo, and no money moves.** The lunch room, its orders and its takings are invented, and
there's nowhere to put a card number.

- **Both screens:** the till and the kitchen side by side, and in step.
- **Till and options:** the menu as big keys, bread, extras and a note for the kitchen, and when the
  order will be ready, which is the first moment the kitchen has room for all of it.
- **Kitchen:** the dial, what's cooking with a big "done", and what goes on next. When something is
  late, the orders behind it move back, and the till shows their new time.
- **Tables:** who's waiting, who wants to pay, and food to go.
- **Pay and split:** cash with the change worked out, a card on the machine, a discount, and a bill
  shared evenly or by what each had.
- **Menu:** what has run out, and how many are left. The till stops selling it.
- **Today and the drawer:** money by the hour, minutes from till to table, what sells, money given
  back, and a count of the cash.

The clock stands still at 12:24 until "Let a minute go by" on the kitchen's screen moves it. Open the
till in one tab and the kitchen in another to see them follow each other.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev passbell`, which writes the project out
with its blocks, installs it and starts it.

## A lunch room of your own

- `src/lunch/menu.ts` holds the menu: prices, what can be added and left out, how long each thing
  takes and where, and how many spots the grill, the fryer and the counters have.
- `src/lunch/kitchen.ts` has the `Kitchen` interface the screens send orders through, and a demo of
  it that keeps them in this browser. Put a server behind it, with a clock that runs, and the rest
  stays as it is.
- `src/lunch/payments.ts` has the `Payments` interface, to take money, give it back and ask how a
  payment stands. The demo behind it always says yes. Put your card machine's maker behind it.
- `src/lunch/schedule.ts` finds each order its room in the kitchen, and moves orders back.
- `src/lunch/till.ts` keeps the bills, the payments and the count of the drawer, also in this browser.
- `src/lunch/opening.ts` is the lunch the demo opens on.

Sales tax and tips aren't in it, and a real till needs both, by your own rules.

The colors are in `src/index.css`, in Bulma's variables.

## Images

The favicon, and the mark in the header, are a hand-written SVG drawn for this template, and
`image-provenance.json` records it. The dial is drawn from the orders, and the icons are Font
Awesome's free set.

## License

MIT, as `LICENSE` says.
