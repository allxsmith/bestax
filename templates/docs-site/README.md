# Docs site

The docs of a developer tool, built from nothing with [bestax-bulma](https://bestax.io): a home page
with a search over a night harbor, guides and an API reference beside a sidebar, code in several
languages, a command line page, examples, release notes and a help page. Ferrylight, its library,
its command line and its people are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev docs-site`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`, the docs' front door: the search, where to start, an install command for each language, and
  the concepts.
- `/guides/retries` and the other guides: the page between the sidebar and its own contents, with
  code in tabs that remember the reader's language, callouts, a table, a chart of what each backoff
  waits, page feedback, and the pages before and after it.
- `/api/queue-enqueue` and the rest of the API: a signature, the parameters with their types, what
  comes back, and an example.
- `/cli`, the command line, and `/examples`, whole programs to copy from.
- `/releases`: what changed in each version, and how long each is supported. The version menu lands
  here.
- `/help`: how to ask, and the hosted dashboard's uptime.

⌘K or Ctrl K opens the search on every page. It looks through each page and each of its parts.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every page
  shares: the bar, the sidebar that is a drawer on a phone, the page's contents and the foot, on
  bestax's `AppFrame`.
- `src/content/` holds every page as data, typed in `types.ts`: a page is parts, and a part is
  words, code, a table, a callout or a list of fields. `index.ts` holds the sidebars' order, which
  the previous and next links follow too. Load your own pages from files or a CMS into the same
  shape, and the search, the contents and the sidebar follow.
- `src/blocks/` holds the parts this template shares with others in the bestax template library
  (the sidebar, the search, the callouts and code tabs and the rest), and `src/composites/` the
  pieces only this site has, each built from bestax components.
- Code is highlighted by Prism, through bestax's `ConfigProvider`, in Bulma's own colors.
- The charts are from `@allxsmith/bestax-charts`.
- Nothing leaves the page: the feedback form keeps its answer in the browser until you hand its
  `onAnswer` to your own service.

## Images

The harbor on the home page is a scene from the bestax template library, drawn by code as a React
component in `src/scenes/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
