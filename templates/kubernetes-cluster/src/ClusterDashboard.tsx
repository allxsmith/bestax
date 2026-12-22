// A Kubernetes cluster: what its pods ask for and use, on which nodes.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { CLUSTERS, NAMESPACES } from './data/clusters.ts';
import { ROWS } from './rows.ts';
import { ClusterRow } from './rows/ClusterRow.tsx';
import { Nodes } from './rows/Nodes.tsx';
import { Storage } from './rows/Storage.tsx';
import { Workloads } from './rows/Workloads.tsx';
import { ALL, ClusterProvider, useCluster } from './useCluster.tsx';

function Page() {
  const { shown, rules, set } = useCluster();
  const { cluster } = shown;
  return (
    <DashFrame
      name="Signalmere"
      icon="wave-square"
      rows={ROWS.map(row => ({
        ...row,
        panels: [...row.panels],
        firing: firingIn(rules, row.id),
      }))}
      alerts={rules.flatMap(rule =>
        rule.state === 'firing' || rule.state === 'pending'
          ? [
              {
                id: rule.id,
                text: `${rule.name} in ${cluster.id}`,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={NAMESPACES.map(name => ({
        id: name,
        label: name,
        group: 'Namespaces',
        icon: 'layer-group',
        onSelect: () => set({ namespace: name }),
      }))}
      searchPlaceholder="Search panels and namespaces"
      dataNote="Every node, pod and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>{cluster.id}</PageTitle>
      <DashBar
        title="Kubernetes cluster"
        description="Nodes, pods and workloads, and what they ask for against what they use."
        variables={[
          {
            id: 'cluster',
            label: 'Cluster',
            value: cluster.id,
            // Each cluster has its own nodes, so another one opens on all of them.
            onChange: next => {
              if (next !== cluster.id) set({ cluster: next, node: ALL });
            },
            options: CLUSTERS.map(({ id, nodes }) => ({
              value: id,
              note: `${nodes.length} nodes`,
            })),
          },
          {
            id: 'namespace',
            label: 'Namespace',
            value: shown.namespace ?? ALL,
            onChange: namespace => set({ namespace }),
            options: [ALL, ...NAMESPACES].map(value => ({ value })),
          },
          {
            id: 'node',
            label: 'Node',
            value: shown.node ?? ALL,
            onChange: node => set({ node }),
            options: [
              { value: ALL },
              ...cluster.nodes.map(({ name, pool }) => ({
                value: name,
                note: pool,
              })),
            ],
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <ClusterRow id="cluster" />
        <Nodes id="nodes" />
        <Workloads id="workloads" />
        <Storage id="storage" />
      </DashRows>
    </DashFrame>
  );
}

export function ClusterDashboard() {
  return (
    <Dashboard id="kubernetes-cluster">
      <ClusterProvider>
        <Page />
      </ClusterProvider>
    </Dashboard>
  );
}
