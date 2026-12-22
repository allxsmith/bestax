# Clovermead Cornhole

The site of a county cornhole league, built from nothing with [bestax-bulma](https://bestax.io):
standings, the season's schedule, every match frame by frame, team and player pages with their
numbers, a playoff bracket, leaderboards, sign-up for next season, and score entry behind a
sign-in. The league, its county, its teams, its throwers and its venues are invented, and the rules
page is our own short summary in plain words.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev cornhole-league`, which writes the project out
with its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: playoff night, both division tables, the last league night's scores, the
  season in numbers, who is throwing well, the sponsors, and next season's sign-up.
- `/standings`: both divisions, with the playoff line and how ties are broken.
- `/schedule`: the season by night, with team and venue filters.
- `/schedule/<match>`: a match with its score, each game frame by frame with every bag, a chart of
  the race to 21, and each thrower's totals.
- `/teams` and `/teams/<team>`: the teams, and a team's record, players and results.
- `/players` and `/players/<player>`: a table to sort, search, filter and save as a CSV file, and a
  thrower's season with their points a frame by week and where their bags land.
- `/playoffs`: the bracket, how the playoffs work, and past champions.
- `/leaders`: the leaderboards, for the season or the last four weeks.
- `/join`: the team sign-up form. `/join/check` is the form with things to fix, and `/join/done`
  what a team sees once it has signed up.
- `/rules`: the rules in plain words.
- `/admin`: score entry for the league's admin, frame by frame, as a practice run saved in the
  browser. It sits behind the sign-in pages, whose page says how to get in to the demo.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares.
- `src/data/` is the league. `league.ts` holds the teams, players, venues and sponsors.
  `season.ts` plays the season out frame by frame from a seed, so the standings, the box scores and
  every leaderboard are counted from the same frames. `dates.ts` works every date out from the day
  the page is opened. Swap the three for your league's own.
- `src/data/store.ts` keeps what the forms save in the browser's `localStorage`, and nowhere else.
  Swap it for your API.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the standings, the fixtures, the scoreboard, the bracket and the rest), and
  `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the rules the components can't set: the titles' typeface and the current
  tab's color.
- Titles are set in Fredoka, from its Fontsource package, and icons are Font Awesome, from its npm
  package.

## Images

The scene on the home page and beside the sign-in pages comes from the bestax template library,
drawn by code as a React component in `src/scenes/`, and the favicon is a hand-written SVG. No
photo or stock image was used. `image-provenance.json` records each one.
