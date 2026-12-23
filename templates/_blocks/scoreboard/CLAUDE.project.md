## A game's head: scoreboard

`src/blocks/scoreboard/` holds `Scoreboard`, the box at the top of a game's page, built on the
league kit: the two teams with large marks round a big score, a tinted row of facts, and the line
score in a table.

- `home` and `away` are the kit's `LeagueTeam`s, the home team on the left. `homeNote` and
  `awayNote` are the line under each name: a record, the bags a pair throws, "Visitors".
- With a `homeScore` and an `awayScore` the score shows, and the higher side wears a "Won" tag
  with a trophy (`wonLabel` changes the word). `isLive` is a game still on: the score shows and
  nobody has won. Without a score the board shows `versus` ("vs") in its place.
- `scoreLabel` is a small word under the score saying what it counts ("Games"), and `status` goes
  under that, such as a Tag saying "Final". Keep it short: on a phone it sits between the two
  teams, and a long one takes the names' room.
- `facts` are the row under the head, each an `icon` (a Font Awesome name) and its `text`, which
  can be a link: the date, the venue, the board or the sheet.
- `lineHeads` are the line score's headings with the total last ("1st", "2nd", "3rd", "T"), and
  `lineRows` a row for each team: its `team`, a figure in `cells` for each heading, and `won` for
  the row drawn semibold. The last column is bold on a tint. Left out, there is no table. `label`
  names the table to a screen reader.
- The names and the score are `Title`s, so the template's title font reaches them: set it once on
  `.title` in the template's stylesheet. The block names no font.
- `title` is a heading only a screen reader gets, at `level`, for a page the scoreboard heads:
  give it `level="h1"` there, such as "Bag Dads against Slide Rules".
- Names link the way the `LeagueProvider` says. A `Link` there takes `textColor="inherit"`, so a
  name keeps the title's color.
- On a phone each mark stands over its name, and the line score shows the marks alone, with the
  names kept for a screen reader.
- The block takes a `Box`'s other props, such as `mt="5"`.
- The head's three columns and its turn at a tablet, the total's tint and the lined-up digits are
  the rules in `scoreboard.css`.
