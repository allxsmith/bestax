# Waitlist page

A developer tool's page before its launch, built from nothing with
[bestax-bulma](https://bestax.io): a sign-up for the line, a countdown to the next invites, a place
in line with a link to share, a build log, and a way to leave. Tapewright, its people, its line and
its figures are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev waitlist`, which writes the project out with its
blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the sign-up beside the countdown, a replay in the terminal over the tape deck,
  how it works, what it promises, the latest from the build log, questions, and the sign-up again.
  Once the countdown reaches zero, the card says the wave is open and the page asks for the next one.
- `/joined`: your place and wave, a code to confirm your email, and a link that moves you up when a
  friend joins by it.
- `/confirm`: the six-digit code. The demo sends no email, so the page shows the code it wants.
- `/spot` and `/spot/k7x2-9qmd-41vt`: a link to your spot by email, and the spot it opens. A link nobody
  has goes back to `/spot`, which says it has run out.
- `/w/7f3a9c2e`: where an invite link leads. Joining there moves the friend who shared it up the line.
  A link nobody has says so, and you can still join.
- `/build-log`: what changed in the beta each week. `/build-log#release-week-8` opens at one.
- `/why`: why it's being built, what the team believes, and who they are.
- `/leave`: your email and your place, deleted.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every page
  shares: the navbar, the footer, bestax's `Theme` and the color scheme. The theme's primary is
  Bulma's own link color.
- `src/content.tsx` holds everything the site says. Swap it for your own product's.
- `src/line.ts` is the line: who is in it, how big a wave is, and how far a friend moves you up. It
  keeps the line in the browser's `sessionStorage` until the tab is closed, so swap each function for
  a request to your server. `OPENS` is when the next wave opens, twelve days from today so the demo always has
  time to count. Put your own date there.
  An invite's code is public and a spot's key is private, so keep the two apart on your server too.
- `src/dates.ts` writes the dates, in UTC.
- `src/blocks/` holds the sections this template shares with others in the bestax template library,
  such as the waitlist's form and the countdown, and `src/composites/` the pieces only this site
  has, each built from bestax components.
- `src/index.css` holds the few rules the components can't set.
- The icons are Font Awesome, from its npm package.

The form tells someone who is already in line so, which also tells anyone who tries an address that
it's on your list. If that matters to you, answer both the same way, "Check your inbox", and let the
email say which it was. `/spot` and `/leave` already do.

The countdown is a timer to a screen reader, named by the time left in days, hours and minutes, and
isn't read out as it ticks. It leaves its seconds out for a visitor who asks for less motion.

## Images

The tape deck is a scene from the bestax template library, drawn by code as a React component in
`src/scenes/tape-deck/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records each one.
