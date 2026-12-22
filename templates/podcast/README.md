# Podcast

A podcast's site, built from nothing with [bestax-bulma](https://bestax.io): a home page with the
latest episode and its player, every episode in a list to search, sort and filter by season, a page
per episode with chapters, show notes, a transcript and the songs it plays, an about page with the
show in numbers, supporter plans, and a form for pitching a song. The player keeps playing in a bar
at the foot of the window from one page to the next. The Long Fade, its hosts, its guests and
their songs are invented.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev podcast`, which writes the project out with its
blocks and scene, installs it and starts it.

## Pages

- `/`, the home page: the show over a night sky, the latest episode with its player and chapters,
  the few before it, the hosts, and a band that asks for support.
- `/episodes`: every episode, with a search, an order and a season to pick, a page at a time. All
  four live in the address, so a list can be linked to.
- `/episodes/14` and the other episodes: the player with chapters, then show notes, a transcript
  to search and download, and the songs it plays, in tabs, beside the guest, a chart of the
  episode's first week, and more like it.
- `/about`: the show in numbers, a chart of its listens by month, how an episode gets made, and
  questions.
- `/support`: the three plans. A paid plan's button asks for an email and says thanks.
- `/pitch`: the pitch form, which lists what to fix before it sends, and its thank-you.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the frame every
  page shares: the navbar, the footer, the Follow dialog and the bar that keeps an episode playing.
- `src/content.ts` holds everything the show says: its hosts, its episodes with their chapters,
  transcripts and songs, the plans, and the figures the charts draw. Swap it for your podcast
  host's API or your feed.
- **There are no audio files.** `src/composites/track.tsx` turns an episode into a track for the
  audio-player block, and no track has a `src`, so the player's clock stands in for the sound:
  everything moves, and nothing is heard. Give each track its file there.
- `src/blocks/` holds the parts this template shares with others in the bestax template library
  (the audio player, the navbar, the hero, the plans and the rest), and `src/composites/` the
  pieces only this site has, each built from bestax components.
- The charts are from `@allxsmith/bestax-charts`: the show's listens by month on the about page,
  and each episode's listens over its first seven days.
- Nothing leaves the page: the Follow dialog, the plans and the pitch form keep their state in the
  browser. Hand them to your mailing list, checkout and inbox.
- Icons are Font Awesome, from its npm package.

## Images

The late-night studio behind the home page's heading is a scene from the bestax template library, drawn by
code as a React component in `src/scenes/night-studio/`. Each episode's tile is its number on one of
Bulma's colors, and the favicon is a hand-written SVG. No photo or stock image was used.
`image-provenance.json` records the favicon.
