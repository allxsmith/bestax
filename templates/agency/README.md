# Agency

A design studio's site, built from nothing with [bestax-bulma](https://bestax.io): a home page
with the studio's work, services and way of working, every project filtered by kind of work, a
case study with charts, the ways to hire the studio, the team, and a project brief form. Owlpine
Studio, its people, its clients and its city are invented, and so is every figure.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev agency`, which writes the project out with its
blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: what the studio does and its four kinds of work, the studio's picture, its
  clients, four projects, how a project runs, and a client's words beside what the project moved.
- `/work`: every project, narrowed by kind of work. The kind lives in the address
  (`/work?kind=Brand`), so a filtered list can be linked to.
- `/work/fernway`: a case study, with the brief, what the studio did, the ticket it drew, what
  changed, and two charts of the months around the launch. Every project has a page at
  `/work/<slug>`; the others are shorter.
- `/services`: the four kinds of work with what each hands over, three ways to hire the studio,
  and questions.
- `/studio`: the studio's story and figures, what it believes, the team, its launches by year and
  where its hours go as charts, and open roles.
- `/contact`: the project brief, in four parts, checked when it is sent, with every problem listed
  at the top and linked to its field.
- `/contact/sent`: the page after it, with what was sent and what happens next.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the navbar, the footer, the color scheme and the studio's indigo, which `Theme`
  sets as primary.
- `src/content.ts` holds everything the site says: the projects, the services, the team and the
  charts' figures. The brief form sends nothing: `src/pages/Contact.tsx` marks where a real site
  would post it.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the navbar, the work grid, the filters, the team grid, the chart panels and the rest),
  and `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the few rules no component sets: the titles' font, two display sizes, and
  primary's shade for text.
- The charts are from [bestax-charts](https://bestax.io/docs/guides/library/charts). Each has a
  label and a description a screen reader reads, and a data table behind it.
- Titles are set in Bricolage Grotesque, from its npm package (`@fontsource-variable`), so no
  font loads from another site. Icons are Font Awesome, from its npm package.

## Images

The studio's picture on the home and studio pages is a scene from the bestax template library,
drawn by code as a React component in `src/scenes/drafting-compass/`. The projects' covers and
the ticket in the case study are drawn from components, and the favicon is a hand-written SVG. No
photo or stock image was used. `image-provenance.json` records each image file.
