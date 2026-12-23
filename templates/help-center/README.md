# Help center

An airline's help center, built from nothing with [bestax-bulma](https://bestax.io): a search over a
dawn sky, topics and short answers, today's flights, and a form that reaches a person. Skyfern Air,
its cities, its flights, its fares and its rules are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev help-center`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Pages

- `/`: the search, a flight check, a booking lookup, the topics and the answers most people come
  for. The lookup knows one booking, K7Q2LM for Reyes.
- `/topics/baggage` and the other topics: their answers in boxes, and the shortest ones on the page.
- `/articles/carry-on-size` and the rest: the answer in short first, then tables, steps and notes,
  with its own contents beside it and a question about whether it helped.
- `/search?q=bag`: results with the match marked, narrowed by topic, and what to try when nothing
  matches.
- `/flights`: today's flights, filtered by number or city, and how many left on time by week.
- `/contact`: a message with its problems listed at the top, then a case number and what happens
  next.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the travel alert, the
  navbar and the foot every page shares.
- `src/content.ts` holds everything the site says: topics, articles, flights and the ways to reach a
  person. An article is parts, and a part is words, a list, steps, a note or a table. Load your own
  from a CMS into the same shape, and the topics, the search and the contents follow.
- `src/blocks/` holds the parts this template shares with others in the bestax template library, and
  `src/composites/` the pieces only this site has, each built from bestax components.
- The chart is from `@allxsmith/bestax-charts`.
- Nothing leaves the page. The booking lookup and the contact form are where to call your own
  services.

## Images

The sky on the home page is a scene from the bestax template library, drawn by code as a React
component in `src/scenes/`. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
