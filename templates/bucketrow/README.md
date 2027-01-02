# Incidents

A dashboard that tells one incident three ways, from Bucketrow, an invented incident app. The morning
the gates stopped reading passes at Skelderby Ferries, an invented company, hangs on one rail as a
row of fire buckets: a bucket for each moment, so the gap between two is the time between them. It's
built with [bestax](https://bestax.io), React components for Bulma v1.

- **The story:** pick who it's told for. Responders get every moment, leaders and customers fewer, in
  words of their own. A moment that's left out stays on the rail as a dashed bucket, and the list
  beside the story names it, so a shorter telling never looks like all there is. Hover, focus or tap
  a bucket to read it, and press one to mark it in the list.
- **During:** how it stood at 8:38 AM, with what nobody knew yet.
- **Afterward:** how long each part took, what will change, and what it cost.
- **All incidents:** how long each one lasted. The smaller ones are told in three lines.

Each person has a job in the incident and nothing else. Nobody is scored, and nothing is sent to
anyone.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev bucketrow`, which writes the project out with its
blocks, installs it and starts it.

## Your own incidents

`src/incidents.ts` is all the app asks of an incident tool, and its last line names the one in use.
Write your own beside it and name it there:

```ts
export const ourIncidentStore: IncidentStore = {
  incidents: async () => (await get('/incidents')).map(toIncident),
};
```

An incident is a list of moments. Each has a time, a kind, a team, and the words for responders, with
leaders' and customers' where it's theirs to know. One list gives all three tellings, so they can't
drift apart. A moment that `begins` a part says where the time is cut: `why` when somebody noticed,
`stopping` when the cause was found, `restarting` when it was stopped. One that `saysWhy` gave customers the cause, and without one the page says they
were never told. An incident may run past midnight, and moments too close together for one rail hang
in rows of six. What the pages count, when each
reader first heard, how long each part took and which took longest, is worked out from those in
`src/telling.ts`.

The teams and findings come from the `skelderby-world` block, so put your own in
`src/blocks/skelderby-world/world.ts`.

`src/data/mockIncidentStore.ts` holds the made-up ones. Who the story was last told for stays in the
browser.

The colors are at the top of `src/index.css`, in Bulma's variables, then the row's.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The buckets and the mark in the bar across the top are SVGs drawn for it too, in
`src/composites/Bucket.tsx`. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
