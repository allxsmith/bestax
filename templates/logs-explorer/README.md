# Logs explorer

Every service's log lines in one place, from Signalmere, an invented monitoring app. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.

- **The bar:** the time range, how often new lines land, a Live switch that pauses them, and the
  environment to read. What you pick stays in the page's address, the query with it.
- **The query:** `service:checkout-api and level:error,warn and "timed out"`. A field takes one value
  or several, and any field a line has works, such as `order:81-4402` or `trace:`.
- **Volume:** the matching lines by level over the range.
- **Lines:** the newest matching lines, each opening to its fields, beside a box for every level,
  service and host with the lines it has. A box changes the query, and so does Only this request.
- **Patterns:** the lines that repeat, with the parts that change in them marked, and the alert rules.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The services and every line are made up. The lines are written a minute at a time and a minute always
holds the same ones, so every count on the page is a count of them. Two days are kept. Times are in
UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev logs-explorer`, which writes the project out
with its blocks, installs it and starts it.

## Your own logs

`src/data/lines.ts` writes the lines: `linesBetween` stands where the query to your log store goes,
and the counts read what it returns. `src/data/patterns.ts` lists what the services write, and
`src/data/query.ts` reads and writes the query. A store that searches for itself can take the parsed
terms instead of the whole range. `src/useLogs.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
