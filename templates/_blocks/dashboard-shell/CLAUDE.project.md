## A dashboard's working parts: dashboard-shell

`src/blocks/dashboard-shell/` is what a monitoring dashboard is made of, apart from what its
panels draw. A page wraps itself in `Dashboard`, then renders a `DashBar` and its `DashRows`.

- `Dashboard` holds the page's state, under an `id` that names it in the browser's storage: the
  time range, the refresh interval, which rows are folded and the layout a visitor has saved.
  `useDashboard()` reads it: `from` and `to` are the range's ends, and `live` says whether the
  clock is running. The clock is the live-data block's.
- `DashBar` is the bar: the title, the Live switch, the range picker, the refresh menu, the
  `variables` (each a label, a value, its options and an `onChange` the page owns), the Edit
  layout button and Copy link. On a phone the variables open in a modal.
- `signal(seed, options)` makes up a figure as a function of time, so every range shows the same
  past, and `useMoments()` gives the range's moments to draw it at, with their labels for a
  chart's x-axis. The last moment is the clock's latest tick, which is what moves on a live page.
- `percentile(spreads, share)` and `quickerThan(spreads, ms)` read made-up latencies: each spread
  is a rate, a median and how long its tail is, so a p95 and a heat map of buckets agree.
- Times are written in UTC by `formatClock`, `formatMoment` and `formatWindow`, and
  `windowTimes(from, to, points)` gives a chart its x-axis. A range that ends in the past stops
  the clock, and Resume brings it back to now.
- `DashRow` is a row that folds, with an `id` the app shell's row links go to. A link to a
  folded row opens it, and `#row/panel`, which the panel's menu copies, goes to a panel in it.
  Its panels render only while it's open. `useRowOrder(rows)` puts the shell's row links in the
  order a visitor has given the rows.
- `DashLine` is one line of panels, with each panel's share of the width in `sizes`. Below the
  desktop breakpoint the panels stack, or sit a few across with `tiles`, for a line of figures.
  Its `id`, and each panel's, name them in the saved layout, so keep them stable.
- `DashPanel` is the box: a title, an optional `info` tip, a `status` of `firing` or `pending`,
  and a menu. Pass `data` (columns and rows) and the menu shows it as a table and saves it as
  CSV, through the file-save block. `usePanel()` tells content whether it's full screen and
  whether its legend shows.
- Editing the layout: the bars between panels resize them, and the arrows on a panel and a row
  move it. Opening and closing the editor mounts a line's panels again, so keep what a panel's
  content must not lose, such as a filter, outside the `DashLine`. Save keeps the layout in `localStorage`, Cancel puts
  back the last saved one, and Reset goes back to the page's own.
- With a real backend, load each panel's figures for `from` and `to` when they change, and
  whenever `useLive().tick` moves.
