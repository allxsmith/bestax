# Building energy

A dashboard for a building that makes, keeps and buys its own power, from Daylarder, an invented
energy app. Quernhouse, an invented building with a bakery, two workshops and a café, has a solar
roof and a battery, and the page answers what whoever runs it asks: will the battery last the night,
where did the power go, and what did it cost? It's built with [bestax](https://bestax.io), React
components for Bulma v1, and its charts with bestax-charts.

- **Tonight:** what the battery holds and how it runs down to the morning's bake. Move the start of
  the ovens and the plan, its chart and what it costs are worked out again.
- **The day, half hour by half hour:** what was used and where it came from above the line, what the
  roof made to spare below it, with the rest of today as planned. Press a bar, or use the arrows and
  the list, to read a half hour circuit by circuit. Seven and 28 days show a bar a day.
- **Where it went and what it cost:** the flows from the roof, the battery and the grid to every
  circuit, and the steps from the full price to the bill.
- **A page for each circuit:** every hour for two weeks, the stretches above what is usual, and a
  day's hours in a chart and a table.

What you pick stays in the page's address. The building, its circuits and every figure are made up,
and so is the moment: Thursday, June 18, 2026, 16:30.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev daylarder`, which writes the project out
with its blocks, installs it and starts it.

## Your own building

`src/data/building.ts` names the circuits, their groups, the battery and the prices.
`src/data/meter.ts` makes up the readings: replace `readMeter` with your own meter's half hours, and
`planFor` with your forecast. `src/data/figures.ts` adds them up.
The readings are tenths of a kWh, and money is worked out to the cent for each half hour, so every
card, chart and table is a sum of the same parts, and they agree. `src/data/write.ts` writes them.

The colors are in `src/index.css`, in Bulma's variables, with one for each source of power.

## Images

The favicon, and the mark in the bar across the top, are a hand-written SVG drawn for this template,
and `image-provenance.json` records it. The charts are drawn by bestax-charts from the data, and the
icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
