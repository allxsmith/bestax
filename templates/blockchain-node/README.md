# Blockchain node

A monitoring dashboard for one node of a blockchain, from Signalmere, an invented monitoring app.
It's built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the network and node to show. What you pick stays in the page's address.
- **Sync:** the node's height and how far it is behind its network, its peers, the transactions
  waiting for a block, the time between blocks and the disk its chain takes.
- **Blocks:** the newest ones the node has, and how full each of the last thirty was.
- **Peers:** who called whom over the range, and the nearest ones. A restart is marked.
- **Machine:** the processor, memory, disk and network under it.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The networks, their blocks and every figure are made up. A block is worked out from its height and
arrives at a time of its own, so the height, the time between blocks and the table agree. Times are
in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev blockchain-node`, which writes the project out
with its blocks, installs it and starts it.

## Your own node

`src/data/nodes.ts` lists the networks and their nodes, and `src/data/chain.ts` answers for their
figures. `headAt`, `latestBlocks` and `peersOf` stand where the calls to your node go, with `behind` and
`isDown` for its sync, `waiting` for the transactions with no block yet and `machine` for the machine
under it. The other functions read from those. `src/useNode.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
