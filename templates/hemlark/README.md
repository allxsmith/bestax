# Hemlark

An online store for an invented clothing label, built with [bestax](https://bestax.io), React
components for Bulma v1. Twelve pieces, from the shop's filters to the order's receipt.

- **The shop:** sections, category pills, a column of filters with counts, a sort and a "Show
  more". The filters are kept in the address, so the way back from a piece brings them, and a
  filtered shop can be sent to someone.
- **A piece:** pictures that follow the color, sizes that run low and sell out, a size guide in
  inches or centimeters, what to wear it with, and reviews you can search, sort, filter and add to.
- **The bag:** a drawer that opens on each add, a bag page with a free-shipping bar, and stock that
  goes down as orders are placed.
- **The checkout:** a form that lists what to fix, two ways to ship, and test cards only.
- **Orders:** the confirmation, and behind a sign-in, every order with how far along it is.
- **The rest:** search from anywhere with Ctrl+K or ⌘K, saved pieces with a link to share them, a
  help page that searches its answers, sign-up, sign-in and the error pages.

Every name, price, person and review is made up. Nothing is for sale and nothing is charged.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev hemlark`, which writes the project out with its
blocks and scenes, installs it and starts it.

Sign in as the demo account, `demo@example.com` with the password `demo1234`, to see an account
with orders in it, or make one of your own. The page viewer, the button in the corner, lists every
page and shows the emails the shop would have sent.

At the checkout, the test cards are listed under the card's fields. One goes through and one is
declined. Every number starts `0000`, and the field refuses a real card at its first digit.

## Make it yours

- **What you sell** is `src/data/products.ts`: each piece with its colors, sizes, price, stock and
  text. The shop's sections are at the foot of the same file.
- **What shipping costs, the tax and the return window** are in `src/data/store.ts`.
- **The state** is in `src/stores.ts`: the bag, the saved pieces, the orders, what they took out of
  stock, and reviews written here. All of it is kept in the browser. To use a backend, replace
  `placeOrder` with a request, and read the stock and the orders from your API.
- **Payment** is the `checkout` block's demo. A real store swaps its card fields for its payment
  provider's own, which the provider hosts, and never handles a card number itself.
- **Emails** go through `src/api.ts` to the mock in `src/mocks/handlers.ts`, which puts them in the
  page viewer's inbox.

## Images

Every picture is drawn for this template as code. The clothes are the `garment` scene from the
bestax scene library, drawn in each piece's own colors. The favicon is a hand-written SVG file, and
`image-provenance.json` records it. The icons are Font Awesome's free set, and the display face is
Instrument Serif, under the SIL Open Font License.

## License

MIT, as `LICENSE` says.
