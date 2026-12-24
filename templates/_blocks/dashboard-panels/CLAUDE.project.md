## What the panels hold: dashboard-panels

`src/blocks/dashboard-panels/` is the content of a dashboard-shell `DashPanel`. Each piece
reads `usePanel()`, so it grows when its panel is full screen and hides its legend when the
panel's menu says so.

- `StatBody` is one figure with a unit, a note and a `trend` drawn under it. `GaugeBody` is a
  ring that fills to a value. Both take the tone their `thresholds` give: `toneOf(value,
thresholds)` is success, then warning, then danger, with `below` for figures where low is bad.
- `TimeSeries` draws series over time on bestax-charts' `ComposedChart`: lines, areas or bars,
  stacked by `stackId`, with a `threshold` line and `marks` such as a deploy, whose labels are left out where they'd overlap. Its rows keep
  the time under `time`. `height` is the least it takes: it fills a panel made taller by the one
  beside it. Under it sits a table of each series' mean, highest and latest value.
  `stacked(id, lines)` stacks lines as areas, and `mirrored` draws one below the zero line, as
  what goes out under what comes in, while its rows stay positive. `seriesData(data, series)` turns the same rows into a panel's `data`.
- `BarGauge` is a bar per row, `HeatGrid` a heatmap, and `CellBar` a value with a thin bar for
  a table's cell.
- `LogList` shows log lines that open to their fields, with `actions(line)` under them for what
  to do with one. `LevelTag` is the level, and `AlertList` shows alert rules, firing ones first. It writes the state before `since`, so give
  that as `6 min` and the list says `pending for 6 min`.
- `watch(figure, { limit, hold, at })` gives an alert rule its state, value and age from the
  figure it watches: pending once it's over `limit`, firing once it has stayed there for `hold`
  minutes. `firingIn(rules, row)` counts the ones firing in a row.
- `PanelLoading`, `PanelEmpty` and `PanelError` are a panel's three other states. Show one in
  place of the content, never a chart of zeros.
- Every chart needs a `label`, which names it for a screen reader, and takes its colors by
  Bulma name (`primary`, `danger`, `info-60`), so it follows the color scheme.
