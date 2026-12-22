# Magazine

An online magazine, built from nothing with [bestax-bulma](https://bestax.io): a front page that
leads with the week's biggest story, sections with topics to filter by, long reads with a contents
rail, pull quotes and charts, a page for each writer, a search through every story, and a subscribe
page with plans and questions. Inkhollow, its writers, its places and every story are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev magazine`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`, the front page: the lead story with two beside it, the latest, the week's fiction beside
  the most read, and the Sunday letter's sign-up.
- `/sections/essays` and the other sections: the section's head, topics that filter its stories,
  the editors' pick, then the stories a page at a time, sorted by the Select. Audio lists every
  story that is read aloud.
- `/stories/the-last-lighthouse-keepers` and the other stories: the story set in a serif, with a
  contents rail on the desktop, pull quotes, a chart where the story has figures, its topics, its
  writer, and three more to read.
- `/writers/maren-oakes` and the other writers: who they are, their stories, and a chart of how
  each piece was read this week.
- `/search?q=lighthouse`: a search through every story's title, line, writer, topics and words,
  with the matches marked, the results by section, and an empty state. Pressing `/` on any page
  opens it.
- `/subscribe`: the plans, by the month or the year, and the questions people ask.
- `/subscribe/welcome`: the page a plan's button lands on.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the masthead, the footer and the color scheme.
- `src/content.ts` holds everything the magazine says: its sections, writers, stories, plans and
  the figures its charts draw. Swap it for your CMS's API.
- `src/blocks/` holds the parts this template shares with others in the bestax template library
  (the article, the post list, the plans, the questions and the rest), and `src/composites/` the
  pieces only this site has, each built from bestax components.
- The charts are from `@allxsmith/bestax-charts`: ships seen by decade in the lighthouse story,
  stars counted by year in the night sky story, and how each of a writer’s pieces was read this week.
- `src/index.css` holds the rules the components can't set: the serif's family, the current
  tab's and page's color, the masthead on the narrowest phones, and the mark on a search match.
- Titles and stories are set in Newsreader, from its Fontsource package, and icons are Font
  Awesome, from its npm package.
- Nothing leaves the page: the letter's form, Follow, Save and the plans' buttons keep their
  state in the browser. Hand them to your mailing list, accounts and checkout.

## Images

Each story's art is a scene from the bestax template library, drawn by code as a React component
in `src/scenes/`, or for fiction a line from the story on a tint. The favicon is a hand-written
SVG. No photo or stock image was used. `image-provenance.json` records the favicon.
