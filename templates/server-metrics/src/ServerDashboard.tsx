// Server metrics: one host at a time, a row for each part of it.
import { PageTitle } from './composites/PageTitle.tsx';
import { DashFrame } from './blocks/dashboard-frame';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { HOSTS } from './data/hosts.ts';
import { alertRules, mountPercent } from './data/metrics.ts';
import { ROWS } from './rows.ts';
import { HostProvider, useHost } from './useHost.tsx';
import { Cpu } from './rows/Cpu.tsx';
import { Disk } from './rows/Disk.tsx';
import { Memory } from './rows/Memory.tsx';
import { Network } from './rows/Network.tsx';
import { Overview } from './rows/Overview.tsx';
import { Processes } from './rows/Processes.tsx';

/** Each host as the Host variable lists it: its state, and what it's at. */
const HOST_OPTIONS = HOSTS.map(host => {
  const full = mountPercent(host.mounts[0]) >= 90;
  const [status, note] =
    host.silentFor !== undefined
      ? (['danger', 'not reporting'] as const)
      : full
        ? (['danger', 'disk almost full'] as const)
        : host.cpu > 60
          ? (['warning', 'busy'] as const)
          : (['success', `${host.cores} cores`] as const);
  return { value: host.id, status, note, environment: host.environment };
});

function Page() {
  const { host, mount, card, at, set } = useHost();
  const alerts = alertRules(host, at);
  const firingDisk = alerts.some(
    rule => rule.id === 'disk' && rule.state === 'firing'
  );
  return (
    <DashFrame
      name="Signalmere"
      icon="wave-square"
      rows={ROWS.map(row => ({
        ...row,
        panels: [...row.panels],
        firing: row.id === 'disk' && firingDisk ? 1 : undefined,
      }))}
      alerts={alerts.flatMap(rule =>
        rule.state === 'firing' || rule.state === 'pending'
          ? [
              {
                id: rule.id,
                text: `${rule.name}${host.silentFor === undefined ? ` on ${host.id}` : ''}`,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={HOSTS.map(other => ({
        id: other.id,
        label: other.id,
        group: 'Hosts',
        icon: 'server',
        onSelect: () => set({ env: other.environment, host: other.id }),
      }))}
      searchPlaceholder="Search panels and hosts"
      dataNote="Every host and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>{host.id}</PageTitle>
      <DashBar
        title="Server metrics"
        description="One host's processors, memory, disks and network."
        variables={[
          {
            id: 'env',
            label: 'Environment',
            value: host.environment,
            // A host is in one environment, so the choice opens on the new one's first.
            onChange: env => set({ env, host: '' }),
            options: [{ value: 'production' }, { value: 'staging' }],
          },
          {
            id: 'host',
            label: 'Host',
            value: host.id,
            onChange: next => set({ host: next }),
            options: HOST_OPTIONS.filter(
              option => option.environment === host.environment
            ),
          },
          {
            id: 'disk',
            label: 'Disk',
            value: mount.path,
            onChange: disk => set({ disk }),
            options: host.mounts.map(other => ({
              value: other.path,
              note: `${Math.round(mountPercent(other))}% full`,
            })),
          },
          {
            id: 'card',
            label: 'Interface',
            value: card,
            onChange: next => set({ card: next }),
            options: host.interfaces.map(other => ({ value: other.name })),
          },
        ]}
      />
      {/* A row stands here as an element with its own id, which is how the
          dashboard moves it, so each passes through the row it draws. */}
      <DashRows>
        <Overview id="overview" />
        <Cpu id="cpu" />
        <Memory id="memory" />
        <Disk id="disk" />
        <Network id="network" />
        <Processes id="processes" />
      </DashRows>
    </DashFrame>
  );
}

export function ServerDashboard() {
  return (
    <Dashboard id="server-metrics">
      <HostProvider>
        <Page />
      </HostProvider>
    </Dashboard>
  );
}
