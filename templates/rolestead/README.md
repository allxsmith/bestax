# Rolestead

A job board for three invented towns, built from nothing with
[bestax-bulma](https://bestax.io): a search with filters, jobs that all show their pay, saved
jobs and alerts, a four-step application, a page that follows each one, and a form for employers
to post a job. Rolestead, its companies, their jobs and the towns are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev rolestead`, which writes the project out with
its blocks and scenes, installs it and starts it.

The page viewer, the tab on the right edge, lists every page, the demo accounts, and the emails the
board would have sent.

## Pages

- `/`, the home page: the search over the city at night, the kinds of work, the newest jobs, who
  is hiring and how it works.
- `/jobs`: the search with its filters, counts, sort and pages. A search can be saved with an
  alert.
- `/jobs/:id`: one job, with how its pay compares, the benefits, how the company hires and
  similar jobs.
- `/jobs/:id/apply`: the application, in four steps that each check their own fields, then
  `/jobs/:id/applied`. Applying asks for an account.
- `/companies` and `/companies/:id`: who is hiring, how each has grown and what it has open.
- `/saved`: the jobs and searches kept in this browser.
- `/applications`: every application and where it stands, with how many went out each week.
- `/post` and `/post/done`: the form an employer posts a job with, beside the card it will make.
  A paid plan says what would be invoiced and takes no card.
- `/sign-in`, `/sign-up`, `/account/security` and the rest of the auth kit's pages.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares.
- `src/data/jobs.ts` holds every company and job. Swap it for your jobs API.
- `src/stores.ts` keeps what a visitor saves and sends in `localStorage`. A site with a backend
  reads and writes these through its API.
- `src/api.ts` and `src/mocks/handlers.ts` send the board's emails to the demo's inbox.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library, and `src/composites/` the pieces only this site has, each built from bestax components.
- Icons are Font Awesome, from its npm package.

## Images

The city at night and the town map are scenes from the bestax template library, drawn by code as
React components in `src/scenes/`, and the favicon is a hand-written SVG. No photo or stock image
was used. `image-provenance.json` records each one.
