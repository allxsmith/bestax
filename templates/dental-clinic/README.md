# Dental Clinic

A family dental practice's site, rebuilt from nothing with
[bestax-bulma](https://bestax.io): a home page with the practice's services, team, reviews,
hours and questions, a services page with prices, and a booking form with a calendar and the
day's open times. Copperleaf Dental, its people and its town are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev dental-clinic`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: a hero with the practice's dental-office picture and its next free visit,
  the services, the practice in numbers, the team, reviews, the new-patient offer, opening hours
  and how to get there, and questions.
- `/services`: every service by kind of care, with its time and price, and the ways to pay.
- `/book`: the booking form, with a summary of the visit that fills in as it's picked.
- `/book/confirmed`: the confirmation, with a calendar file to download.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the top bar, the navbar, the footer and the color scheme.
- `src/content.ts` holds everything the site says, and `src/schedule.ts` makes up the open times
  from the opening hours. Swap it for your booking system's API.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the navbar, hero, feature grid, booking form and the rest), and `src/composites/` the
  pieces only this site has, each built from bestax components.
- Icons are Font Awesome, from its npm package.

## Images

The dental office in the hero is a scene from the bestax template library, drawn by code as a
React component in `src/scenes/dental-office/`, and the favicon is a hand-written SVG. No photo
or stock image was used. `image-provenance.json` records each one.
