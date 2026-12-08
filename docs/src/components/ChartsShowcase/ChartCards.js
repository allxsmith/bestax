import { useState } from 'react';
import {
  Box,
  Column,
  Columns,
  ConfigProvider,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart, BarChart, PieChart } from '@allxsmith/bestax-charts';
import ShadowPreview from '@site/src/components/ShadowPreview';

/*
 * The charts section's three live charts. A module of its own, which the
 * section loads with React.lazy once it comes near the viewport, so Recharts
 * and the charts package stay out of the homepage's first load.
 *
 * The data is made up, to show the charts.
 */

// The category key heads the first column of a chart's data table, so it's
// written as the table shows it: Month, Week.
const ORDERS = [
  { Month: 'Jan', online: 1200, store: 900 },
  { Month: 'Feb', online: 1900, store: 1200 },
  { Month: 'Mar', online: 1500, store: 1000 },
  { Month: 'Apr', online: 2100, store: 1100 },
  { Month: 'May', online: 2400, store: 1300 },
  { Month: 'Jun', online: 2800, store: 1250 },
];

const USERS = [
  { Week: 'Wk 1', users: 3200 },
  { Week: 'Wk 2', users: 3900 },
  { Week: 'Wk 3', users: 3700 },
  { Week: 'Wk 4', users: 4600 },
  { Week: 'Wk 5', users: 5100 },
  { Week: 'Wk 6', users: 4800 },
  { Week: 'Wk 7', users: 5900 },
  { Week: 'Wk 8', users: 6400 },
];

// Priorities run in order, so they're shades of one color, light to dark,
// as the Charts guide advises.
const TICKETS = [
  { name: 'Low', value: 52, color: 'primary-60' },
  { name: 'Medium', value: 31, color: 'primary-45' },
  { name: 'High', value: 17, color: 'primary-30' },
];

const CARDS = [
  {
    key: 'orders',
    title: 'Orders',
    chart: props => (
      <BarChart
        label="Orders by month, online and in store"
        description="Online orders more than doubled from January to June, while orders in store stayed between 900 and 1,300 a month."
        data={ORDERS}
        dataKey="Month"
        series={[
          { name: 'online', label: 'Online', color: 'primary' },
          { name: 'store', label: 'In store', color: 'info' },
        ]}
        hasLegend
        height={220}
        {...props}
      />
    ),
  },
  {
    key: 'users',
    title: 'Active users',
    chart: props => (
      <AreaChart
        label="Active users by week"
        description="Weekly active users doubled over eight weeks, from 3,200 to 6,400."
        data={USERS}
        dataKey="Week"
        series={[{ name: 'users', label: 'Active users', color: 'link' }]}
        height={220}
        {...props}
      />
    ),
  },
  {
    key: 'tickets',
    title: 'Tickets',
    chart: props => (
      <PieChart
        label="Support tickets by priority"
        description="100 tickets: 52 low, 31 medium and 17 high priority."
        data={TICKETS}
        isDonut
        centerLabel="100"
        hasLegend
        height={220}
        {...props}
      />
    ),
  },
];

// Rendered inside the shadow root. The table view hides the drawing and its
// legend, and `showTable` puts the chart's own data table on screen: the one
// a screen reader reads in either view.
const CARDS_CSS = `
  .chart-card {
    height: 100%;
    margin: 0;
  }
  .chart-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .chart-card-head .title {
    margin: 0;
  }
  /* !important, as the legend's own is-flex is. */
  .chart-card.is-table-view .chart-plot,
  .chart-card.is-table-view .chart-legend {
    display: none !important;
  }
  .chart-card .chart-table {
    margin-bottom: 0;
  }
`;

function ChartCard({ card }) {
  const [view, setView] = useState('chart');
  const isTable = view === 'table';
  return (
    <Box className={`chart-card${isTable ? ' is-table-view' : ''}`}>
      <div className="chart-card-head">
        <Title as="h3" textSize="6">
          {card.title}
        </Title>
        <SegmentedControl
          aria-label={`Show ${card.title.toLowerCase()} as`}
          size="small"
          value={view}
          onChange={setView}
        >
          <SegmentedControl.Segment value="chart">
            Chart
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="table">
            Table
          </SegmentedControl.Segment>
        </SegmentedControl>
      </div>
      {card.chart({ showTable: isTable })}
    </Box>
  );
}

export default function ChartCards() {
  // Where anything the charts portal goes: inside the shadow root, so it
  // keeps the root's styles.
  const [portalTarget, setPortalTarget] = useState(null);
  return (
    <ShadowPreview extraStyles={CARDS_CSS}>
      <ConfigProvider portalContainer={portalTarget ?? undefined}>
        <Columns isDesktop>
          {CARDS.map(card => (
            <Column key={card.key}>
              <ChartCard card={card} />
            </Column>
          ))}
        </Columns>
      </ConfigProvider>
      <div ref={setPortalTarget} />
    </ShadowPreview>
  );
}
