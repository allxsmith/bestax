## Key figures: kpi-tile

`src/blocks/kpi-tile/` holds `KpiTile`, one figure in a box, built on bestax's `Stat`: its `label`,
the `value` (a number `format` writes, or text), the `change` since last time with an arrow and
the sign's color, a `description` such as "vs November", and an `icon` on a tint beside the label.

- A figure where up is bad news, such as churn, takes `changeColor="success"` for a fall.
- `live` puts a Live tag in the icon's place, for a figure the clock moves.
- `loading` shows a skeleton in place of the figure.
- The figure keeps to one line: where the tile is narrower than the figure at its size, as a
  phone's two tiles to a row or four beside a sidebar can be, it takes the size that fits rather
  than break mid-number, down to three quarters of its size. A figure that would need smaller
  wraps, so keep figures short: a compact one (`notation: 'compact'` in `format`, so $10.6M rather
  than $10,620,000) keeps its size in more tiles.
- The icon or the Live tag shares the label's line alone, so the figure and the notes have the
  tile's width. Give every tile in a row an icon or a Live tag, or give none of them one, and
  their figures start level. Keep a label short enough to sit beside its icon in the narrowest
  tile the layout gives it: where it wraps, its figure starts a little below its neighbors'.
- The tile fills its cell, and children go at its foot: a sparkline from the chart panel block,
  or a `Progress`. So the tiles in a row are one height and their sparklines end on one line,
  whatever each tile says above them.
- Lay a row of tiles out with `Grid` or `Columns`, two to a row on a phone, where they read best
  with `size="small"`. There the icon steps aside and the Live tag takes a line of its own under
  the figure, so the label keeps to one line. Keep a note to a few words, or it wraps beside a
  neighbor that doesn't.
