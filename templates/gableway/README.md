# Gableway

A real estate agency's site, built with [bestax-bulma](https://bestax.io): a search with a map
beside it, a page for each home, tours to book, homes to save and compare, the agents, and a
valuation for people who want to sell. Gableway, its homes, their prices, its agents and the town
of Sablewater are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev gableway`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`, the home page: a search over a street of homes, the newest listings, the neighborhoods, the
  agency in numbers, some of the agents, reviews and the start of a valuation.
- `/homes`: the search, to buy or to rent (`?for=rent`). The filters sit in a bar, the homes in a
  list beside a map of them, and a phone switches between the two.
- `/homes/:id`: one home, with its pictures, facts, features, map, what it might cost a month,
  what homes near it sell for, its price history and the agent to ask.
- `/homes/:id/tour` and `/homes/:id/toured`: booking a tour, and the page that confirms it with a
  calendar file to download.
- `/agents` and `/agents/:id`: everyone at the agency, and one of them with their listings, sales
  and a form to write to them.
- `/saved`: the saved homes, side by side when asked, and the saved searches.
- `/sell` and `/sell/sent`: asking for a valuation in three steps, and the page that confirms it.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the demo notice, the navbar, the footer and the color scheme.
- `src/data/homes.ts` holds the homes, the neighborhoods and what the site says about itself,
  `src/data/agents.ts` the agents, and `src/data/times.ts` makes up when an agent is free. Swap
  them for your listings feed and your calendar.
- `src/stores.ts` keeps the saved homes and searches, the last tour and the last valuation in the
  visitor's browser. The forms send nothing: a site with a backend posts them to its own API.
- `src/blocks/` holds the sections this template shares with others in the bestax template library
  (the filter panel, results bar, listing map, saved items, booking form and the rest), and
  `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` has the few rules no helper covers: the picture band, the gallery's grid and the
  parts that stay in view as a page scrolls.
- Icons are Font Awesome, from its npm package.

## Images

The homes, the rooms, the street and the map are scenes from the bestax template library, drawn by
code as React components in `src/scenes/`, and the favicon is a hand-written SVG. No photo or stock
image was used, and the agents are their initials. `image-provenance.json` records each one. On a
real site, pass your photos to `src/composites/Art.tsx` and the Lightbox.
