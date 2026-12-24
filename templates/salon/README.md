# Ribbonfern

The site of a salon and day spa, built from nothing with [bestax-bulma](https://bestax.io): its
services and prices, booking by person and time, a client's own visits, gift cards, and the front
desk behind a sign-in. The salon, its town, its team and its clients are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev salon`, which writes the project out with its
blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the first time each of the team has, the services with their prices, the team,
  gift cards, and where to find the salon.
- `/book`, `/book/time` and `/book/confirm`: a booking in three steps. The second shows every open
  time, person by person, and a time goes from it when someone else books it.
- `/book/booked`: what a client sees once the visit is booked, with a calendar file to save.
- `/team` and `/team/<person>`: the team, and one of them with their next open days.
- `/gift-cards`: a card to make, with its picture, and a balance to check.
- `/my-visits`: a client's visits, to move or cancel, with their past ones, their note, their gift
  card and their reminders.
- `/desk`: the front desk's day, a column for each of the team. Pick an open time to add a visit or
  block a break, or pick a visit to check it in, move it or cancel it.
- `/desk/clients` and `/desk/hours`: everyone the salon knows, and the hours every page reads.

The sign-in page says how to get in to the demo. Its first account works at the front desk, and Rosa
Lindqvist's is a client's.

## What's inside

- `src/App.tsx` is the router, React Router in data mode. `src/SiteLayout.tsx` is the frame the
  public pages share, and `src/DeskLayout.tsx` the front desk's.
- `src/data/` is the salon. `salon.ts` holds the team, the services and the hours, `visits.ts` the
  book the demo opens on, and `dates.ts` the demo's clock, which stands at 11:20 AM on a day the
  whole team is in.
- `src/data/store.ts` keeps the book in the browser's `localStorage`, and nowhere else, and holds
  the one rule for whether a time is free. A new day starts the demo's book over. Swap it for your
  API, and check there too that a time is still free.
- `src/data/staff.ts` says who may open the front desk, by email. With a real backend, let the
  server say who works here.
- `src/composites/Times.tsx` is a person's times on a bestax `TimeGrid`. A taken time stays in its
  place, disabled, and the line under the grid names the taken ones. `DayColumn.tsx` is the desk's
  use of it: a grid of one column, with the visits in a list laid over their times.
- `src/composites/useTaking.ts` makes up the other people booking. The Live switch pauses it.
- `src/blocks/` holds the parts this template shares with others in the bestax template library, and
  `src/index.css` the rules the components can't set.
- Titles are set in Marcellus, from its Fontsource package, and icons are Font Awesome, from its npm
  package.

## Images

The scene on the home page, the gift cards and the sign-in pages comes from the bestax template
library, drawn by code as a React component in `src/scenes/`, and the favicon is a hand-written SVG.
No photo or stock image was used. `image-provenance.json` records each one.
