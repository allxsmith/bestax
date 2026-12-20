import { useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Paragraph,
  RingProgress,
  SegmentedControl,
  Span,
  Strong,
  Table,
  Tag,
  Timeline,
} from '@allxsmith/bestax-bulma';
import { AreaChart, BarChart, PieChart } from '@allxsmith/bestax-charts';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import {
  between,
  series,
  useLiveSeries,
  useLiveValue,
} from '../blocks/live-data';
import { SectionBox } from '../blocks/section-box';
import { useSession } from '../blocks/auth-kit';
import { adminApi, ago, money } from '../api';
import { PageHeader } from '../composites/PageHeader';
import { PlanTag, StatusTag } from '../composites/Tags';
import { useNarrow } from '../composites/useNarrow';

export async function overviewLoader() {
  return adminApi.overview();
}

type Data = Awaited<ReturnType<typeof overviewLoader>>;

const compactUsd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  }).format(n);

function greeting() {
  const hour = new Date().getHours();
  return hour < 12
    ? 'Good morning'
    : hour < 18
      ? 'Good afternoon'
      : 'Good evening';
}

function Tiles({ kpis }: { kpis: Data['kpis'] }) {
  const narrow = useNarrow();
  const online = useLiveValue(
    kpis.online,
    (v, draw) => Math.max(200, Math.round(v + between(draw, -12, 12))),
    41
  );
  const onlineTrail = useLiveSeries(
    () => series(24, 24, { start: kpis.online - 30, step: 9, drift: 0.15 }),
    (last, draw) => Math.max(200, Math.round(last + between(draw, -12, 13))),
    42
  );
  return (
    <Columns isMultiline isMobile mb="4">
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Recurring revenue"
          value={kpis.mrr}
          format={{
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0,
          }}
          locale="en-US"
          change={kpis.mrrChange}
          description="vs November"
          icon="sack-dollar"
          color="primary"
        >
          <Sparkline
            label="Recurring revenue, the last 24 days"
            values={series(21, 24, { start: 100, step: 3, drift: 0.35 })}
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Workspaces"
          value={kpis.workspaces}
          locale="en-US"
          change={kpis.newThisMonth}
          changeFormat={{ maximumFractionDigits: 0 }}
          description="new this month"
          icon="building"
          color="link"
        >
          <Sparkline
            label="Workspaces, the last 24 days"
            color="link"
            values={series(22, 24, { start: 100, step: 2, drift: 0.3 })}
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Churn"
          value={kpis.churn}
          format={{ style: 'percent', maximumFractionDigits: 1 }}
          locale="en-US"
          change={kpis.churnChange}
          changeFormat={{ style: 'percent', maximumFractionDigits: 1 }}
          changeColor={kpis.churnChange <= 0 ? 'success' : 'danger'}
          description="vs last month"
          icon="person-walking-arrow-right"
          color="danger"
        >
          <Sparkline
            label="Churn, the last 24 days"
            color="danger"
            values={series(23, 24, { start: 100, step: 3, drift: -0.25 })}
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Members online"
          value={online}
          locale="en-US"
          description={`in ${kpis.onlineWorkspaces} workspaces`}
          live
        >
          <Sparkline
            label="Members online, the last minute"
            color="success"
            values={onlineTrail}
          />
        </KpiTile>
      </Column>
    </Columns>
  );
}

