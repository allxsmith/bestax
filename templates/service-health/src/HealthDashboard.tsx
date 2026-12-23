// Service health: requests, errors and latency for every service of a shop.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { ENVIRONMENTS, REGIONS, SERVICES } from './data/services.ts';
import { ROWS } from './rows.ts';
import { Calls } from './rows/Calls.tsx';
import { Failures } from './rows/Failures.tsx';
import { Services } from './rows/Services.tsx';
import { Signals } from './rows/Signals.tsx';
import { ALL, HealthProvider, useHealth } from './useHealth.tsx';

function Page() {
  const { shown, rules, set } = useHealth();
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
                text: `${rule.name} in ${shown.environment}`,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={SERVICES.map(({ name }) => ({
        id: name,
        label: name,
        group: 'Services',
        icon: 'cube',
        onSelect: () => set({ service: name }),
      }))}
      searchPlaceholder="Search panels and services"
      dataNote="Every service and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>Service health</PageTitle>
      <DashBar
        title="Service health"
        description="Requests, errors and latency for every service, and the one to look at first."
        variables={[
          {
            id: 'env',
            label: 'Environment',
            value: shown.environment,
            onChange: env => set({ env }),
            options: ENVIRONMENTS.map(value => ({ value })),
          },
          {
            id: 'service',
            label: 'Service',
            value: shown.service ?? ALL,
            onChange: service => set({ service }),
            options: [
              { value: ALL },
              ...SERVICES.map(({ name }) => ({ value: name })),
            ],
          },
          {
            id: 'region',
            label: 'Region',
            value: shown.region ?? ALL,
            onChange: region => set({ region }),
            options: [
              { value: ALL },
              ...REGIONS.map(({ id }) => ({ value: id })),
            ],
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Signals id="signals" />
        <Services id="services" />
        <Failures id="failures" />
        <Calls id="calls" />
      </DashRows>
    </DashFrame>
  );
}

export function HealthDashboard() {
  return (
    <Dashboard id="service-health">
      <HealthProvider>
        <Page />
      </HealthProvider>
    </Dashboard>
  );
}
