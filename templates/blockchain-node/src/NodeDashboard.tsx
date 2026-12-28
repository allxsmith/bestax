// A blockchain node: its sync with its network, the blocks it takes in, its
// peers and the machine under it.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { nodesOf, stateOf } from './data/chain.ts';
import { NETWORKS, NODES } from './data/nodes.ts';
import { ROWS } from './rows.ts';
import { Blocks } from './rows/Blocks.tsx';
import { Machine } from './rows/Machine.tsx';
import { Peers } from './rows/Peers.tsx';
import { Sync } from './rows/Sync.tsx';
import { NodeProvider, useNode } from './useNode.tsx';

function Page() {
  const { network, node, rules, set, at } = useNode();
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
                text: `${node.id}: ${rule.name.toLowerCase()}`,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={NODES.map(({ id, network: own }) => ({
        id,
        label: id,
        group: 'Nodes',
        icon: 'cube',
        onSelect: () => set({ network: own, node: id }),
      }))}
      searchPlaceholder="Search panels and nodes"
      dataNote="The network, its blocks and every figure are made up in your browser, and move on every few seconds."
    >
      <PageTitle>{node.id}</PageTitle>
      <DashBar
        title="Blockchain node"
        description="One node's sync with its network, the blocks it takes in, its peers and the machine under it."
        variables={[
          {
            id: 'network',
            label: 'Network',
            value: network.id,
            // Each network has its own nodes, so another one opens on its first.
            onChange: next => {
              const other = NETWORKS.find(({ id }) => id === next);
              if (other && other !== network)
                set({ network: next, node: nodesOf(other)[0].id });
            },
            options: NETWORKS.map(({ id }) => ({ value: id })),
          },
          {
            id: 'node',
            label: 'Node',
            value: node.id,
            onChange: id => set({ node: id }),
            options: nodesOf(network).map(own => ({
              value: own.id,
              status: stateOf(own, at),
              note: own.version,
            })),
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Sync id="sync" />
        <Blocks id="blocks" />
        <Peers id="peers" />
        <Machine id="machine" />
      </DashRows>
    </DashFrame>
  );
}

export function NodeDashboard() {
  return (
    <Dashboard id="blockchain-node">
      <NodeProvider>
        <Page />
      </NodeProvider>
    </Dashboard>
  );
}