function RevenuePanel({ revenue }: { revenue: Data['revenue'] }) {
  const [range, setRange] = useState('12');
  return (
    <ChartPanel
      icon="chart-area"
      title="Monthly recurring revenue"
      note="By plan"
      actions={
        <SegmentedControl
          aria-label="Months shown"
          size="small"
          value={range}
          onChange={setRange}
        >
          {/* On a phone "months" is "mo", so the three share a row; each
              keeps "3 months" as its name. */}
          {['3', '6', '12'].map(months => (
            <SegmentedControl.Segment
              key={months}
              value={months}
              aria-label={`${months} months`}
            >
              {/* Each label whole, since a button lays its parts out side by
                  side and drops a space that starts one. */}
              <Span displayMobile="none">{months} months</Span>
              <Span displayTablet="none">{months} mo</Span>
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <AreaChart
        label="Monthly recurring revenue by plan"
        data={revenue.slice(-Number(range))}
        dataKey="month"
        type="stacked"
        series={[
          { name: 'business', label: 'Business', color: 'primary' },
          { name: 'team', label: 'Team', color: 'link' },
          { name: 'starter', label: 'Starter', color: 'info' },
        ]}
        valueFormatter={compactUsd}
        fillOpacity={0.3}
        hasLegend
        height={290}
      />
    </ChartPanel>
  );
}

function PlanMixPanel({ planMix }: { planMix: Data['planMix'] }) {
  const total = planMix.reduce((sum, p) => sum + p.count, 0);
  const color = {
    Free: 'info',
    Starter: 'link',
    Team: 'primary',
    Business: 'success',
  } as const;
  return (
    <ChartPanel
      icon="chart-pie"
      title="Plan mix"
      note={`${total.toLocaleString('en-US')} workspaces on four plans`}
    >
      <PieChart
        label="Workspaces by plan"
        data={planMix.map(p => ({
          name: p.plan,
          value: p.count,
          color: color[p.plan],
        }))}
        isDonut
        centerLabel={total.toLocaleString('en-US')}
        height={190}
      />
      <Table isFullwidth isNarrow aria-label="Workspaces by plan" mb="0" mt="3">
        <Table.Tbody>
          {planMix.map(p => (
            <Table.Tr key={p.plan}>
              <Table.Td>
                <Flex alignItems="center" gap="2">
                  <Icon name="square" textColor={color[p.plan]} size="small" />
                  {p.plan}
                </Flex>
              </Table.Td>
              <Table.Td textAlign="right" textWeight="semibold">
                {p.count.toLocaleString('en-US')}
              </Table.Td>
              {/* In the narrow column beside the sidebar, the donut shows the
                  share, and the plan and its count have the room. */}
              <Table.Td textAlign="right" displayDesktopOnly="none">
                <Span textColor="grey">
                  {total ? Math.round((p.count / total) * 100) : 0}%
                </Span>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </ChartPanel>
  );
}

function SignupsPanel({ signups }: { signups: Data['signups'] }) {
  const net = signups.reduce((sum, w) => sum + w.joined - w.left, 0);
  return (
    <ChartPanel
      icon="chart-column"
      title="Signups and cancellations"
      note="Workspaces a week, the last twelve weeks"
      actions={
        <Tag isRounded backgroundColor="success" backgroundColorShade="soft">
          <Icon
            name="arrow-trend-up"
            size="small"
            textColor="success"
            colorShade="bold"
          />
          <Span textColor="success" colorShade="bold">
            Net +{net.toLocaleString('en-US')}
          </Span>
        </Tag>
      }
    >
      <BarChart
        label="Workspaces that joined and cancelled each week"
        data={signups}
        dataKey="week"
        series={[
          { name: 'joined', label: 'Joined', color: 'primary' },
          { name: 'left', label: 'Cancelled', color: 'danger' },
        ]}
        hasLegend
        height={340}
      />
    </ChartPanel>
  );
}

function HealthPanel() {
  const traffic = useLiveSeries(
    () => series(44, 30, { start: 820, step: 35, min: 600, max: 1100 }),
    (last, draw) =>
      Math.round(Math.min(1100, Math.max(600, last + between(draw, -45, 45)))),
    43
  );
  const latency = useLiveValue(
    182,
    (v, draw) =>
      Math.round(Math.min(260, Math.max(140, v + between(draw, -8, 8)))),
    45
  );
  return (
    <ChartPanel
      icon="heart-pulse"
      title="System health"
      note="API traffic, the last minute"
      actions={
        <Tag isRounded backgroundColor="success" backgroundColorShade="soft">
          <Span textColor="success" colorShade="bold">
            Live
          </Span>
        </Tag>
      }
      figure={Math.round(traffic[traffic.length - 1]).toLocaleString('en-US')}
      figureLabel="requests a second"
    >
      <Sparkline
        label="Requests a second, the last minute"
        values={traffic}
        area={false}
        height={64}
      />
      {/* Side by side where the card has room for both, and one over the
          other where it doesn't, as in the narrow column beside the sidebar. */}
      <Grid minCol={5} gap={2} mt="3" mb="4">
        <Cell>
          <Flex flexDirection="column" alignItems="center" gap="2">
            <RingProgress
              value={99.98}
              label="Uptime"
              isMeter
              color="success"
              size="medium"
              isRounded
            >
              <Span textSize="7" textWeight="semibold">
                99.98%
              </Span>
            </RingProgress>
            <Block mb="0" textAlign="centered">
              <Strong>Uptime</Strong>
              <Paragraph textSize="7" textColor="grey">
                30 days, 9 min down
              </Paragraph>
            </Block>
          </Flex>
        </Cell>
        <Cell>
          <Flex flexDirection="column" alignItems="center" gap="2">
            <RingProgress
              value={72}
              label="API quota used"
              isMeter
              color="primary"
              size="medium"
              isRounded
            >
              <Span textSize="7" textWeight="semibold">
                72%
              </Span>
            </RingProgress>
            <Block mb="0" textAlign="centered">
              <Strong>API quota</Strong>
              <Paragraph textSize="7" textColor="grey">
                72M of 100M calls
              </Paragraph>
            </Block>
          </Flex>
        </Cell>
      </Grid>
      {/* The two are one height, each figure at its foot, so the figures
          sit level when one label takes two lines, and one is over the
          other where the card is too narrow for both. */}
      <Grid minCol={4} gap={3}>
        <Cell>
          <Box
            hasShadow={false}
            bgColor="scheme-main-ter"
            p="3"
            mb="0"
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
            fullHeight
          >
            <Paragraph textSize="7" textColor="grey">
              <Icon name="stopwatch" size="small" /> p95 latency
            </Paragraph>
            <Strong>{latency} ms</Strong>
          </Box>
        </Cell>
        <Cell>
          <Box
            hasShadow={false}
            bgColor="scheme-main-ter"
            p="3"
            mb="0"
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
            fullHeight
          >
            <Paragraph textSize="7" textColor="grey">
              <Icon name="bug" size="small" /> Errors
            </Paragraph>
            <Strong>0.12%</Strong>
          </Box>
        </Cell>
      </Grid>
    </ChartPanel>
  );
}

function NewestPanel({ newest }: { newest: Data['newest'] }) {
  return (
    <SectionBox
      icon="building-circle-check"
      title="Newest workspaces"
      note="Signed up in the last few days"
      actions={
        <Button size="small" color="ghost" as={Link} to="/app/customers">
          <Span>All customers</Span>
          <Icon name="arrow-right" />
        </Button>
      }
      flush
    >
      {/* On a phone the plan steps aside, as the status does, so the
          workspace keeps its name to a line. */}
      <Table isFullwidth isResponsive aria-label="Newest workspaces" mb="0">
        <Table.Thead>
          <Table.Tr>
            <Table.Th pl="5">Workspace</Table.Th>
            <Table.Th displayMobile="none">Plan</Table.Th>
            <Table.Th displayMobile="none">Status</Table.Th>
            <Table.Th pr="5" textAlign="right">
              MRR
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {newest.map(c => (
            <Table.Tr key={c.id}>
              <Table.Td pl="5">
                <Flex alignItems="center" gap="3">
                  <Avatar
                    name={c.name}
                    size="32x32"
                    shape="rounded"
                    displayMobile="none"
                    aria-hidden
                  />
                  <Block mb="0">
                    <Link to={`/app/customers/${c.id}`}>
                      <Strong textColor="link">{c.name}</Strong>
                    </Link>
                    <Paragraph textSize="7" textColor="grey">
                      {c.owner}
                    </Paragraph>
                  </Block>
                </Flex>
              </Table.Td>
              <Table.Td isVcentered displayMobile="none">
                <PlanTag plan={c.plan} />
              </Table.Td>
              <Table.Td isVcentered displayMobile="none">
                <StatusTag status={c.status} />
              </Table.Td>
              <Table.Td
                isVcentered
                pr="5"
                textAlign="right"
                textWeight="semibold"
              >
                {money(c.mrr)}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </SectionBox>
  );
}

function ActivityPanel({ activity }: { activity: Data['activity'] }) {
  return (
    <SectionBox
      icon="clock-rotate-left"
      title="Activity"
      note="Across every workspace"
    >
      <Timeline titleAs="p">
        {activity.map(a => (
          <Timeline.Item
            key={a.id}
            icon={a.icon}
            color={a.color}
            title={
              <>
                {a.who} <Span textWeight="normal">{a.what}</Span>
              </>
            }
            time={ago(a.minutes)}
          />
        ))}
      </Timeline>
    </SectionBox>
  );
}

/** The overview's figures as a CSV file, for a spreadsheet. */
function download(data: Data) {
  const rows = [
    ['Month', 'Starter', 'Team', 'Business'],
    ...data.revenue.map(r => [r.month, r.starter, r.team, r.business]),
  ];
  const csv = rows.map(row => row.join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = 'mossgate-revenue.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

export function Overview() {
  const data = useLoaderData<typeof overviewLoader>();
  const session = useSession();
  const first = session?.user.name.split(' ')[0];
  return (
    <>
      <PageHeader
        title={first ? `${greeting()}, ${first}` : 'Dashboard'}
        description="Mossgate's workspaces, revenue and usage."
        actions={
          <>
            <Button onClick={() => download(data)}>
              <Icon name="download" />
              <Span>Export</Span>
            </Button>
          </>
        }
      />
      <Tiles kpis={data.kpis} />
      <Columns isMultiline>
        <Column sizeDesktop="two-thirds">
          <RevenuePanel revenue={data.revenue} />
        </Column>
        <Column sizeDesktop="one-third">
          <PlanMixPanel planMix={data.planMix} />
        </Column>
        <Column sizeDesktop="two-thirds">
          <SignupsPanel signups={data.signups} />
        </Column>
        <Column sizeDesktop="one-third">
          <HealthPanel />
        </Column>
        <Column sizeDesktop="two-thirds">
          <NewestPanel newest={data.newest} />
        </Column>
        <Column sizeDesktop="one-third">
          <ActivityPanel activity={data.activity} />
        </Column>
      </Columns>
    </>
  );
}
