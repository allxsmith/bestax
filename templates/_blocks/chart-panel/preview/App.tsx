import {
  Column,
  Columns,
  Container,
  Section,
  SegmentedControl,
  Tag,
} from '@allxsmith/bestax-bulma';
import { BarChart, AreaChart, PieChart } from '@allxsmith/bestax-charts';
import { ChartPanel, Sparkline } from './blocks/chart-panel';

// The block on its own: the panels a dashboard's overview is made of, with
// made-up numbers written out here.
const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const revenue = months.map((month, k) => ({
  month,
  starter: 6200 + k * 310,
  team: 14800 + k * 840 + (k % 3) * 220,
  business: 9100 + k * 760 + (k % 4) * 180,
}));
const weeks = [64, 71, 58, 80, 77, 85, 79, 92, 88, 95, 90, 104].map(
  (joined, k) => ({
    week: `W${k + 39}`,
    joined,
    left: [14, 19, 12, 22, 16, 18, 21, 15, 17, 13, 20, 16][k],
  })
);
const usd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  }).format(n);

export default function App() {
  return (
    <Section>
      <Container>
        <Columns isMultiline>
          <Column size="two-thirds">
            <ChartPanel
              icon="chart-area"
              title="Monthly recurring revenue"
              note="By plan, the last twelve months"
              actions={
                <SegmentedControl
                  aria-label="Range"
                  defaultValue="12"
                  size="small"
                >
                  <SegmentedControl.Segment value="3">
                    3 months
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="6">
                    6 months
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="12">
                    12 months
                  </SegmentedControl.Segment>
                </SegmentedControl>
              }
            >
              <AreaChart
                label="Monthly recurring revenue by plan"
                data={revenue}
                dataKey="month"
                type="stacked"
                series={[
                  { name: 'business', label: 'Business', color: 'primary' },
                  { name: 'team', label: 'Team', color: 'link' },
                  { name: 'starter', label: 'Starter', color: 'info' },
                ]}
                valueFormatter={usd}
                hasLegend
                fillOpacity={0.35}
                height={280}
              />
            </ChartPanel>
          </Column>
          <Column>
            <ChartPanel
              icon="chart-pie"
              title="Plan mix"
              note="1,284 workspaces on four plans"
            >
              <PieChart
                label="Workspaces by plan"
                data={[
                  { name: 'Free', value: 412, color: 'info' },
                  { name: 'Starter', value: 388, color: 'link' },
                  { name: 'Team', value: 341, color: 'primary' },
                  { name: 'Business', value: 143, color: 'success' },
                ]}
                isDonut
                centerLabel="1,284"
                hasLegend
                height={260}
              />
            </ChartPanel>
          </Column>
          <Column size="two-thirds">
            <ChartPanel
              icon="chart-column"
              title="Signups and cancellations"
              note="Workspaces a week"
              actions={
                <Tag color="success" isLight>
                  Net +1,018
                </Tag>
              }
            >
              <BarChart
                label="Signups and cancellations a week"
                data={weeks}
                dataKey="week"
                series={[
                  { name: 'joined', label: 'Joined', color: 'primary' },
                  { name: 'left', label: 'Cancelled', color: 'danger' },
                ]}
                hasLegend
                height={260}
              />
            </ChartPanel>
          </Column>
          <Column>
            <ChartPanel
              icon="heart-pulse"
              title="API traffic"
              note="The last minute"
              figure="12,840"
              figureLabel="requests a second"
            >
              <Sparkline
                label="Requests a second"
                values={[
                  12180, 12450, 12015, 12675, 12900, 12570, 12765, 12630, 13050,
                  12825, 12840,
                ]}
                area={false}
                height={64}
              />
            </ChartPanel>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
