# Comettrail

An invented exchange for invented coins: the public site, and the trading app behind a sign-in.
It's built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

**It's a demo, with no real money.** Comettrail isn't an exchange, and none of its coins exist.
Every price comes from a seed and a timer in your browser, nothing is advice, and nothing you
type leaves your browser.

- **Home:** live prices, every coin in a table with its last seven days, and the card.
- **Coins:** a page for each coin, with its price over five ranges, what an amount of it costs
  with the fee, how each month moved, and the tale we made up for it.
- **Fees:** the one fee there is, a sum to try, every fee in two lists, and a year added up.
- **Security:** what guards the account, what to do when something looks wrong, and what the demo
  keeps in your browser.
- **Help:** short pages by topic, each on something the demo does, with a search over the public
  site on ⌘K or Ctrl K.
- **The card:** what it does, three cards beside each other with what a year of spending brings
  back on each, and an application that is always approved and comes to nothing.
- **Terms and notices:** the demo's own terms, privacy page, card terms and a page about risk.
- **Dashboard:** what the demo account holds at prices that move, how it's split, and the orders
  still waiting.
- **Markets:** every coin, filtered by the way it moved today or by the ones you watch.
- **Trade:** candles over four ranges, an order book that fills in a limit price when you pick a
  row, a heatmap of the whole market, and a ticket for limit and market orders. A market order
  fills right away, and a limit order when the price gets to it.
- **Orders:** every order, open, filled or canceled.
- **Wallets:** every coin and the demo dollars, what open orders hold, and how it's all split.
- **Deposit** and **Withdraw:** a button pretends that something arrived, and a coin goes out to a
  made-up address, with a fee, a limit for the day and a fresh check that it's you.
- **History:** trades, deposits, withdrawals and cashback, narrowed by kind, coin and time, and
  saved as a CSV file.
- **Card:** its limits, where it works, freezing it, asking for a new one, a virtual card whose
  number shows after a fresh check, a travel notice that opens other countries for a trip, and the
  coin its cashback lands in.
- **Accounts:** sign up, sign in with a password or a passkey, the security center and the error
  pages, from the auth kit.

**Live** in the header, and beside the prices on the public pages, pauses every number that moves, and
keeps them paused after a reload. The days count back from your own today, from one place,
`src/data/days.ts`. What you change stays in your browser, in IndexedDB, until **Reset the data** in
the app's sidebar puts it back.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev comettrail`, which writes the project out with
its blocks and scenes, installs it and starts it.

The sign-in page offers the demo's accounts.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the exchange. To use a
server, answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a
`.env` file, which leaves the mock out of the build.

The demo's clock runs in the page, so the page tells the mock what the market price is, and asks
it to fill an order once the price gets there (`src/composites/useFills.ts`). A server knows its
own prices: drop both, and never take a price from a browser.

## Images

The hero and the sign-in's picture are the comet-coin scene and the card is the card-art scene,
both from the bestax scene library and drawn as code. The favicon is a hand-written SVG drawn for
this template. `image-provenance.json` records them. The charts are drawn by bestax-charts from
the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
