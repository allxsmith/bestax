# SaaS Launch

A launch site for a software product, built from nothing with [bestax-bulma](https://bestax.io):
Stargauge, invented cookie-free website analytics. A home page with a live dashboard preview,
features, customers, pricing and questions, a features page, and a pricing page with a pageview
slider and a table comparing every plan. Every "Start free trial" opens a trial sign-up.
Stargauge, its company and its customers are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev saas-launch`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the night-sky hero, the dashboard preview, the customers' wordmarks, the
  features, the product in numbers, reviews, the plans, questions, and a closing sign-up.
- `/features`: three features in depth, each beside a picture of it built from components, and
  the rest in a grid.
- `/pricing`: a pageview slider that sets the plans' prices, the plans, an enterprise box, the
  comparison table, and billing questions.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the footer, the color scheme and the trial dialog.
- `src/content.ts` holds everything the site says, and `src/composites/Trial.tsx` the trial dialog, a mock
  that sends nothing. Point its `request` at your sign-up API.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the navbar, heroes, pricing, FAQ and the rest), and `src/composites/` the pieces only
  this site has, each built from bestax components.
- The dashboard preview's chart is an `AreaChart` from
  [bestax-charts](https://bestax.io/docs/api/charts/areachart), on Recharts.
- Icons are Font Awesome, from its npm package.

## Images

The night sky with its telescope is the stargazer scene from the bestax template library, drawn by
code as a React component in `src/scenes/stargazer/`, and the favicon is a hand-written SVG. The
icon a phone puts on its home screen, `public/apple-touch-icon.png`, is a PNG rendered from the
same star in `design/apple-touch-icon.svg`, so change that file and render it again at 180 by 180
pixels. No photo or stock image was used. `image-provenance.json` records each one.
