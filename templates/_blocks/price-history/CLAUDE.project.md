## A price over time: price-history

`src/blocks/price-history/` holds `PriceHistory`, a chart of a price in a section box: candles with
volume, or a line.

- `points` are the range's candles, oldest first: a `time` as the axis writes it, `open`, `high`,
  `low`, `close` and, for the bars under them, `volume`. `type="line"` draws each point's close.
- `label` names the chart for a screen reader, which reads its points as a table.
- `ranges`, `range` and `onRange` add the switch between ranges. The page loads each range's
  points, so the block draws whatever it is handed.
- `figure` writes the latest close over the chart, with its change since the range's first open.
- `formatPrice` and `formatVolume` write the numbers, and `referenceLines` draws a line across
  the chart, such as an open order's price.
- The charts are bestax-charts' `CandlestickChart` and `AreaChart`, so they follow the theme's
  colors and the color scheme.
