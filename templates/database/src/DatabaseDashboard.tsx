// Database: one database of a cluster, on one of its instances.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { CLUSTERS } from './data/clusters.ts';
import { ROWS } from './rows.ts';
import { Overview } from './rows/Overview.tsx';
import { Queries } from './rows/Queries.tsx';
import { Replication } from './rows/Replication.tsx';
import { Storage } from './rows/Storage.tsx';
import { DatabaseProvider, useDatabase } from './useDatabase.tsx';

function Page() {
  const { shown, rules, setCluster, setInstance, setDatabase } = useDatabase();
  const { cluster, instance, database } = shown;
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
                text: `${rule.name} in ${cluster.name}`,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={CLUSTERS.map(({ name }) => ({
        id: name,
        label: name,
        group: 'Clusters',
        icon: 'database',
        onSelect: () => setCluster(name),
      }))}
      searchPlaceholder="Search panels and clusters"
      dataNote="Every cluster and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>Database</PageTitle>
      <DashBar
        title="Database"
        description="One database: its queries, connections, replicas and slowest statements."
        variables={[
          {
            id: 'cluster',
            label: 'Cluster',
            value: cluster.name,
            onChange: setCluster,
            options: CLUSTERS.map(({ name }) => ({ value: name })),
          },
          {
            id: 'instance',
            label: 'Instance',
            value: instance.name,
            onChange: setInstance,
            options: cluster.instances.map(({ name, role }) => ({
              value: name,
              label: `${name} (${role})`,
            })),
          },
          {
            id: 'database',
            label: 'Database',
            value: database.name,
            onChange: setDatabase,
            options: cluster.databases.map(({ name }) => ({ value: name })),
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Overview id="overview" />
        <Queries id="queries" />
        <Replication id="replication" />
        <Storage id="storage" />
      </DashRows>
    </DashFrame>
  );
}

export function DatabaseDashboard() {
  return (
    <Dashboard id="database">
      <DatabaseProvider>
        <Page />
      </DatabaseProvider>
    </Dashboard>
  );
}
