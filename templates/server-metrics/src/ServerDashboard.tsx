// Server metrics: one host at a time, a row for each part of it.
import { PageTitle } from './composites/PageTitle.tsx';
import { DashFrame } from './blocks/dashboard-frame';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { firingIn } from './blocks/dashboard-panels';
import { HOSTS, type Host } from './data/hosts.ts';
import { alertRules, cpuBusy, hostAt, mountPercent } from './data/metrics.ts';
import { ROWS } from './rows.ts';
import { HostProvider, useHost } from './useHost.tsx';
import { Cpu } from './rows/Cpu.tsx';
import { Disk } from './rows/Disk.tsx';
import { Memory } from './rows/Memory.tsx';
import { Network } from './rows/Network.tsx';
import { Overview } from './rows/Overview.tsx';
import { Processes } from './rows/Processes.tsx';

/** A host as the Host variable lists it: the state it was in at a moment, and what it's at. */
function hostOption(base: Host, at: number) {
  const host = hostAt(base, at);
  const disk = alertRules(host, at).find(rule => rule.id === 'disk')?.state;
  const [status, note] =
    host.silentFor !== undefined
      ? (['danger', 'not reporting'] as const)
      : disk === 'firing' || disk === 'pending'
        ? ([
            disk === 'firing' ? 'danger' : 'warning',
            'disk almost full',
          ] as const)
        : cpuBusy(host)(at) > 60
          ? (['warning', 'busy'] as const)
          : (['success', `${host.cores} cores`] as const);
  return { value: host.id, status, note };
}

function Page() {
  const { host, rules, mount, card, set, at } = useHost();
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
            onChange: env => {
              if (env !== host.environment) set({ env, host: '' });
            },
            options: [{ value: 'production' }, { value: 'staging' }],
          },
          {
            id: 'host',
            label: 'Host',
            value: host.id,
            onChange: next => set({ host: next }),
            options: HOSTS.filter(
              other => other.environment === host.environment
            ).map(other => hostOption(other, at)),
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
