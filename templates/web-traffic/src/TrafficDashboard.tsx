// Web traffic and CDN: what visitors ask for, what the edge answers from its
// cache, and what reaches the origin.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { CONTENT, REGIONS, SITES } from './data/sites.ts';
import { ROWS } from './rows.ts';
import { Cache } from './rows/Cache.tsx';
import { Origin } from './rows/Origin.tsx';
import { Paths } from './rows/Paths.tsx';
import { Traffic } from './rows/Traffic.tsx';
import { ALL, TrafficProvider, useTraffic } from './useTraffic.tsx';

function Page() {
  const { shown, rules, set } = useTraffic();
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
                text: `${rule.name} on ${shown.site.id}`,
                state: rule.state,
                since: rule.since ?? '',
              },
            ]
          : []
      )}
      actions={REGIONS.map(({ id, name }) => ({
        id,
        label: name,
        group: 'Edge regions',
        icon: 'earth-americas',
        onSelect: () => set({ region: id }),
      }))}
      searchPlaceholder="Search panels and regions"
      dataNote="Every site, visitor and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>{shown.site.id}</PageTitle>
      <DashBar
        title="Web traffic and CDN"
        description="What visitors ask for, what the edge answers from its cache, and what reaches the origin."
        variables={[
          {
            id: 'site',
            label: 'Site',
            value: shown.site.id,
            onChange: site => set({ site }),
            options: SITES.map(({ id }) => ({ value: id })),
          },
          {
            id: 'region',
            label: 'Edge region',
            value: shown.region ?? ALL,
            onChange: region => set({ region }),
            options: [
              { value: ALL },
              ...REGIONS.map(({ id, name }) => ({ value: id, label: name })),
            ],
          },
          {
            id: 'content',
            label: 'Content',
            value: shown.content ?? ALL,
            onChange: content => set({ content }),
            options: [
              { value: ALL },
              ...CONTENT.map(({ id, label }) => ({ value: id, label })),
            ],
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Traffic id="traffic" />
        <Cache id="cache" />
        <Paths id="paths" />
        <Origin id="origin" />
      </DashRows>
    </DashFrame>
  );
}

export function TrafficDashboard() {
  return (
    <Dashboard id="web-traffic">
      <TrafficProvider>
        <Page />
      </TrafficProvider>
    </Dashboard>
  );
}
