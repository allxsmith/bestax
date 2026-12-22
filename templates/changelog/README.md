# Changelog

A product's changelog, built from nothing with [bestax-bulma](https://bestax.io): releases on a
timeline, a page of notes for each, a roadmap people vote on, and updates by email or feed.
Pebblepath, its planning tool, and everything it shipped are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev changelog`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`: every release under its month, newest first, filtered by the kind of change and the part of
  the product.
- `/releases/4-12` and the rest: what a release changed, by kind, with code where there is some, and
  the releases before and after it.
- `/roadmap`: what is planned, under way and shipped, with a vote on each idea, and a chart of what
  shipped each month.

The form for updates by email opens from every page.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the navbar and foot
  every page shares.
- `src/content.ts` holds the releases and the roadmap, typed. Add a release at the top of the list,
  and the timeline, its page, the filters and the chart follow. The chart counts what the releases
  list.
- `public/feed.xml` is the RSS feed, written by hand from the same releases. Generate it when you
  publish one.
- `src/blocks/` holds the parts this template shares with others in the bestax template library, and
  `src/composites/` the pieces only this site has, each built from bestax components.
- Code is highlighted by Prism, through bestax's `ConfigProvider`, in Bulma's own colors, and the
  chart is from `@allxsmith/bestax-charts`.
- Nothing leaves the page. Votes last until a reload, and the email form is where to call your own
  mailing list.

## Images

The stones at the top are a scene from the bestax template library, drawn by code as a React
component in `src/scenes/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
