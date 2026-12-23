# Nonprofit

A neighborhood nonprofit's site, built from nothing with [bestax-bulma](https://bestax.io): a season's
campaign and how far along it is, a donation form with its receipt, volunteer days to sign up for,
the programs, a year's impact in charts, and the people who run it. Rootward, its creek, its people,
its partners and its figures are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev nonprofit`, which writes the project out with its
blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the creek, the campaign beside a gift to start on, the programs, what a gift
  does and how it becomes a tree, neighbors' stories, the next volunteer days, the partners and the
  newsletter.
- `/work`: the four programs, how each one works, its figures and a neighbor's words.
- `/impact`: a year in figures, the trees planted each year, where each dollar went and where it came
  from, the milestones, and the year as a spreadsheet. `?year=2025` opens an earlier one.
- `/volunteer`: the next days with the spots left on each, filtered by program (`?kind=creek`). A
  sign-up opens in a dialog, and a full day takes a waitlist.
- `/about`: the story, three promises, the staff and board, and a message to the office.
  `?about=tree` starts the message on a topic.
- `/donate` and `/donate/thanks`: the donation form, then the receipt and what happens next.
  `?often=month&dollars=20` starts the form on a gift.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every page
  shares: the navbar, the footer, bestax's `Theme` and the color scheme.
- `src/content.ts` holds everything the site says. Swap it for your own organization, or for your
  API.
- `src/days.ts` puts the volunteer days on real dates by the visitor's clock, counts the days to the
  campaign's last one, `ends` in `content.ts`, and keeps the sign-ups until the page is loaded
  again. `src/giving.ts` hands the gift from the form to the thank-you page.
- `src/blocks/` holds the sections this template shares with others in the bestax template library,
  such as the donation form and the event list, and `src/composites/` the pieces only this site has,
  each built from bestax components.
- `src/index.css` holds the few rules the components can't set.
- The charts are from `@allxsmith/bestax-charts`, and the icons are Font Awesome, from its npm
  package.

The donation form is a demo. It takes only made-up test card numbers, no payment is taken, and no
gift, sign-up or message leaves the browser. Before you take real gifts, put your payment provider's
own form in place of the card fields.

## Images

The creek is a scene from the bestax template library, drawn by code as a React component in
`src/scenes/creek-grove/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records each one.
