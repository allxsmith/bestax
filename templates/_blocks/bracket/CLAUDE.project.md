## The playoff bracket: bracket

`src/blocks/bracket/` holds `Bracket`, a single-elimination bracket built on the league kit: each
round a column of matches joined by lines to the match its winners meet in, and the champion's
place after the last.

- `rounds` run first to last. Each has an `id`, a `name` ("Semifinals"), an optional `when` under
  it, and its `matches` top to bottom. A round has half the matches of the one before, and each
  pair of matches feeds one match of the next round, in order: eight teams are rounds of four,
  two and one match, four teams two and one, two teams a single match.
- A match has an `id`, a `top` and a `bottom` side, an optional `note` over its card (when and
  where it's played), and `live` for one being played, which puts a dot before the note.
- A side has its `team` (the kit's `LeagueTeam`), a `seed`, a `score` and `won`: `true` draws it
  bold on a soft green row with a caret, which a screen reader hears as "Winner", and `false`
  draws it grey with a faint mark. Leave `won` out of both sides until the match is decided. A
  side with no team yet shows its `placeholder` in italics, such as "Winner of semifinal 1".
- `champion` is any node for the last column, such as a `Box` with a trophy `Icon` and the
  winner's name, under the heading `championLabel`. Left out, the bracket ends at the final.
- On a phone the rounds are `Tabs`, one round at a time, with `champion` under them,
  its heading over it.
  `defaultRound` is the `id` of the round a phone opens on, such as the one being played.
- `label` names the bracket to a screen reader: the box it scrolls sideways in when a tablet
  can't fit every round, and the tabs on a phone.
- `level` is the heading level of the rounds' names, `h3` unless you say.
- Team names link the way the league's `LeagueProvider` says. `renderScore` makes a score a link
  to its game. Left out, a score is plain text.
- The joining lines, the cards' edges and the cut-short names are the rules in `bracket.css`.
  The lines rely on each round halving the one before, so don't hand it a round that doesn't.
