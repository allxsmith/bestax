# Frostmere Valley

The site of a youth hockey league, built from nothing with [bestax-bulma](https://bestax.io): teams
by age group, the season's schedule with every rink and how to get there, results with a game sheet
for each game, standings and leaders, tournaments, news, and registration for next season behind a
family's sign-in. The league, its valley, its towns, its rinks, its coaches and its players are
invented.

## How it treats its players

They are children, so the site shows what a careful league would. A player is a first name, a last
initial and a jersey number, with no photo and no birth date on a public page. The youngest group
has a schedule and rosters and nothing else: no scores, no standings and no stats, anywhere on the
site. Keep both when you make it yours.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev youth-hockey-league`, which writes the project
out with its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the age groups, this weekend's games, a table, the latest results, the next
  tournament, the news, and registration.
- `/teams/<group>` and `/teams/<group>/<town>`: an age group's teams, and a team's roster, staff,
  schedule and season.
- `/schedule/<group>`: the season by day, with team and rink filters.
- `/results/<group>` and `/results/<group>/<game>`: finished games, and a game's sheet with its
  scoring, shots, goalies and penalties.
- `/standings/<group>`: the table with its playoff line, and the leaders. The youngest group's
  page says why it has none.
- `/rinks`: each rink with its address, directions and parking.
- `/tournaments` and `/tournaments/<tournament>`: the tournaments, and one with its pools and
  bracket.
- `/news` and `/news/<article>`: the league's news.
- `/register`, `/register/check` and `/register/done`: the registration form, the form with things
  to fix, and what a family sees once it is sent.
- `/family`: a family's players, their week and their volunteer hours.

Registration and the family's page sit behind the sign-in pages.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares.
- `src/data/` is the league. `league.ts` holds the age groups, towns, rinks and rosters.
  `season.ts` makes up each game's sheet from a seed, and counts the tables, records and leaders
  from those sheets. `content.ts` holds the news and the tournaments, and `dates.ts` works every
  date out from the day the page is opened. Swap them for your league's own.
- `src/store.ts` keeps what a visitor picks and sends in the browser's `localStorage`, and nowhere
  else. A real registration holds a child's birth date and health notes: send it to your server,
  and don't keep it in the browser.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the standings, the fixtures, the scoreboard, the bracket and the rest), and
  `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the rules the components can't set: the titles' typeface and the red line
  under the navbar.
- Titles are set in Barlow Condensed, from its Fontsource package, and icons are Font Awesome, from
  its npm package.

## Images

The night scene on the home page and beside the sign-in pages and each article's drawing come from
the bestax template library, drawn by code as React components in `src/scenes/`, and the favicon is a hand-written
SVG. No photo or stock image was used, and no picture shows a child. `image-provenance.json`
records each one.
