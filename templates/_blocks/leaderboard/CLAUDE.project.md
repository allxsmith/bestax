## Rankings: leaderboard

`src/blocks/leaderboard/` holds `Leaderboard`, a ranked list, best first: sales reps by what
they've booked, students by their marks, teams by their points. It sits flush in a section box,
and its rows are divided edge to edge.

- Each of the `entries` has a `name`, which its avatar's initials come from, a `detail` line under
  it, an optional `value` (hidden on a phone, so put it in `detail` too if it matters there), and a
  `progress` in percent toward its goal, drawn as a bar with the figure beside it. Past 100 is
  past the goal, and the bar stays full.
- `label` names the list to a screen reader, and `goalLabel` says what the percentage is of, such
  as "of quota", so each bar reads as "Maya: 116% of quota".
- The bar is success at the goal, primary from 85%, warning from 70% and danger under that;
  `progressColor` sets your own steps.
- `renderName` makes each name a link, with a router's `Link`.
- `start` numbers a later page from where the first ended, and only place 1 wears the crown.
- `stacked` puts each bar under its name at every width, for a list in a narrow column such as
  a third of the page. On a phone it's always under it.
- `loading` shows skeleton rows, and `empty` is what shows with no entries, such as an
  `EmptyState`.
