## The league table: standings

`src/blocks/standings/` holds `Standings`, a league table built on the league kit: each team's
place, its mark and name, the columns its sport counts, and its last results. It sits flush in a
section box.

- `columns` are the sport's own: each has a `key`, a short `label` ("W", "Pct") and a `title`
  saying what it stands for, which a screen reader reads in place of the label. `ColumnHead` draws
  the pair, for a table of your own. A column with `onPhone` stays on a
  phone, and the rest show from a tablet up, so mark the three or four that matter most.
- `rows` are the teams in order. Each has its `team` (the kit's `LeagueTeam`, whose `detail` is
  the line under the name), its `values` by column key, any node, so a difference can be colored,
  its `form` as letters, oldest first ("WLWWW"), which shows on a desktop once a team has some, and an optional `badge`
  after the name, such as a seed's Tag, which shows from a tablet up.
- `sortedBy` names the column the order comes from, drawn bold, most first unless `sortDirection` is
  `ascending`, as games behind is. The block doesn't sort: hand it the rows in order.
- `cutAfter` draws a line under that many of the rows, saying `cutLabel` ("Playoff line").
- `label` names the table to a screen reader, and names the box it scrolls in when a narrow
  screen can't fit it.
- `start` numbers a table that carries on from another, and `empty` is what shows with no rows.
- On a phone a team's name wraps, so it is always whole, and only the line under it is cut short.
  From a tablet up a name too long for its cell ends in an ellipsis. That, the closer columns on a
  phone, the lined-up digits and the dashed cut line are the rules in `standings.css`.
