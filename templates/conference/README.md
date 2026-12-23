# Conference

A two-day web conference's site, built from nothing with [bestax-bulma](https://bestax.io): a home
page with a countdown to the doors, the tracks, speakers, tickets and the venue; a schedule across
three rooms that folds to a list on a phone, with bookmarks; a page per session and per speaker;
tickets and workshops with a demo checkout and a confirmation; the venue and how to get there; a
call for proposals; and a code of conduct. Glasspier, its people, its venue and its town are
invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev conference`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the hero with the city and a countdown, the conference in numbers, the four
  tracks, featured speakers, a taste of day one, the tickets, a chart of who came last year, the
  venue, partners, quotes, questions and the call for proposals.
- `/schedule`: three days in tabs, each a timetable with a column per room, filters by track, a
  search, and "My schedule" for the talks you bookmarked. Below the desktop it's a list by time.
- `/schedule/:talk`: a session, with its speaker and what runs at the same time.
- `/speakers` and `/speakers/:speaker`: the keynotes, everyone else by track, and a speaker's page.
- `/tickets`: the three tickets, a chart of early bird sales, the workshops with their seats, and
  help for students, companies and people who need a free place.
- `/tickets/checkout`: tickets, attendees and payment in one form, with the order beside it, a
  discount code (`GLASS10`) and a summary of what to fix. It takes the demo's test card numbers
  only, and nothing is charged.
- `/tickets/confirmed`: the ticket with its code, a calendar file and a receipt to download.
- `/venue`: the address, getting there, the rooms, access and partner hotels.
- `/speak`: the call for proposals, its form and what happens once it's sent.
- `/conduct`: the code of conduct, with a table of contents and who to call.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the conference's colors through bestax's `Theme`, the navbar, the footer and the
  color scheme.
- `src/content.ts` holds everything the site says: the speakers, the talks, the tickets and the
  rest. Swap it for your own conference, or for your API.
- `src/saved.ts` keeps the bookmarked talks in the browser, and `src/order.ts` works out an
  order's lines and total and hands it to the confirmation page.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the navbar, the countdown, the timetable, the team grid, the test card field and the
  rest), and `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the few rules the components can't set: the sticky navbar and order
  summary, the scene's panel, a session's border, and the ticket's tear line.
- The charts are from `@allxsmith/bestax-charts`, and the icons are Font Awesome, from its npm
  package.

## Images

The city across the water is a scene from the bestax template library, drawn by code as a React
component in `src/scenes/city-skyline/`. The favicon is a hand-written SVG, and the square code
on a ticket is drawn by `src/composites/TicketCode.tsx` from the ticket's number, for this
template: it stands in for a ticketing service's code, and no scanner reads it. No photo or stock
image was used. `image-provenance.json` records each one.
