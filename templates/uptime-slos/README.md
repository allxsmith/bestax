# Uptime and SLOs

A dashboard for uptime checks and the objectives measured on them, from Signalmere, an invented
monitoring app. It's built with [bestax](https://bestax.io), React components for Bulma v1, and its
charts with bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the team, the window the objectives are measured over and where the checks run from. What you pick
  stays in the page's address.
- **Objectives:** what's left of each one's error budget, and how it has done against its goal.
- **Checks:** a bar a day for ninety days of every check, or the last thirty on a phone.
- **Burn rate:** how fast the budget that's going fastest is being spent, against the rate that pages
  someone.
- **Incidents:** what happened, how long it lasted and how many minutes it failed for.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The checks, the incidents and every figure are made up. A budget, a check's bars and a burn rate all
come from the same list of incidents, so they agree. Times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev uptime-slos`, which writes the project out
with its blocks, installs it and starts it.

## Your own checks

`src/data/checks.ts` lists the teams, the checks, the objectives and the incidents, and
`src/data/uptime.ts` answers for their figures. Most of them ask `minutesBroken` how much of a
check's traffic failed between two moments, so that is the first one to put a query to your own store
behind. `src/useUptime.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
