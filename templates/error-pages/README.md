# Error and Status Pages

The pages a service shows when something is wrong, built from nothing with
[bestax-bulma](https://bestax.io): a status page with its systems, a live incident, planned work
and a response-time chart; a page for one incident and a history of them all; and whole-page
errors for 404, 403, 500, planned maintenance and no connection. Driftwire, the webhook delivery
service they belong to, is invented, as are its incidents and its people.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev error-pages`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`, the status page during an incident: the overall state over a night sky, the incident's
  card, planned work with a calendar file, each system with a bar for each of its last 90 days
  (30 on a phone), a chart of the API's response time over a day, a week or a month, and the last
  five days. `/all-clear` is the same page with everything running.
- Subscribe, on every status page, opens a dialog with tabs for email, a webhook and RSS. The
  address says which (`?subscribe=email`), so Back closes it.
- `/incidents/7Q2K`: one incident, its updates on a timeline, a chart of how late deliveries
  were, what it affected, and a field to follow it.
- `/history`: incidents and planned work by month, filtered by system, with a chart of the
  minutes each month lost.
- `/errors/404`, `/errors/403`, `/errors/500`, `/errors/maintenance` and `/errors/offline`: the
  five error pages. Any address the router doesn't know shows the 404 page. The maintenance page
  counts down, the offline page keeps trying, and the 500 page gives a reference to copy.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: bestax's `Theme`, the color scheme and the subscribe dialog.
- `src/content.ts` holds everything the pages say: the systems and their days, the incident, the
  history and the charts' figures. Swap it for your own service, or for your status API.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library: the error page, the countdown, the navbar, the hero's band, the chart panel. Each error
  page is the error-page block with its own words and its own help inside.
- `src/composites/` holds the pieces only this site has, each built from bestax components: the
  status pages' column, a
  system's row and its uptime bars, a level's label, the status bar and footer, the subscribe
  dialog, and the rows of links two error pages share.
- `src/index.css` holds the few rules the components can't set: the uptime bars' shape, a
  region's rule, the first card's lift over the band, and two borders.
- The charts are from `@allxsmith/bestax-charts`, and the icons are Font Awesome, from its npm
  package.

## Images

The pictures are scenes from the bestax template library, drawn by code as React components: the
sky behind the status page in `src/scenes/ops-sky/`, and the probe on each error page, in a
palette of its own there, in `src/scenes/signal-probe/`. `src/composites/Probe.tsx` is the one
place the error pages name theirs, so another scene swaps in there. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records each one.
