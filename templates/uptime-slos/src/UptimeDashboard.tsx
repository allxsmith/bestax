// Uptime and SLOs: how each check has held up, what's left of each
// objective's error budget, and how fast it's going.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { LOCATIONS, TEAMS } from './data/checks.ts';
import { rowsOf } from './rows.ts';
import { Burn } from './rows/Burn.tsx';
import { Checks } from './rows/Checks.tsx';
import { Incidents } from './rows/Incidents.tsx';
import { Objectives } from './rows/Objectives.tsx';
import { ALL, UptimeProvider, WINDOWS, useUptime } from './useUptime.tsx';

function Page() {
  const { shown, rules, set } = useUptime();
  return (
    <DashFrame
      name="Signalmere"
      icon="wave-square"
      rows={rowsOf(shown).map(row => ({
        ...row,
        firing: firingIn(rules, row.id),
      }))}
      alerts={rules.flatMap(rule =>
        rule.state === 'firing' || rule.state === 'pending'
          ? [
              {
                id: rule.id,
                text: rule.name,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={TEAMS.map(team => ({
        id: team,
        label: team,
        group: 'Teams',
        icon: 'user-group',
        onSelect: () => set({ team }),
      }))}
      searchPlaceholder="Search panels and teams"
      dataNote="Every check, incident and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>Uptime and SLOs</PageTitle>
      <DashBar
        title="Uptime and SLOs"
        description="Each objective's error budget, each check's last 90 days, and how fast a budget is going."
        variables={[
          {
            id: 'team',
            label: 'Team',
            value: shown.team ?? ALL,
            onChange: team => set({ team }),
            options: [ALL, ...TEAMS].map(value => ({ value })),
          },
          {
            id: 'days',
            label: 'Window',
            value: String(shown.days),
            onChange: days => set({ days }),
            options: WINDOWS.map(value => ({
              value,
              label: `${value} days`,
            })),
          },
          {
            id: 'from',
            label: 'Checks from',
            value: shown.location ?? ALL,
            onChange: from => set({ from }),
            options: [
              { value: ALL, label: `${LOCATIONS.length} locations` },
              ...LOCATIONS.map(value => ({ value })),
            ],
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Objectives id="objectives" />
        <Checks id="checks" />
        <Burn id="burn" />
        <Incidents id="incidents" />
      </DashRows>
    </DashFrame>
  );
}

export function UptimeDashboard() {
  return (
    <Dashboard id="uptime-slos">
      <UptimeProvider>
        <Page />
      </UptimeProvider>
    </Dashboard>
  );
}
