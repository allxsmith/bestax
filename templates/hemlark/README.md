# Hemlark

An online store for an invented clothing label, built with [bestax](https://bestax.io), React
components for Bulma v1. Twelve pieces, from the shop's filters to the order's receipt.

- **The shop:** Women, Men and Sale with a page of their own, category pills, a column of filters with counts, a sort and a "Show
  more". The filters are kept in the address, so the way back from a piece brings them, and a
  filtered shop can be sent to someone.
- **A piece:** pictures that follow the color, sizes that run low and sell out, a size guide in
  inches or centimeters, what to wear it with, and reviews you can search, sort, filter and add to.
  A size that is gone takes an email for when it's back.
- **The bag:** a drawer that opens on each add, a bag page with a free-shipping bar, and stock that
  goes down as orders are placed.
- **The checkout:** a form that lists what to fix, two ways to ship, saved addresses, gift wrap, promo
  codes and gift cards, and test cards only.
- **Gift cards:** pick an amount and a day to send it, and check what is left on one.
- **Orders:** the confirmation, tracking with no account, where the parcel has been, and returns or
  swaps with a label to save. Behind a sign-in, every order and the addresses you keep.
- **Repairs:** what gets mended and how long it takes, and a booking you can follow.
- **The rest:** search from anywhere with Ctrl+K or ⌘K, saved pieces with a link to share them, a
  help page that searches its answers, an About page, sign-up, sign-in and the error pages.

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
with orders in it, or make one of your own. The page viewer, the tab on the right edge, lists every
page and shows the emails the shop would have sent.

At the checkout, the test cards are listed under the card's fields. One goes through and one is
declined. Every number starts `0000`, and the field refuses a real card at its first digit.
The promo code is `WORNIN10`, and the gift card `HEM-7Q4M-DEMO` has something left on it. Track an
order with `HL-24816` and the demo account's email.

## Make it yours

- **What you sell** is `src/data/products.ts`: each piece with its colors, sizes, price, stock and
  text. The shop's sections are at the foot of the same file.
- **What shipping costs, the tax and the return window** are in `src/data/store.ts`.
- **The state** is in `src/stores.ts`: the bag, the saved pieces, the orders, what they took out of
  stock, and reviews written here. All of it is kept in the browser. To use a backend, replace
  `placeOrder` with a request, and read the stock and the orders from your API.
- **Returns, repairs, addresses and gift cards** are in `src/aftercare.ts`, `src/addresses.ts` and
  `src/gifts.ts`, in the browser too. A real store keeps them on its server, a gift card's balance most
  of all, and asks who is looking before it shows an order.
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
