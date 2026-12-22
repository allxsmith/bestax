## A day's games: fixtures

`src/blocks/fixtures/` holds `Fixtures`, one day's games in a box, built on the league kit: a
tinted head, then each game with its time, the two teams round the score or a status, and where
it is played. A schedule page is one `Fixtures` per day, and so is a results page.

- `title` is the day or the round, a heading at `level`. `tag` goes after it (a Tag saying
  "Tomorrow") and `note` at the head's other end (the venue and the first start).
- `fixtures` are the games in order. Each has an `id`, its `time` as it's shown, an optional
  `label` beside it ("Semifinal 1", "Board 3"), the `home` and `away` teams (the kit's
  `LeagueTeam`), its `venue`, and optionally a `venueDetail` line ("Sheet A") and a `warning` line
  under that (a snow delay).
- A game with a `homeScore` and an `awayScore` is played: the score shows in a tinted pill with
  `status` under it ("Final", "OT"), the winner's name is semibold and says "won" to a screen
  reader, and the loser's is grey. A tie marks nobody, so say it in `status`.
- A game without a score shows `versus` between the teams ("vs", or "at" for a league that lists
  the visitors first), or its `status` in that place, such as a Tag saying "Postponed".
- Names link the way the `LeagueProvider` says. A `Link` there takes `textColor="inherit"`, so a
  loser's name stays grey. `renderScore(fixture, score)` makes a score a link to its game, and
  `renderVenue(fixture, name)` a venue a link. Left out, both are plain text.
- In a list about as wide as a desktop's page a fixture is one row. In a narrower one, on a phone,
  a tablet or in a column, it stacks, and `stacked` stacks it at every width.
- `empty` shows under the head on a day with no games. With neither, the head stands alone, for a
  day off whose `note` says why.
- The block takes a `Box`'s other props, so `mt="5"` spaces one day from the next.
- The grid a fixture is laid out on, the one-line names and the lined-up digits are the rules in
  `fixtures.css`.
