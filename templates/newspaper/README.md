# Newspaper

The website of The Wrenmouth Bell, an invented town's newspaper, for news that changes through the
day. It's built with [bestax](https://bestax.io), React components for Bulma v1, with its charts from
bestax-charts and its forms on bestax-forms.

- **The day so far:** a line across the front page with the hours it can be read at. Press one, slide
  along it or use the arrow keys, and the headline, the picture, the live list, the weather and the
  most read go back to how they stood. An old front page says so, in a bar that stays on screen.
- **A story that changed:** the latest version marks what's new since you last read it, lists its
  versions and its correction, and opens each of them as it stood.
- **A live page:** updates newest first, key moments on their own, and new ones held back until you
  ask for them.
- **The rest of the paper:** a front for each section, a story told in charts, opinion with letters
  and a show of hands, a page for each writer, a search, plans, saved stories and alerts.

What you pick on the front page, in the search and on the plans stays in the address. Saved stories
and alerts are kept in the browser. The town, its people, its buses and all of its news are made up,
and so is the day: Thursday, May 6, 2027, at 5:40 pm.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev newspaper`, which writes the project out
with its blocks, installs it and starts it.

## Your own paper

`src/data/paper.ts` has the writers and the sections, and `src/data/stories.ts` the stories. The
story that changed keeps every version there, and each paragraph says which versions had it.
`src/data/front.ts` holds what the front page led with at each hour: keep a copy each time you change
yours, and the line has its next dot. Nothing shows on an old front page that ran after its hour.
`src/data/live.ts` has the live page's updates.

The reader's last visit is `LAST_READ` in `src/data/stories.ts`. Keep the version each reader had
open last, and hand it over there.

The colors are in `src/index.css`, in Bulma's variables, with the paper's brass, the red for what is
live and the charts' two colors beside them.

## Images

The pictures are scenes from the bestax scene library, drawn by code, and so are the writers' faces.
The favicon, and the bell in the masthead, are a hand-written SVG drawn for this template, and
`image-provenance.json` records it. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
