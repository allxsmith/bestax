## League pieces: league-kit

`src/blocks/league-kit/` holds what the league blocks (the standings, the fixtures, the
scoreboard, the bracket and a team's header) are built with. Nothing in it is a section of a page
on its own.

- `LeagueTeam` is a team as every league block takes it: an `id`, a `name`, the two or three
  letters of its mark (`short`), its mark's color (`tone`, one of Bulma's colors or its soft
  shade, such as `warning-soft`), and an optional `detail` line.
- `LeagueProvider` goes round the app once and sets the look for every league block inside it:
  `shape`, a `patch` (a soft square with a stitched edge) or a `disc` (a circle with a ring), and
  `renderTeam`, which makes each team's name a link with the router's `Link`.
- `TeamMark` draws a team's letters on its color, at `small`, `normal`, `large` or `huge`. A
  screen reader skips it, so the team's name always goes beside it. `TeamName` is the two
  together, with an optional line under the name. `isClipped` keeps both to one line each, cut
  short with an ellipsis, for a table's cell.
- `FormChips` draws the last results, oldest first, from letters (`"WLWWW"`) or a list. A screen
  reader hears one line, "Last 5: won, lost, won, won, won". With no results it draws nothing.
- The stitched edge, the ring, the square chips and the clipped lines are the rules in `league-kit.css`: an Avatar's
  and a Tag's props draw the rest.
