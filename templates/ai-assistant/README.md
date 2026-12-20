# AI Assistant

A launch site for an AI assistant, built from nothing with [bestax-bulma](https://bestax.io) and
[bestax-ai](https://bestax.io/docs/api/ai/overview): Farbeam, an invented assistant that
answers from a team's own docs and shows where it found each answer. The home page opens on a
live chat demo, set up for Bramblecross Bikes, an invented bike shop, that streams its answers
with their sources and asks before it sends anything. Farbeam, its company, the shop and the
customers are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev ai-assistant`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the hero with the live demo, the customers' wordmarks, the features, how it
  works in three steps, the product in numbers, reviews, questions, and a closing sign-up.
- `/pricing`: the plans by the month or the year, a table comparing every plan, billing
  questions, and a band that points back to the demo.

## The live demo

The chat in the hero is the chat demo block, in `src/blocks/chat-demo/`, playing the script in
`src/demo.ts`. It runs on bestax-ai's `useChat` with `scriptedAdapter`, so it answers in the
browser with no server, no account and no key: each starter prompt gets its scripted reply, and
anything else gets the fallback. The sale plan offers to email the members list, which waits for a
yes, and nothing is sent. To answer for real, swap the adapter for one of bestax-ai's own, pointed
at your server; the block's notes say how.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the navbar, the footer and the color scheme.
- `src/content.ts` holds everything the site says, and `src/demo.ts` what the demo says.
- `src/blocks/` holds the sections this template shares with others in the bestax template
  library (the navbar, the hero, the chat demo, steps, pricing, FAQ and the rest), and
  `src/composites/` the pieces only this site has, each built from bestax components. The
  sign-up form is a mock that sends nothing.
- Icons are Font Awesome, from its npm package.

## Images

The lighthouse in the closing section and on the 404 page is the lighthouse scene from the bestax
template library, drawn by code as a React component in `src/scenes/lighthouse/`. Click it and its
beam swings onto a page. The favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records each one.
