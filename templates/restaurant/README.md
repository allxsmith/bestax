# Restaurant

A wood-fired restaurant's site, built from nothing with [bestax-bulma](https://bestax.io): a
home page with the dishes people come back for, the restaurant's story, reviews, hours and how to
get there; the menus in tabs with dietary filters; a table reservation form with a waitlist for a
full day; and private dining with its rooms, set menus and an inquiry form. Emberwick, its people,
its dishes and its town are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev restaurant`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the evening hero, a quick table search, the dishes people come back for, the
  story and the chef, the restaurant in numbers, reviews, press, private dining, and the hours with
  how to get there.
- `/menu`: dinner, brunch, drinks and dessert in tabs, with filters for vegetarian, vegan and
  gluten-free dishes, the tasting menu and a key to the dietary marks.
- `/reserve`: the reservation form, with a summary of the table that fills in as it's picked, the
  nearest open tables and a waitlist on a full day, and private dining for a bigger party.
- `/reserve/confirmed`: the confirmation, with a calendar file to download.
- `/visit`: the hours, the address and how to get there, the team, and questions.
- `/private-dining`: the rooms, the set menus, and an inquiry form.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the restaurant's colors through bestax's `Theme`, the footer and the color scheme.
- `src/content.ts` holds everything the site says, and `src/schedule.ts` makes up the open tables
  from the opening hours. Swap it for your reservation system's API.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the navbar, hero, menu, reservation form and the rest), and `src/composites/` the pieces
  only this site has, each built from bestax components.
- `src/index.css` holds the two rules the components can't set: the titles' typeface, and the
  current tab's color.
- Titles are set in Fraunces, from its Fontsource package, and icons are Font Awesome, from its
  npm package.

## Images

The dining room behind each page's heading is a scene from the bestax template library, drawn by
code as a React component in `src/scenes/hearth-dining/`, and the favicon is a hand-written SVG.
No photo or stock image was used. `image-provenance.json` records each one.
