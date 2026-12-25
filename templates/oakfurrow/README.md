# Oakfurrow

An invented brokerage for shares in invented companies and funds: the public site, and the
investing app behind a sign-in. It's built with [bestax](https://bestax.io), React components for
Bulma v1, and its charts with bestax-charts.

**It's a demo, with no real money.** Oakfurrow isn't a broker, and none of its companies or funds
exist. Every price comes from a seed and a timer in your browser, nothing is investment advice,
and nothing you type leaves your browser.

- **Home:** what the brokerage lists at live prices, and the card.
- **Stocks:** every company, what it does and how it moved, and each sector day by day.
- **Funds:** what each one holds, costs and swings, up to three of them side by side, what one is
  made of, and what its cost comes to in a year.
- **Pricing:** three plans, how much room each has, and which one fits what you'd use.
- **Card:** how a purchase buys a sliver of a share, a year of them, and the terms.
- **Open an account:** a form in steps, from a name to a first deposit. It starts the demo over with
  the account it opens, and it never asks for a number that opens a real one.
  The card comes with the account, and the sign-in is made in the name you gave.
- **Research:** notes on how the invented companies and funds work, with charts, and on the words
  brokers use. None rates a share.
- **Help and agreements:** answers by topic with a search over all of them, and what the account and
  the card agree to.
- **Portfolio:** what the shares are worth now and were worth over the last months, how they're
  split, what each cost, and your first watchlist.
- **Stocks in the app:** every company and fund, or only the funds, or the ones you watch or hold.
- **A stock's or fund's page:** its price over four ranges against the index, its figures, a heatmap
  of the sectors, and a ticket that buys and sells in dollars or in shares, now or at a price you
  set.
- **Watchlists:** lists of your own, as many as your plan keeps. Name them, fill them and delete
  them.
- **Activity:** the orders that wait for their price, how far each has to go, and every trade.
- **Plan:** the one you're on, and what it has room for.
- **Transfers:** demo dollars in and out, once, or in every month on a day you pick.
  Money out asks for a fresh check that it's you.
- **Tax documents:** three years of sales, dividends and card rewards, each saved as a CSV. None is
  a tax form, and each one says so.
- **Your card:** freeze it, set what it may spend, order a new one for one that's lost, stolen or
  damaged, and pick what its rewards buy. A virtual card shows its number after a fresh check, and a
  travel notice opens other countries for a trip.
- **Accounts:** sign up, sign in with a password or a passkey, the security center and the error
  pages, from the auth kit.

**Live** in the header, and beside the prices on the home page, pauses every number that moves, and
keeps them paused after a reload. What you change stays in your browser, in IndexedDB, until
**Reset the data** in the app's sidebar puts it back.

The market's calendar, in `src/data/days.ts`, runs up to the visitor's own today and skips the days
it's shut, so nothing in the demo is dated in the future. A chart of one day ends at the time it is
now, or at the end of the last day the market opened.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev oakfurrow`, which writes the project out with
its blocks and scenes, installs it and starts it.

The sign-in page offers the demo's accounts.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the brokerage. To use a
server, answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a
`.env` file, which leaves the mock out of the build.

The demo's clock runs in the page, so a trade tells the mock what the price is, and the page fills
the orders that wait, in `src/composites/Fills.tsx`. A server knows its
own prices: never take one from a browser.

## Images

The hero and the sign-in's picture are the sapling-on-a-chart scene and the card is the card-art
scene, both from the bestax scene library and drawn as code. The favicon is a hand-written SVG
drawn for this template. `image-provenance.json` records them. The charts are drawn by
bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
