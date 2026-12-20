# Sales analytics

The sales analytics of Tidewell, an invented company that sells payment and invoicing software to
small businesses: the team's view of where the quarter stands and where it lands. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.

- **Overview:** bookings against the target as they add up, with the forecast's range and last
  year's line, the reps' forecast call, key figures, the pipeline by stage, attainment on a map
  of the territories, the leaderboard and the wins as they land. In the demo, the biggest deals
  at negotiation close one by one, and the Live switch in the header pauses them.
- **Pipeline:** how the period's deals moved from stage to stage, new pipeline by source, how
  long open deals have sat at their stage, and the deals that stalled.
- **Deals:** every deal in a table with views, a search, filters, sorting and pages, and a form
  to add one.
- **Forecast:** the call from closed to best case, how it moved week by week, the outlook for
  next year with its ranges, and each rep's call, which you can change before the team's goes
  to the board.
- **Reps** and **Territories:** the team ranked, win rate against deal size, each rep's
  scorecard, and each territory against its target.
- **Accounts:** sign up, sign in with a password or a passkey, the security center and the error
  pages, from the auth kit.

The period and the territory at the top of each page set what every panel shows, and stay in
the page's address. Every person, business, territory and number is made up. The data is
generated from a seed in your browser, and a mock API answers the app's requests there too,
keeping what you change in IndexedDB.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev sales-analytics`, which writes the project out
with its blocks and scene, installs it and starts it.

Sign in as the demo owner, `avery.okonjo@example.com` with the password `lantern-harbor-42`, or
make an account of your own.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the sales data, which works
every figure out from the deals. To use a server, answer the same paths there, check the session
on each, and set `VITE_API_MOCK=off` in a `.env` file, which leaves the mock out of the build.
The auth kit's README, in `src/blocks/auth-kit/`, says the same for the account side.

## Images

The sign-in's picture is the city-skyline scene from the bestax scene library, drawn as code, and
the favicon is a hand-written SVG drawn for this template. `image-provenance.json` records both.
The territories are an invented land, drawn as flat shapes in `src/data/map.ts`. The charts are
drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
