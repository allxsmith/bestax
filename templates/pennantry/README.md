# Campaign spending

A marketing dashboard for one decision, from Pennantry, an invented app: with
thirteen days of October and $12,000 left, where should the money go? Otterholt Cabins, an invented rental company, runs
eight campaigns, and the page shows what each one made or lost and what the next dollar should bring.
It's built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

- **The decision:** the plan the season started with, a better split, and what each should bring by
  the end of the month. It's an estimate, and the page says so.
- **Campaign by campaign:** a line for each, on one scale, above zero in the weeks that made money
  and below it in the weeks that lost some. Move a campaign's share up or down by $100 and the
  estimate follows. Show 13 weeks or the last four by the day, one kind, or what has ended.
- **The next $100:** what more money should bring back from each campaign, against the line where it
  pays for itself.
- **A page for each campaign:** its weeks, what the same money brought in early and late, what ran in
  any week, and how many visits became bookings.

What you pick stays in the page's address. The company, its campaigns and every figure are made up,
and so is the moment: Monday, October 19, 2026, 09:00.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev pennantry`, which writes the project out
with its blocks, installs it and starts it.

## Your own campaigns

`src/data/season.ts` names the campaigns, what each one ran and is planned to
get, the budget and what a booking is worth.
`src/data/ledger.ts` makes up the season: replace `readLedger` with your own rows, a day of a
campaign's piece each. `src/data/figures.ts` adds them up and holds the estimate: `most`, `half` and
`pullNext` say how a campaign answers to money, so fit those to your own results before you trust
where it sends yours. `src/data/write.ts` writes the figures. The words over the
decision, in `src/composites/Decision.tsx`, name these campaigns, so write your own there.

The colors are in `src/index.css`, in Bulma's variables, with one for money made and one for money
lost.

## Images

The favicon, and the mark in the bar across the top, are hand-written SVG drawn for this template,
and `image-provenance.json` records the favicon. The charts are drawn by bestax-charts from the data,
and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
