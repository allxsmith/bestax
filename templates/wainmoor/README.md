# Delivery vans

Wainmoor, an invented depot, on the board its dispatcher keeps open all day. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with
`@allxsmith/bestax-charts`. It answers one question: which vans will finish late, and what can
still be done about it.

- **The board:** sixteen vans down, the day across, and each cell's color says how far behind its
  plan the van ran then, or is expected to. The minutes can be written in the cells, and the list
  narrowed to a yard.
- **The move:** the latest van gives stops to the van whose round is next to it. The panel says what
  that changes, "Move the stops" makes it, and every page then agrees: the board, the cards, the
  charts, both vans' pages and the list of stops. "Undo the move" puts the day back.
- **A van:** its round against its plan, where its minutes went, and its stops.
- **Stops:** every stop today, and the failed ones of the last four weeks, narrowed by status, hour,
  yard, van or reason. A bar on a chart opens the stops it counts, and so does the name under or
  beside it, for a keyboard.

Every van, driver, address and figure is made up. Nothing is sent anywhere, and a reload starts
from the day as it was planned.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev wainmoor`, which writes the project out with its
blocks, installs it and starts it.

## Your own vans

The board shows one moment, `NOW` in `src/data/day.ts`, and works every figure out from the stops, so
nothing has to be kept in step by hand.

1. Give `src/data/vans.ts` your vans, and `NEXT_ROUND` the rounds whose vans can meet.
2. Have `plannedStops` in `src/data/day.ts` return your own stops, each with when it was planned, when
   the van reached it or is expected, and the hour that was promised.
3. Read the clock in place of `NOW`, and work the day out again as it moves.
4. `bestMove` tries each run of stops the latest van could give away and picks the one that misses
   fewest. It takes a guess at the driving, so put your routing service there.
5. Send the move to your server from `makeMove` in `src/board.tsx`, and take it back in `undoMove`.
6. Fill `src/data/history.ts` from your own records.

## Images

Wainmoor's mark is a wagon wheel, drawn as code for this template in `src/composites/Mark.tsx`. The
favicon is the same wheel, a hand-written SVG that `image-provenance.json` records. The icons are Font
Awesome's free set, and the type is Barlow and Barlow Condensed, under the SIL Open Font License.

## License

MIT, as `LICENSE` says.
