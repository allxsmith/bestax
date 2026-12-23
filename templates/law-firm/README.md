# Law Firm

A law firm's site, built from nothing with [bestax-bulma](https://bestax.io): a home page, the
firm's practice areas with what each costs, its attorneys searched by name, area and office, plain
articles, and a consultation request in three steps. Whitcombe & Arden, its attorneys, its
offices, its clients and its city are invented, and so is every figure. Nothing in it is legal
advice.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev law-firm`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the firm's promise beside its reading room, its practice areas, the firm in
  a few facts, its partners, what happens when you call, and the newest articles.
- `/practice-areas`: every area, for people and for businesses, and a chart of what people came
  about.
- `/practice-areas/estate-planning`: one area, with what it covers, its fees, its attorneys and
  questions. Every area has a page at `/practice-areas/<slug>`.
- `/attorneys`: every attorney, searched by name and narrowed by practice area and office.
- `/attorneys/daniel-whitcombe`: one attorney, with a contact card to save as a vCard. Every
  attorney has a page at `/attorneys/<slug>`.
- `/insights`: the articles, narrowed by practice area. The area lives in the address
  (`/insights?area=family`), so a narrowed list can be linked to.
- `/insights/before-you-meet-about-a-will`: an article, with its contents beside it and its writer
  under it.
- `/contact`: the consultation request, one step at a time, each checked before the next, with a
  review and a box to tick before it is sent. `/contact?area=family` opens with an area picked.
- `/contact/received`: the page after it, with who will call and by when.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the demo notice, the navbar, the disclaimer, the footer and the color scheme.
- `src/content.ts` holds everything the site says: the areas and their fees, the attorneys, the
  articles and the charts' figures. The request form sends nothing: `src/pages/Contact.tsx` marks
  where a real site would post it. A half-filled request waits in the tab's session storage.
- `src/contactCard.ts` writes an attorney's contact card as a vCard.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the notice, the team grid, the filters, the stepped form, the article and the rest),
  and `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the few rules no component sets: the serif for titles and initials, an
  outline for a box, and the shape of the home page's picture.
- The charts are from [bestax-charts](https://bestax.io/docs/guides/library/charts). Each has a
  label and a description a screen reader reads, and a data table behind it.
- Titles are set in Source Serif 4, from its npm package (`@fontsource-variable`), so no font
  loads from another site. Icons are Font Awesome, from its npm package.

If you build a real firm's site from this, take out the demo notice and the disclaimer in
`src/Layout.tsx`, and put in the notices your own bar asks for.

## Images

The reading room on the home page is a scene from the bestax template library, drawn by code as a
React component in `src/scenes/reading-room/`. The attorneys are initials, not pictures, and the
favicon is a hand-written SVG. No photo or stock image was used. `image-provenance.json` records
each image file.
