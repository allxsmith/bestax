# Server metrics

A monitoring dashboard for one server at a time, from Signalmere, an invented monitoring app. It's
built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

- **The bar:** the time range, with quick ranges and one of your own, how often the figures
  refresh, and a Live switch that pauses them. The environment, host, disk and interface you pick
  stay in the page's address, so a copied link opens on the same host.
- **Rows that fold:** an overview, then CPU, memory, disk, network, and processes and logs. The
  column down the side links to each, and marks one with an alert firing. Which rows are folded
  stays in your browser.
- **Panels:** gauges, trends, stacked areas, a heat map of the cores, a forecast of when a disk
  fills up, a table of processes that sorts, and a log that opens to its fields. A panel opens full
  screen, shows its figures as a table and saves them as CSV.
- **Your own layout:** Edit layout resizes the panels, and moves panels and rows.
- **A host that's gone quiet:** pick `worker-02` to see every panel with no data.

Every host, process and figure is made up. Each figure is worked out from the time in your browser,
so stepping back a range and on again shows the same past. Times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev server-metrics`, which writes the project out
with its blocks, installs it and starts it.

## Your own servers

`src/data/hosts.ts` lists the hosts and `src/data/metrics.ts` answers for their figures. Each
function there takes a host and the range's moments, or the time of the newest figures, and returns
the rows a panel draws, so it stands where a query to your metrics store goes. `src/useHost.tsx`
holds the host and the range the page is on, and is the place to load from: it already keeps the
panels in their loading state until a host's first figures arrive.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
