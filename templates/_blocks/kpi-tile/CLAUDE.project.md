## Key figures: kpi-tile

`src/blocks/kpi-tile/` holds `KpiTile`, one figure in a box, built on bestax's `Stat`: its `label`,
the `value` (a number `format` writes, or text), the `change` since last time with an arrow and
the sign's color, a `description` such as "vs November", and an `icon` on a tint at the corner.

- A figure where up is bad news, such as churn, takes `changeColor="success"` for a fall.
- `live` puts a Live tag in the icon's place, for a figure the clock moves.
- `loading` shows a skeleton in place of the figure.
- On a phone the icon steps aside so the figure has the tile's width, and two tiles to a row
  read best with `size="small"`.
- Children go under the figure: a sparkline from the chart panel block, or a `Progress`.
- Lay a row of tiles out with `Grid` or `Columns`, two to a row on a phone.
