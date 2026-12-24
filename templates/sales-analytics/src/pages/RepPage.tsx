import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Avatar,
  Block,
  Breadcrumb,
  Button,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart, ComposedChart, RadarChart } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { ActivityFeed } from '../blocks/activity-feed';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { dollars, money, salesApi, scopeOf, shortDay } from '../api';
import { StageTag } from '../composites/StageTag';
import { useScope } from '../composites/Scope';
import { useNarrow } from '../composites/useNarrow';

export async function repLoader({ params, request }: LoaderFunctionArgs) {
  return salesApi.rep(String(params.id), scopeOf(request.url));
}

export function RepPage() {
  const { rep, team, skills, monthly, deals, activity, range } =
    useLoaderData<typeof repLoader>();
  const narrow = useNarrow();
  // The breadcrumbs keep the period the page shows.
  const { period } = useScope();
  const search = period === 'quarter' ? '' : `?period=${period}`;
  const size = narrow ? 'small' : undefined;
  const first = rep.name.split(' ')[0];
  const open = deals.reduce((sum, d) => sum + d.amount, 0);
  return (
    <>
      <Breadcrumb mb="4" aria-label="You are here">
        <li>
          <Link to={`/app/reps${search}`}>
            <Icon name="user-tie" size="small" />
            <span>Reps</span>
          </Link>
        </li>
        <li className="is-active">
          <Link to={`/app/reps/${rep.id}${search}`} aria-current="page">
            {rep.name}
          </Link>
        </li>
      </Breadcrumb>
      <Flex
        as="header"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="4"
        mb="5"
      >
        <Flex alignItems="center" gap="4">
          <Avatar name={rep.name} size="64x64" color="primary" aria-hidden />
          <Block mb="0">
            <Flex alignItems="center" flexWrap="wrap" gap="2">
              <Title as="h1" textSize="4" mb="0">
                {rep.name}
              </Title>
              <PaleTag
                color={rep.attainment >= 100 ? 'success' : 'warning'}
                isRounded
              >
                <Icon
                  name={
                    rep.attainment >= 100 ? 'circle-check' : 'hourglass-half'
                  }
                />
                <Span>{rep.attainment}% of quota</Span>
              </PaleTag>
              {rep.ramping && (
                <PaleTag color="info" isRounded>
                  Ramping
                </PaleTag>
              )}
            </Flex>
            <Flex flexWrap="wrap" gap="3" mt="1" textColor="grey" textSize="7">
              <Span>
                <Icon name="id-badge" size="small" mr="1" />
                {rep.title}
              </Span>
              <Span>
                <Icon name="map-location-dot" size="small" mr="1" />
                {rep.territory}
              </Span>
              <Span>
                <Icon name="calendar" size="small" mr="1" />
                Since {rep.since}
              </Span>
              <Span>
                <Icon name="clock" size="small" mr="1" />
                {range.label.split(' · ')[0]}
              </Span>
            </Flex>
          </Block>
        </Flex>
        <Flex gap="2" flexWrap="wrap">
          <Button as="a" href={`mailto:${rep.email}`}>
            <Icon name="envelope" />
            <Span>Message</Span>
          </Button>
          <Button as={Link} to="/app/forecast">
            <Icon name="bullseye" />
            <Span>{first}'s call</Span>
          </Button>
        </Flex>
      </Flex>
      <Columns isMultiline isMobile mb="4">
        <Column sizeMobile="half" sizeDesktop="one-quarter">
          <KpiTile
            size={size}
            label="Booked"
            value={rep.booked}
            format={{
              style: 'currency',
              currency: 'USD',
              notation: 'compact',
              maximumFractionDigits: 1,
            }}
            locale="en-US"
            description={`of ${money(rep.quota)} quota`}
            icon="sack-dollar"
          >
            <Sparkline
              label={`${rep.name}, booked week by week`}
              values={rep.trend}
            />
          </KpiTile>
        </Column>
        <Column sizeMobile="half" sizeDesktop="one-quarter">
          <KpiTile
            size={size}
            label="Win rate"
            value={rep.winRate ?? '—'}
            format={{ style: 'percent', maximumFractionDigits: 1 }}
            locale="en-US"
            change={
              rep.winRate === null ? undefined : rep.winRate - team.winRate
            }
            changeFormat={{ style: 'percent', maximumFractionDigits: 1 }}
            description="vs the team"
            icon="trophy"
            color="success"
          />
        </Column>
        <Column sizeMobile="half" sizeDesktop="one-quarter">
          <KpiTile
            size={size}
            label="Average deal"
            value={rep.avgDeal ?? '—'}
            format={{
              style: 'currency',
              currency: 'USD',
              notation: 'compact',
              maximumFractionDigits: 1,
            }}
            locale="en-US"
            change={
              rep.avgDeal !== null && team.avgDeal
                ? rep.avgDeal / team.avgDeal - 1
                : undefined
            }
            description="vs the team"
            icon="scale-balanced"
            color="link"
          />
        </Column>
        <Column sizeMobile="half" sizeDesktop="one-quarter">
          <KpiTile
            size={size}
            label="Sales cycle"
            value={rep.cycle === null ? '—' : `${rep.cycle} days`}
            change={rep.cycle === null ? undefined : rep.cycle - team.cycle}
            changeFormat={{ maximumFractionDigits: 0 }}
            changeColor={
              rep.cycle !== null && rep.cycle <= team.cycle
                ? 'success'
                : 'danger'
            }
            description="days vs the team"
            icon="stopwatch"
            color="info"
          />
        </Column>
      </Columns>
      <Columns isMultiline>
        <Column sizeDesktop="two-thirds" display="flex" flexDirection="column">
          <ChartPanel
            icon="chart-column"
            title="Booked against quota"
            note="Month by month, 2026"
            flexGrow="1"
          >
            <ComposedChart
              label={`${rep.name}, booked against quota by month`}
              data={monthly}
              dataKey="month"
              series={[
                {
                  name: 'booked',
                  label: 'Booked',
                  color: 'primary',
                  type: 'bar',
                },
                {
                  name: 'quota',
                  label: 'Monthly quota',
                  color: 'success',
                  strokeDasharray: '5 4',
                },
              ]}
              hasDots={false}
              valueFormatter={value => money(value, 0)}
              hasLegend
              height={260}
            />
          </ChartPanel>
        </Column>
        <Column sizeDesktop="one-third" display="flex" flexDirection="column">
          <ChartPanel
            icon="chart-simple"
            title="Win rate by stage"
            note={`${first} against the team's average`}
            flexGrow="1"
          >
            {/* A radar needs its spokes' names round it, which leave it a
                sliver on a phone, so there the same rates are bars, a stage
                to a row, across the card. */}
            {narrow ? (
              <BarChart
                label={`${rep.name}'s win rate at each stage, against the team`}
                data={skills}
                dataKey="skill"
                orientation="vertical"
                series={[
                  { name: 'rep', label: first, color: 'primary' },
                  { name: 'team', label: 'Team', color: 'grey' },
                ]}
                valueFormatter={value => `${value}%`}
                xAxisProps={{ domain: [0, 100] }}
                yAxisProps={{ width: 88 }}
                hasLegend
                height={320}
              />
            ) : (
              <RadarChart
                label={`${rep.name}'s win rate at each stage, against the team`}
                data={skills}
                dataKey="skill"
                series={[
                  { name: 'rep', label: first, color: 'primary' },
                  {
                    name: 'team',
                    label: 'Team',
                    color: 'grey',
                    fillOpacity: 0.1,
                    strokeDasharray: '3 3',
                  },
                ]}
                radiusAxisProps={{ domain: [0, 100] }}
                // Room round the spokes for their names in a third of the page.
                chartProps={{
                  outerRadius: '58%',
                  margin: { top: 8, right: 44, bottom: 8, left: 44 },
                }}
                hasLegend
                height={260}
              />
            )}
          </ChartPanel>
        </Column>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <SectionBox
            icon="handshake"
            title="Open deals"
            note={`${deals.length} soonest to close, worth ${money(open)}`}
            actions={
              <Link to={`/app/deals?owner=${rep.id}`}>
                <Span mr="1">Every deal</Span>
                <Icon name="arrow-right" size="small" />
              </Link>
            }
            flush
            pb="2"
            flexGrow="1"
          >
            <ActivityFeed
              variant="list"
              events={deals.map(d => ({
                id: d.id,
                icon: 'handshake',
                subject: d.company,
                title: d.company,
                detail: (
                  <>
                    {d.product} · closes {shortDay(d.close)}{' '}
                    <StageTag stage={d.stage} />
                  </>
                ),
                value: dollars(d.amount),
                time: `${d.daysInStage} days at stage`,
              }))}
              empty={
                <EmptyState
                  size="small"
                  icon={<Icon name="handshake" />}
                  title="No open deals"
                  titleAs="h3"
                  description={`${first} has nothing open right now.`}
                />
              }
            />
          </SectionBox>
        </Column>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <SectionBox
            icon="clock-rotate-left"
            title="Activity"
            note={`What ${first} did lately`}
            flexGrow="1"
          >
            <ActivityFeed
              events={activity.map(a => ({
                id: a.id,
                icon: a.icon,
                color: a.color,
                title: a.text,
                detail: a.detail,
                time: a.when,
              }))}
              empty={
                <EmptyState
                  size="small"
                  icon={<Icon name="clock-rotate-left" />}
                  title="Nothing yet"
                  titleAs="h3"
                  description="Deals won and moved land here."
                />
              }
            />
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}
