# Business KPIs

A live dashboard for a shop, from Signalmere, an invented monitoring app. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the store, channel and currency to show. What you pick stays in the page's address.
- **Today:** orders, revenue, conversion and the average order so far today, against yesterday up to
  the same time, with the payments that go through, the shoppers there now and the orders an hour
  over the range.
- **Checkout:** where today's checkouts stop, and the alert rules.
- **Products:** what's selling today, and what's left in stock with the emptiest first.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The shop, its currencies' rates and every figure are made up. A day's orders are its hours added up,
so the tiles, the charts and the tables agree. A day starts at midnight UTC, and times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev business-kpis`, which writes the project out
with its blocks, installs it and starts it.

## Your own shop

`src/data/shop.ts` lists the stores, the channels, the currencies and the products, and
`src/data/kpis.ts` answers for their figures. `salesOf` gives the pace of sales at a moment and
`daySales` what a channel sold in a day so far, orders and revenue both, so those two stand where the
queries to your orders go. `failing` is the share of card payments that fail, and `productRows` what
sold and what's left.
`src/useKpis.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
