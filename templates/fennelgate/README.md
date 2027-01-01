# Clinic day

Fennelgate, an invented clinic, on the page its front desk keeps open all day. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with
`@allxsmith/bestax-charts`. It answers one question: who is running behind, and what can be done for
the people waiting.

- **Today:** the clinician furthest behind is named at the top. Under that, everyone in the building
  through the day, in the rooms above the line and in the waiting room below it, then the wait
  against a usual Tuesday, the hours with more booked than can be seen, and the rooms.
- **The move:** people who haven't set off yet can come later without being seen any later. "Move
  their arrival" asks them, and every page then agrees: the chart, the clinician's page and the list
  of visits. "Undo the move" puts the day back.
- **A clinician:** each visit from check-in to its end, how long visits take, and who's left.
- **Visits:** every visit today, and the no-shows of the last twelve weeks, narrowed by clinician,
  status, hour or how far ahead they booked. A bar on the no-shows chart opens the visits it counts,
  and so does the name beside it, for a keyboard.

A visit carries a number and nothing about the person. Every clinician and figure is made up, nothing
is sent anywhere, and nothing here is medical advice. A reload starts from the day as it was booked.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev fennelgate`, which writes the project out with its
blocks, installs it and starts it.

## Your own clinic

The page shows one moment, `NOW` in `src/data/day.ts`, and works every figure out from the visits, so
nothing has to be kept in step by hand.

1. Give `src/data/clinicians.ts` your clinicians, their hours, and how many rooms there are.
2. Have `AS_BOOKED` in `src/data/day.ts` hold your own visits, each with when it was booked and when
   the person checked in, was in a room, was seen and left, known or expected. Keep it to a number:
   the page needs no name.
3. Read the clock in place of `NOW`, and work the day out again as it moves.
4. `comeLater` asks people to come later by the most minutes that keep every visit's start where it
   is, and leaves a few to spare. Set how much notice they need there.
5. Send the messages from `moveArrival` in `src/clinic.tsx`, and take them back in `undoMove`.
6. Fill `src/data/history.ts` from your own records.

## Images

Fennelgate's mark is a gate with a leaf over it, drawn as code for this template in
`src/composites/Mark.tsx`. The favicon is the same gate, a hand-written SVG that
`image-provenance.json` records. The icons are Font Awesome's free set, and the type is Figtree, under
the SIL Open Font License.

## License

MIT, as `LICENSE` says.
