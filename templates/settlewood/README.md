# Settlewood

A store that sells one sofa, built from nothing with [bestax-bulma](https://bestax.io). Pick a size,
a fabric and the legs, and every picture is drawn again in them. Settlewood, its sofa, its reviews
and the people in them are invented, and nothing in it is for sale.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev settlewood`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`, the sofa: its pictures, the options, when it could reach a ZIP code, the measurements in
  centimeters or inches, the fabrics, reviews, questions and what goes with it.
- `/reviews`: the reviews, narrowed by stars or a word, and the form to write one.
- `/swatches`: up to six fabric swatches, posted free.
- `/delivery`: how delivery works, how long each region takes, and returns.
- `/cart`, `/checkout` and `/order/SW-2086`: the cart, the checkout with a delivery day, and a
  placed order.

## It's a demo

No order is real. The checkout takes only the test card numbers it shows, which start with 0000, and
refuses any other. Orders stay in the browser, and a receipt lands in the page viewer's inbox rather
than in anyone's mail. There are no accounts.

## What's inside

- `src/data.ts` holds what the store sells and says, and `src/sofa.ts` what a built sofa costs and
  the colors it's drawn in.
- `src/store.ts` holds the cart, the mock orders and the demo inbox. For a real store, replace its
  `placeOrder` with a request to your server.
- `src/delivery.ts` works out the days and times on offer, a mock of a real schedule.
- `src/blocks/` holds the sections this template shares with others in the bestax template library,
  and `src/composites/` the pieces only this site has.
- Icons are Font Awesome, from its npm package.

## Images

The sofa and the pieces beside it are scenes from the bestax template library, drawn by code as
React components in `src/scenes/`. They show the size and the colors. The weave, the shape of the
legs and the measurements are in the page's words, since the drawings don't show them. The favicon
is a hand-written SVG. No photo or stock image was used. `image-provenance.json` records each one.
