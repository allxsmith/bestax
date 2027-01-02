## The made-up company: skelderby-world

`src/blocks/skelderby-world/` holds Skelderby Ferries, an invented company: its teams, services,
packages and open security findings, as they stand on Monday, April 12, 2027, at 09:00. It draws
nothing.

- `COMPANY`, `ME`, `NOW`, `TEAMS`, `SERVICES`, `PACKAGES`, `FINDINGS`, `SEVERITIES`, `SOURCE` and
  `PROMISE` are the lists, and `SHORT` has a few words for each finding, for where its title won't
  fit.
- `team(id)`, `service(id)` and `finding(id)` look one up, `teamOf(finding)` names the team that
  mends it, and `due(finding)` is when the company promises it's fixed by.
- `md`, `wd`, `words`, `low`, `s` and `sum` write dates and counts. Dates are UTC, so a page says
  the same day everywhere. `rng(seed)` gives the same numbers each time, for a made-up history.
- Work every total, date and sentence out from the lists. Typed in beside them, it goes wrong with
  the first finding someone adds.
- To show a company of your own, replace the lists in `world.ts` and keep their types, or load
  them from your own tracker and hand them on in the same shapes.
