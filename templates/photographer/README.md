# Photographer

A photographer's site, built from nothing with [bestax-bulma](https://bestax.io): a wall of
pictures that open large, a page for each series, prints, workshops and a contact form. Ines
Halloran, her places, her prizes and her customers are invented, and every photograph is drawn by
code.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev photographer`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`: a photograph across the page, the series, recent work, the prints and the next workshop.
- `/work`: every photograph, or one series of them (`/work?series=coastlines`). Press one to see it
  large, with where and how it was made.
- `/work/northern-lights` and the others: a series' story, its facts and its photographs.
- `/prints`: the editions, how many are left, and a price for each size.
- `/workshops`: dates, places left, and a waiting list for the full one.
- `/about`: who Ines is, her prizes and what she carries.
- `/contact`: the form. A print or a workshop opens it on its topic, with the first line written
  (`/contact?topic=print&about=...`).

## What's inside

- `src/content.ts` holds everything the site says. Each count, price and span of years on the pages
  comes from it.
- `src/composites/PhotoArt.tsx` is where a photograph is drawn. To show your own, return an `Image`
  from there, and give the viewer the file's address in `src/composites/PhotoWall.tsx`.
- `src/blocks/` holds the parts this template shares with others in the bestax template library,
  and `src/composites/` the pieces only this site has.
- `src/index.css` holds the few rules no component sets: the wall's columns, the photographs' shapes
  and the titles' font.
- Titles are set in Fraunces, from `@fontsource-variable/fraunces`.
- Nothing leaves the page: the contact form and the letters only show their thanks. Hand them to
  your own server in `src/pages/Contact.tsx` and `src/composites/Letters.tsx`.

## Images

The photographs and the camera are scenes from the bestax template library, drawn by code as React
components in `src/scenes/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
