// The logs explorer: a query over every service's lines, the fields to narrow
// them by, their volume by level, and the ones that repeat.
import { DashFrame } from './blocks/dashboard-frame';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { QueryBar } from './composites/QueryBar.tsx';
import { ENVIRONMENTS, SERVICES } from './data/patterns.ts';
import { ROWS } from './rows.ts';
import { Lines } from './rows/Lines.tsx';
import { Patterns } from './rows/Patterns.tsx';
import { Volume } from './rows/Volume.tsx';
import { LIMITS, LogsProvider, useLogs } from './useLogs.tsx';

function Page() {
  const { environment, limit, rules, set, search } = useLogs();
  const firing = rules.filter(rule => rule.state === 'firing').length;
  return (
    <DashFrame
      name="Signalmere"
      icon="wave-square"
      rows={ROWS.map(row => ({
        ...row,
        panels: [...row.panels],
        firing: row.id === 'patterns' ? firing : 0,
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
      actions={SERVICES.map(service => ({
        id: service,
        label: `Lines from ${service}`,
        group: 'Services',
        icon: 'cube',
        onSelect: () => search(`service:${service}`),
      }))}
      searchPlaceholder="Search panels and services"
      dataNote="The services and every line they write are made up in your browser, and new ones land every few seconds."
    >
      <PageTitle>Logs explorer</PageTitle>
      <DashBar
        title="Logs explorer"
        description="Every service's lines in one place: search them, narrow them by field, and follow new ones as they land."
        variables={[
          {
            id: 'environment',
            label: 'Environment',
            value: environment.id,
            onChange: id => set({ environment: id }),
            options: ENVIRONMENTS.map(({ id }) => ({ value: id })),
          },
          {
            id: 'limit',
            label: 'Limit',
            value: String(limit),
            onChange: next => set({ limit: next }),
            options: LIMITS.map(value => ({ value, label: `${value} lines` })),
          },
        ]}
      />
      <QueryBar />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Volume id="volume" />
        <Lines id="lines" />
        <Patterns id="patterns" />
      </DashRows>
    </DashFrame>
  );
}

export function LogsExplorer() {
  return (
    <Dashboard id="logs-explorer">
      <LogsProvider>
        <Page />
      </LogsProvider>
    </Dashboard>
  );
}
