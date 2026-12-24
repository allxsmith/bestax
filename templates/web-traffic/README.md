# Web traffic and CDN

A monitoring dashboard for a site's traffic and the cache in front of it, from Signalmere, an
invented monitoring app. It's built with [bestax](https://bestax.io), React components for Bulma v1,
and its charts with bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the site, edge region and kind of content to show. What you pick stays in the page's address.
- **Traffic:** requests, bandwidth, visitors, the share answered from the cache and the time to the
  first byte, with requests by status and by region.
- **Cache:** the share of each kind of content the cache answers, and what it did with every
  request. A purge that emptied it is marked, and you can watch it fill again.
- **Top paths:** a table of the most requested paths that sorts.
- **Origin:** what reaches the origin, how long it takes to answer, and the alert rules.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The sites and every figure are made up. Everything on the page is a sum over one list of paths, so
the tiles, the charts and the table agree whichever region or content you pick. Times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev web-traffic`, which writes the project out
with its blocks, installs it and starts it.

## Your own site

`src/data/sites.ts` lists the sites, their edge regions and their paths, and `src/data/traffic.ts`
answers for their figures. `samplesOf` says what every path was asked for at a moment, and the other
functions add that up into the rows a panel draws, so they stand where the queries to your metrics
store go. `src/useTraffic.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
