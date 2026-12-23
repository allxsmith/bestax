# Vanecrest

An invented prediction market: questions with a price, charts of how the chance has moved, an
order book, and a play-money portfolio. It's built with [bestax](https://bestax.io), React
components for Bulma v1, and its charts with bestax-charts.

**It's a demo, with no real money.** The balance is play money. There is nothing to pay in or take
out, no wallet and no card. Every market is about an invented place, team or thing, and every
trader is invented too. Every price comes from a seed and a timer in your browser, and nothing you
type leaves it.

- **Markets:** the featured ones, big movers, what closes soon, and every market by topic, sorted,
  filtered, and as cards or a list.
- **A market's page:** the chance over time, its order book, trades, holders and comments, the
  rules it resolves by, and a ticket that buys or sells Yes and No at the market's price or at a
  limit.
- **Activity:** the trades, new markets and results, as they happen.
- **Leaderboard:** the demo's traders by profit, volume or accuracy, and your own place.
- **How it works:** what a price means, and how a market resolves.
- **Portfolio:** what you hold, your open orders, your history, and winnings to claim.
- **Accounts:** sign up, sign in with a password or a passkey, the security page and the error
  pages, from the auth kit.

**Live** in the band at the top pauses every number that moves, and they stay paused after a
reload. What you change stays in your
browser, in IndexedDB, until **Reset the demo** puts it back.

## How the numbers agree

`src/data/engine.ts` works a market's chance out from its seed and the clock, and the chart, the
order book, the Yes and No prices and the portfolio all read it from there. A Yes costs its chance
in cents, and a No costs what is left of a dollar and a cent, the spread. The account is a list of
trades in whole cents (`src/data/account.ts`), and the cash, the positions and the value over time
are all added up from that list.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev vanecrest`, which writes the project out with
its blocks and scenes, installs it and starts it.

The sign-in page offers the demo's accounts.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the market. To use a server,
answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a `.env`
file, which leaves the mock out of the build.

The demo's clock runs in the page, so a trade tells the mock what time it is, and the page asks
for an open order to be filled once its price comes. A server knows its own prices and fills its
own orders: never take either from a browser.

## Images

The picture on **How it works** and on the sign-in pages is the weathervane scene from the bestax
scene library, drawn as code. The favicon is a hand-written SVG drawn for this template.
`image-provenance.json` records it. The charts are drawn by bestax-charts from the data, and the
icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
