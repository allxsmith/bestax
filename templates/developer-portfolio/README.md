# Developer portfolio

A developer's own site, built from nothing with [bestax-bulma](https://bestax.io): projects to
filter and search, a case study for each, a blog, a uses page and a contact form. Tamsin Okoro, her
projects, her employers and every number are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev developer-portfolio`, which writes the project
out with its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: a night-sky hero over a terminal, the figures, three projects, the services,
  the latest posts, a quote and the offer.
- `/projects`: every project, by kind, by a word or in another order, with an empty state that
  clears the search.
- `/projects/changelark` and the others: the problem, how it works, its config, its releases and
  what Tamsin would do differently.
- `/about`: her story, her experience on a timeline, and what she works with.
- `/writing` and `/writing/your-ci-cache-is-lying-to-you`: the posts by year and topic, a sign-up,
  and each post with its parts beside it.
- `/uses`: her desk, her editor and the shortcuts she'd miss.
- `/contact`: the form, with a topic a link can pick (`/contact?topic=talk`), and when she's free.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares. Each page opens with its own night band (`src/composites/PageBand.tsx`).
- `src/content.ts` holds everything the site says: projects, posts, jobs and the rest. The
  figures on the home page are added up from the projects.
- `src/composites/ProjectPreview.tsx` draws each project's small window from bestax components and
  words. They keep the dark scheme on a light page, as a terminal would.
- `src/blocks/` holds the parts this template shares with others in the bestax template library,
  and `src/composites/` the pieces only this site has.
- `src/index.css` holds the few rules no component sets.
- Code is highlighted by Prism, through the `code-highlight` block.
- Nothing leaves the page: the contact form and the sign-up only show their thanks. Hand them to
  your own server in `src/pages/Contact.tsx` and `src/composites/Subscribe.tsx`.

## Images

The night sky is a scene from the bestax template library, drawn by code as a React component in
`src/scenes/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
