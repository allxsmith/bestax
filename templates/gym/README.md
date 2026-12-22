# Gym

An athletic club's site, built from nothing with [bestax-bulma](https://bestax.io): a week's
timetable with filters, a booking for a spot in a class or a place on its waitlist, the classes and
their coaches, memberships side by side, a form to join and book an intro, and how to visit.
Switchyard, its town, its people and its prices are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev gym`, which writes the project out with its
blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the hero over the training floor, the next classes with their spots, the
  kinds of class, the club in numbers, how a first week goes, the memberships, coaches, what
  members say and the free first class.
- `/timetable`: this week and the next, a column for each day and a row for each start. It filters
  by type, by coach and by room left, and below the desktop it's one day's list with the days over
  it. A class opens in a dialog that books a spot, joins the waitlist of a full class or offers its
  other times. `?type=`, `?coach=`, `?day=` and `?class=` open it on what they name.
- `/classes`: each kind of class, its formats, how hard it is and who coaches it.
- `/memberships`: the three memberships, monthly or yearly, what they all include, passes, a
  comparison and questions.
- `/coaches`: the coaches, what each teaches, and one-to-one sessions.
- `/join` and `/join/welcome`: a membership, an intro with a coach, your details and the checks
  before you train, with the summary beside them, then what to bring.
- `/visit`: getting here, the hours and whether the doors are open now, a message to the desk, and a
  chart of how full the open gym usually is.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: bestax's `Theme`, the footer and the color scheme.
- `src/content.ts` holds everything the site says. Swap it for your own gym, or for your API.
- `src/week.ts` puts the week's classes on real days by the visitor's clock, `src/spots.ts` keeps
  the spots a visitor takes until the page is loaded again, and `src/joining.ts` works out what is
  due and when an intro can be. They hold no React.
- `src/blocks/` holds the sections this template shares with others in the bestax template library,
  such as the timetable and the booking form, and `src/composites/` the pieces only this site has,
  each built from bestax components.
- `src/index.css` holds the few rules the components can't set: Oswald for the titles, the scene
  behind each page's band, and a class's tile in the grid.
- The chart is from `@allxsmith/bestax-charts`, the titles' font is Oswald from its Fontsource
  package, and the icons are Font Awesome, from its npm package.

No booking or message leaves the browser, and nothing is charged: the forms show what a real gym's
would.

## Images

The training floor is a scene from the bestax template library, drawn by code as a React component
in `src/scenes/training-floor/`. The favicon is a hand-written SVG. No photo or stock image was
used. `image-provenance.json` records each one.
