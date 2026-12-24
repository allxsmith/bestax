# Database

A monitoring dashboard for a database cluster, from Signalmere, an invented monitoring app. It's
built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the cluster, instance and database to show. What you pick stays in the page's address.
- **Overview:** queries, transactions, connections, cache hits, how far the replicas are behind and
  the last deadlock, over queries by kind and the largest tables. The last vacuum is marked.
- **Queries:** the last hour's statements, the slowest first, and how many queries run at once by
  what they are busy with.
- **Replication:** each replica's lag, and every instance. One cluster has a replica that stopped
  applying changes, so its alert fires.
- **Storage:** dead rows by table, which grow until a vacuum clears them, and every table's size.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The clusters and every figure are made up. The totals, the split by kind and the shares of time are
all counted from the same statements, so they agree. Times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev database`, which writes the project out
with its blocks, installs it and starts it.

## Your own databases

`src/data/clusters.ts` lists the clusters with their instances, statements and tables, and
`src/data/database.ts` answers for their figures. Each function there takes what's on show and the
range's moments, or the time of the newest figures, and returns the rows a panel draws, so it
stands where a query to your database's own statistics goes. `src/useDatabase.tsx` holds what the
page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
