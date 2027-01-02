# Financial planner

A demo of a financial planner from Hedgestile, an invented app. It plays a plan a thousand times,
month by month, each with its own luck, and draws the runs as a line of hills with a stile for each
goal. It's built with [bestax](https://bestax.io), React components for Bulma v1, its charts with
bestax-charts and its forms with bestax-forms.

**It's a demo, not financial advice.** Every person and figure is invented, and "80 of 100" counts
the demo's own runs. See [A plan of your own](#a-plan-of-your-own) before you build on it.

- **The plan:** how many runs hold, three goals with what would move each, what moves the plan most,
  and one run to walk, a rough, a middling or a good one.
- **What if:** six sliders over the same runs of luck, so what changes is the plan and not the dice.
  What's tried is in the page's address, and can be kept as a version and put in use.
- **A goal:** when it's reached, what changes that, and what happens after. One of them falls short.
- **Today, Budget and Debts:** what's owned and owed, where a month goes, which limits were passed,
  and two ways to pay the debts down.
- **What we assume:** every guess the runs are built on, to change.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev hedgestile`, which writes the project out
with its blocks, installs it and starts it.

## A plan of your own

- `src/plan/figures.ts` holds every figure: what's owned, owed, earned and spent, the plan, what's
  assumed, and the range each may be in. Swap them and the pages follow.
- `src/plan/model.ts` is the arithmetic. It keeps to today's dollars, draws its luck from a fixed
  seed, and has no taxes, raises, fees or rules of any country's pensions. A planner people lean on
  needs those, and somebody qualified to check them.
- `src/plan/write.ts` and `src/plan/goals.ts` write the sentences, each worked out from the plan, so
  none can disagree with a chart.
- `src/plan/state.ts` keeps what a visitor changes in this browser's storage, and sends nothing. It
  says where to load and save a plan on a server instead.

The colors are in `src/index.css`, in Bulma's variables.

## Images

The favicon, and the mark in the bar across the top, are a hand-written SVG drawn for this template,
and `image-provenance.json` records it. The hills are a chart of the runs, and the icons are Font
Awesome's free set.

## License

MIT, as `LICENSE` says.
