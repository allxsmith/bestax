# Kubernetes cluster

A monitoring dashboard for a Kubernetes cluster, from Signalmere, an invented monitoring app. It's
built with [bestax](https://bestax.io), React components for Bulma v1, and its charts with
bestax-charts.

- **The bar:** the time range, how often the figures refresh, a Live switch that pauses them, and
  the cluster, namespace and node to show. What you pick stays in the page's address.
- **Cluster:** nodes and pods, pods waiting for room, restarts in the last hour, how much of the
  cores and memory the pods ask for, and the cores each namespace uses.
- **Nodes:** a heat map of how busy each node is, the memory its pods hold, and the cores requested
  against the cores used.
- **Workloads:** a table of deployments that sorts, with how many of their pods are ready, and the
  alert rules that watch them.
- **Storage:** how full each volume is, and what they read and write.
- **Your own layout:** rows fold, and Edit layout resizes the panels and moves panels and rows. A
  panel opens full screen, shows its figures as a table and saves them as CSV.

The cluster, its workloads and every figure are made up. They all come from one list of pods, each
placed on a node, so the totals agree whichever namespace or node you pick. Times are in UTC.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev kubernetes-cluster`, which writes the project
out with its blocks, installs it and starts it.

## Your own cluster

`src/data/clusters.ts` lists the clusters with their nodes, deployments and volumes, and
`src/data/cluster.ts` answers for their figures. Each function there takes what's on show and the
range's moments, or the time of the newest figures, and returns the rows a panel draws, so it
stands where a query to your metrics store goes. `src/useCluster.tsx` holds what the page is on.

A row is a component in `src/rows/`, and `src/rows.ts` names the rows and panels for the column, the
counts and the search.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
