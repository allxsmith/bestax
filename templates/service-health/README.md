# Service health

A monitoring dashboard for the services behind a shop, from Signalmere, an invented monitoring app.
It's built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the environment, service and region to show. What you pick stays in the page's address.
- **Signals:** requests, errors, the time 95% of requests take at most, and how much of the
  failures a 30-day goal allows have been spent.
- **Services:** a table that sorts and opens with the worst first, beside a heat map of every
  request by how long it took.
- **Failures:** each service's error rate, and failed requests by status. A release that broke one
  service is marked on both.
- **Dependencies:** what calls what, how often, and how those calls go.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The services and every figure are made up. Each service's latency is one spread of requests, and
the heat map and the p95 figures are both read from it, so they agree. Times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev service-health`, which writes the project out
with its blocks, installs it and starts it.

## Your own services

`src/data/services.ts` lists the services, their regions and what each one calls, and
`src/data/health.ts` answers for their figures. Each function there takes what's on show and the
range's moments, or the time of the newest figures, and returns the rows a panel draws, so it
stands where a query to your metrics store goes. `src/useHealth.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
