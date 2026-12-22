# App landing page

A mobile app's site, built from nothing with [bestax-bulma](https://bestax.io): phones that show the
app's own screens, a tour of its four tools, reviews, plans and a table that compares them, a
changelog, a help center with a search, and a download page with a code to scan. Rainpip, its
people, its reviews and its figures are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev app-landing`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the app on two phones, its figures, the tour, how to set it up, the reviews,
  the first two plans and the download band.
- `/features`: each tool with its screen, a chart of one window's light over a year, and the small
  things.
- `/pricing`: the plans by the month or the year, the comparison and billing questions.
- `/whats-new`: the releases, newest first. `/whats-new#release-3-1` opens at one.
- `/help`: the answers, by search (`?q=light`) or topic (`?topic=reminders`), and a message to the
  people who build the app.
- `/download`: the stores, a code for a phone's camera and a link by email.
- `/privacy`: the policy, with its contents beside it.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every page
  shares: the navbar, the footer, bestax's `Theme` and the color scheme. The theme's primary is
  Bulma's own success green.
- `src/content.tsx` holds everything the site says. Swap it for your own app's.
- `src/screens/` draws the app's four screens from bestax components, and the `device-frame` block
  puts them in a phone. Change a screen as you would any component, or pass the frame an `Image` of
  your own app.
- `src/blocks/` holds the sections this template shares with others in the bestax template library,
  and `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the few rules the components can't set.
- The chart is from `@allxsmith/bestax-charts`, and the icons are Font Awesome, from its npm
  package.

The stores are named in words. Apple and Google each own their badge and say who may use it and how,
so add theirs once your app is in their store. Give each store in `src/content.tsx` its `href` then,
and its button opens your app's page: until it has one, the button says the app is invented. The
code opens `/download` wherever the site is served from.

The forms are demos: no message or email leaves the browser. Point `send` in `src/pages/Help.tsx` and
`sendLink` in `src/pages/Download.tsx` at your own server.

## Images

The rain over the sprout is a scene from the bestax template library, drawn by code as a React
component in `src/scenes/rain-garden/`. The phones and the app's screens are bestax components, with
no screenshot. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records each one.
