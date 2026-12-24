// Business KPIs: a shop's orders and revenue against the same time yesterday,
// how checkout is doing, and what's selling.
import { DashFrame } from './blocks/dashboard-frame';
import { firingIn } from './blocks/dashboard-panels';
import { DashBar, DashRows, Dashboard } from './blocks/dashboard-shell';
import { PageTitle } from './composites/PageTitle.tsx';
import { CHANNELS, CURRENCIES, STORES } from './data/shop.ts';
import { ROWS } from './rows.ts';
import { Checkout } from './rows/Checkout.tsx';
import { Products } from './rows/Products.tsx';
import { Today } from './rows/Today.tsx';
import { ALL, KpiProvider, useKpis } from './useKpis.tsx';

function Page() {
  const { shown, rules, set, day } = useKpis();
  return (
    <DashFrame
      name="Signalmere"
      icon="wave-square"
      rows={ROWS.map(row => ({
        ...row,
        title: row.id === 'today' ? day : row.title,
        panels: [...row.panels],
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
      actions={STORES.map(({ id }) => ({
        id,
        label: id,
        group: 'Stores',
        icon: 'store',
        onSelect: () => set({ store: id }),
      }))}
      searchPlaceholder="Search panels and stores"
      dataNote="Every order, shopper and figure is made up in your browser, and moves on every few seconds."
    >
      <PageTitle>Business KPIs</PageTitle>
      <DashBar
        title="Business KPIs"
        description="Orders, revenue and how checkout is doing, live, against the same time the day before."
        variables={[
          {
            id: 'store',
            label: 'Store',
            value: shown.store ?? ALL,
            onChange: store => set({ store }),
            options: [
              { value: ALL, label: 'All stores' },
              ...STORES.map(({ id }) => ({ value: id })),
            ],
          },
          {
            id: 'channel',
            label: 'Channel',
            value: shown.channel ?? ALL,
            onChange: channel => set({ channel }),
            options: [
              { value: ALL, label: 'All channels' },
              ...CHANNELS.map(({ id }) => ({ value: id })),
            ],
          },
          {
            id: 'currency',
            label: 'Currency',
            value: shown.currency.id,
            onChange: currency => set({ currency }),
            options: CURRENCIES.map(({ id }) => ({ value: id })),
          },
        ]}
      />
      {/* DashRows moves its rows by their ids, so each passes through the
          row it draws. */}
      <DashRows>
        <Today id="today" />
        <Checkout id="checkout" />
        <Products id="products" />
      </DashRows>
    </DashFrame>
  );
}

export function KpiDashboard() {
  return (
    <Dashboard id="business-kpis" defaultRange="24h">
      <KpiProvider>
        <Page />
      </KpiProvider>
    </Dashboard>
  );
}
