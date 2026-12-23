# Link page

One page of links for a band, built from nothing with [bestax-bulma](https://bestax.io): the new
album, the tour, booking and a mailing list, in one column that fits a phone. It comes in four
looks, each a color and a picture picked together. Moth & Meridian, their songs, their shows and
every town are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev link-page`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`: the band, the links, the next show with tickets left, and the mailing list.
- `/paper-moons`: the album's songs and credits, the vinyl to put aside, and the release day as a
  calendar file.
- `/tour`: every show with what's left, and the ones already played.
- `/booking`: the two addresses to copy, and a form that asks for a date and a town when it's about
  a show.

## What's inside

- `src/content.ts` holds everything the page says. The album's length and the tour's line are added
  up from the songs and the shows.
- `src/themes.ts` holds the four looks. Each one sets the primary color on bestax's `Theme` and the
  palette the scene is painted with. Add a look there, and the picker at the foot of the page shows it.
- `src/composites/Backdrop.tsx` is the sky behind the page: stars in the dark scheme, a soft tint of
  the look's color in the light one.
- `src/blocks/` holds the parts this template shares with others in the bestax template library,
  and `src/composites/` the pieces only this site has.
- `src/index.css` holds the few rules no component sets.
- Nothing leaves the page: tickets, the vinyl, the mailing list and the form only show their thanks.
  Hand them to your own shop and server in `src/composites/HoldDialog.tsx`,
  `src/composites/JoinBox.tsx` and `src/pages/Booking.tsx`.

## Images

The record under its moon is a scene from the bestax template library, drawn by code as a React
component in `src/scenes/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
