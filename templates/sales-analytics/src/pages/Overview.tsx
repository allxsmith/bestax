import { useState } from 'react';
import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Badge,
  Block,
  Button,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Progress,
  RingProgress,
  Skeleton,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { FunnelChart, LineChart } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { ActivityFeed } from '../blocks/activity-feed';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { Leaderboard } from '../blocks/leaderboard';
import { series, useLive } from '../blocks/live-data';
import { SectionBox } from '../blocks/section-box';
import { useSession } from '../blocks/auth-kit';
import {
  money,
  salesApi,
  scopeOf,
  type Overview as Data,
  type Win,
} from '../api';
import { ScopeBar, useReloading, useRepHref } from '../composites/Scope';
import { TerritoryMap } from '../composites/TerritoryMap';
import { useNarrow } from '../composites/useNarrow';

export async function overviewLoader({ request }: LoaderFunctionArgs) {
  return salesApi.overview(scopeOf(request.url));
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12
    ? 'Good morning'
    : hour < 18
      ? 'Good afternoon'
      : 'Good evening';
}

/**
 * The wins that land while the page is open: in the demo, the clock closes
 * the biggest deals at negotiation one by one, every few ticks, until it's
 * paused. A new scope starts again with nothing landed.
 */
function useArrivals(upcoming: Win[], scope: string) {
  const { tick } = useLive();
  const [start, setStart] = useState({ scope, tick });
  if (start.scope !== scope) setStart({ scope, tick });
  const count = Math.min(upcoming.length, Math.floor((tick - start.tick) / 4));
  return upcoming.slice(0, count).reverse();
}

/**
 * The bookings line with the wins that landed since the page opened: today's
 * figure rises by them, and the forecast's range starts from there, still
 * ending at the calls, which counted those deals already.
 */
function withLanded(buckets: Data['buckets'], landed: number) {
  const now = buckets.findLastIndex(b => b.booked !== null);
  if (!landed || now < 0) return buckets;
  const booked = (buckets[now].booked ?? 0) + landed;
  const left = buckets.length - 1 - now;
  const shift = (value: number | null, k: number) =>
    value === null
      ? null
      : Math.max(
          booked,
          Math.round(value + landed * (left ? 1 - (k - now) / left : 0))
        );
  return buckets.map((b, k) =>
    k < now
      ? b
      : {
          ...b,
          booked: b.booked === null ? null : booked,
          forecast: shift(b.forecast, k),
          low: shift(b.low, k),
          high: shift(b.high, k),
        }
  );
}

function TargetPanel({
  data,
  landed,
  loading,
}: {
  data: Data;
  landed: number;
  loading: boolean;
}) {
  const narrow = useNarrow();
  const { totals } = data;
  const closed = totals.closed + landed;
  const share = Math.round((closed / totals.target) * 100);
  const ahead = closed - totals.pace;
  const change = totals.lastYear ? closed / totals.lastYear - 1 : 0;
  return (
    <SectionBox
      icon="bullseye"
      title="Bookings against target"
      note="Booked so far, adding up, and where the forecast lands"
      actions={
        !loading &&
        closed > 0 && (
          <PaleTag color={ahead >= 0 ? 'success' : 'warning'} isRounded>
            <Icon name={ahead >= 0 ? 'arrow-trend-up' : 'arrow-trend-down'} />
            <Span>{ahead >= 0 ? 'Ahead of pace' : 'Behind pace'}</Span>
          </PaleTag>
        )
      }
      flexGrow="1"
    >
      {loading ? (
        <>
          <Skeleton variant="lines" lines={11} />
        </>
      ) : closed === 0 ? (
        <EmptyState
          icon={<Icon name="flag" />}
          title="Nothing booked yet"
          titleAs="h3"
          description={`The target is ${money(totals.target)}. The line starts with the first deal won.`}
        >
          <EmptyState.Actions>
            <Button as={Link} to="/app/pipeline">
              <Icon name="filter" />
              <Span>See the pipeline</Span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      ) : (
        <>
          <Flex
            justifyContent="space-between"
            alignItems="flex-end"
            flexWrap="wrap"
            gap="2"
          >
            {/* The figure keeps whole, and the target goes under it where
                the row has no room for both. */}
            <Flex alignItems="baseline" flexWrap="wrap" gap="3">
              <Title as="p" textSize="2" mb="0" flexShrink="0">
                {money(closed)}
              </Title>
              <Span textColor="grey">of {money(totals.target)}</Span>
            </Flex>
            <Span textSize="7" textColor="grey">
              <Span
                textColor={change >= 0 ? 'success' : 'danger'}
                colorShade="bold"
                textWeight="semibold"
                mr="2"
              >
                <Icon
                  name={change >= 0 ? 'arrow-up' : 'arrow-down'}
                  size="small"
                />
                {Math.abs(change * 100).toFixed(1)}%
              </Span>
              on last year, to date
            </Span>
          </Flex>
          <Flex alignItems="center" gap="3" mt="3" mb="1">
            <Progress
              value={Math.min(share, 100)}
              max={100}
              color="primary"
              size="small"
              mb="0"
              aria-label={`${share}% of the target booked`}
            />
            <Strong textSize="7" aria-hidden>
              {share}%
            </Strong>
          </Flex>
          <Paragraph textSize="7" textColor="grey" mb="3">
            {data.range.tag}: the pace to target is {money(totals.pace)}, so
            Tidewell is {money(Math.abs(ahead), 0)}{' '}
            {ahead >= 0 ? 'ahead' : 'behind'}.
          </Paragraph>
          <LineChart
            label="Booked against target, adding up"
            data={withLanded(data.buckets, landed)}
            dataKey="label"
            series={[
              { name: 'booked', label: 'Booked', color: 'primary' },
              {
                name: 'forecast',
                label: 'Forecast',
                color: 'primary',
                strokeDasharray: '6 4',
              },
              {
                name: 'lastYear',
                label: 'Last year',
                color: 'grey',
                strokeDasharray: '2 3',
              },
            ]}
            bands={[
              {
                series: 'forecast',
                lower: 'low',
                upper: 'high',
                label: 'Forecast range',
              },
            ]}
            referenceLines={[
              {
                y: totals.target,
                label: `Target ${money(totals.target)}`,
                color: 'success',
                labelPosition: 'insideTopLeft',
                ifOverflow: 'extendDomain',
              },
            ]}
            connectNulls={false}
            hasDots={false}
            valueFormatter={value => money(value, 1)}
            hasLegend
            height={narrow ? 220 : 260}
          />
        </>
      )}
    </SectionBox>
  );
}

function ForecastPanel({
  data,
  landed,
  loading,
}: {
  data: Data;
  landed: number;
  loading: boolean;
}) {
  const { totals } = data;
  // Wins that land live move from the call into closed won; the call itself
  // counted them already, so it stays where the reps put it.
  const closed = totals.closed + landed;
  const commit = Math.max(totals.commit, closed);
  const best = Math.max(totals.best, commit);
  const whole = Math.max(best, totals.target);
  const part = (value: number) => Math.round((value / whole) * 100);
  const rows: [string, string, 'primary' | 'link' | 'info'][] = [
    ['Closed won', money(closed), 'primary'],
    ['Commit', `+${money(commit - closed)}`, 'link'],
    ['Best case', `+${money(best - commit)}`, 'info'],
  ];
  return (
    <SectionBox
      icon="flag-checkered"
      title="Where we'll land"
      note="The reps' forecast call"
      flexGrow="1"
    >
      {loading ? (
        <Skeleton variant="lines" lines={6} />
      ) : (
        <>
          <Flex justifyContent="center" py="2">
            <RingProgress
              size="large"
              label="Forecast call"
              sections={[
                {
                  value: part(closed),
                  color: 'primary',
                  label: 'Closed won',
                },
                {
                  value: part(commit - closed),
                  color: 'link',
                  label: 'Commit',
                },
                {
                  value: part(best - commit),
                  color: 'info',
                  label: 'Best case',
                },
              ]}
            >
              {/* A size that fits inside the ring's hole. */}
              <Span textSize="4">{money(commit)}</Span>
            </RingProgress>
          </Flex>
          <Paragraph textAlign="centered" textSize="7" textColor="grey" mb="3">
            The commit call is{' '}
            <Strong>{Math.round((commit / totals.target) * 100)}%</Strong> of
            the target
          </Paragraph>
          {rows.map(([label, value, color]) => (
            <Flex
              key={label}
              alignItems="center"
              gap="2"
              py="2"
              justifyContent="space-between"
            >
              <Flex alignItems="center" gap="2">
                <Icon name="circle" textColor={color} size="small" />
                <Span>{label}</Span>
              </Flex>
              <Strong>{value}</Strong>
            </Flex>
          ))}
          <Link to="/app/forecast">
            <Span mr="1">Open the forecast</Span>
            <Icon name="arrow-right" size="small" />
          </Link>
        </>
      )}
    </SectionBox>
  );
}

function Tiles({ data, loading }: { data: Data; loading: boolean }) {
  const narrow = useNarrow();
  const { kpis } = data;
  const size = narrow ? 'small' : undefined;
  return (
    <Columns isMultiline isMobile mb="4">
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Win rate"
          value={kpis.winRate ?? '—'}
          format={{ style: 'percent', maximumFractionDigits: 1 }}
          locale="en-US"
          change={kpis.winRate === null ? undefined : kpis.winRateChange}
          changeFormat={{ style: 'percent', maximumFractionDigits: 1 }}
          description="vs Q3"
          icon="trophy"
          color="success"
        >
          <Sparkline
            label="Win rate, the last twelve weeks"
            color="success"
            values={series(31, 12, { start: 100, step: 2, drift: 0.3 })}
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Average deal"
          value={kpis.avgDeal ?? '—'}
          format={{
            style: 'currency',
            currency: 'USD',
            notation: 'compact',
            maximumFractionDigits: 1,
          }}
          locale="en-US"
          change={kpis.avgDeal === null ? undefined : kpis.avgDealChange}
          description="vs Q3"
          icon="sack-dollar"
        >
          <Sparkline
            label="Average deal, the last twelve weeks"
            values={series(32, 12, { start: 100, step: 3, drift: 0.25 })}
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Sales cycle"
          value={kpis.cycle === null ? '—' : `${kpis.cycle} days`}
          change={kpis.cycle === null ? undefined : kpis.cycleChange}
          changeFormat={{ maximumFractionDigits: 0 }}
          changeColor={kpis.cycleChange <= 0 ? 'success' : 'danger'}
          description="days, vs Q3"
          icon="stopwatch"
          color="info"
        >
          <Sparkline
            label="Sales cycle, the last twelve weeks"
            color="info"
            values={series(33, 12, { start: 100, step: 2, drift: -0.25 })}
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Pipeline coverage"
          value={
            kpis.coverage === null ? 'Met' : `${kpis.coverage.toFixed(1)}×`
          }
          change={kpis.coverage === null ? undefined : kpis.coverageChange}
          changeFormat={{ maximumFractionDigits: 1 }}
          description={
            kpis.coverage === null
              ? 'The target is booked'
              : 'of the gap to target'
          }
          icon="layer-group"
          color="link"
        >
          <Sparkline
            label="Pipeline coverage, the last twelve weeks"
            color="link"
            values={series(34, 12, { start: 100, step: 3, drift: 0.2 })}
          />
        </KpiTile>
      </Column>
    </Columns>
  );
}

const FUNNEL_COLORS = [
  'link',
  'primary',
  'primary-30',
  'primary-25',
  'success',
];
// The swatches beside the stage names, in the funnel's colors.
const FUNNEL_TEXT = [
  'link',
  'primary',
  'primary',
  'primary',
  'success',
] as const;

function FunnelPanel({ data, loading }: { data: Data; loading: boolean }) {
  const { funnel } = data;
  const first = funnel[0]?.count ?? 0;
  const won = funnel[funnel.length - 1]?.count ?? 0;
  return (
    <ChartPanel
      icon="filter"
      title="Pipeline by stage"
      note="The period's deals, by the furthest stage each reached"
      actions={
        !loading &&
        first > 0 && (
          <Tag isRounded>
            {((won / first) * 100).toFixed(1)}% qualified to won
          </Tag>
        )
      }
      flexGrow="1"
    >
      {loading ? (
        <Skeleton variant="lines" lines={8} />
      ) : (
        // Beside the funnel from a tablet up, and over it on a phone, where
        // the funnel needs the card's width.
        <Columns gap="2" mb="0">
          <Column
            isNarrow
            display="flex"
            flexDirection="column"
            justifyContent="space-around"
            py="4"
          >
            {funnel.map((f, k) => (
              <Block key={f.stage} mb="0">
                <Flex alignItems="center" gap="1">
                  <Icon name="circle" size="small" textColor={FUNNEL_TEXT[k]} />
                  <Span>{f.stage}</Span>
                </Flex>
                <Span textSize="7" textColor="grey" ml="5">
                  {k === 0
                    ? 'deals'
                    : `${Math.round((f.count / Math.max(funnel[k - 1].count, 1)) * 100)}% on`}
                </Span>
              </Block>
            ))}
          </Column>
          <Column>
            <FunnelChart
              label="Deals by the furthest stage reached"
              data={funnel.map((f, k) => ({
                name: f.stage,
                value: f.count,
                color: FUNNEL_COLORS[k],
              }))}
              labelsPosition="right"
              valueFormatter={value => value.toLocaleString('en-US')}
              height={250}
            />
          </Column>
        </Columns>
      )}
    </ChartPanel>
  );
}

export function Overview() {
  const data = useLoaderData<typeof overviewLoader>();
  const session = useSession();
  const loading = useReloading('/app');
  const repHref = useRepHref();
  const first = session?.user.name.split(' ')[0];
  const scope = `${data.range.label}|${data.leaders.map(l => l.id).join()}`;
  const arrived = useArrivals(data.upcoming, scope);
  const landed = arrived.reduce((sum, w) => sum + w.amount, 0);
  const wins = [...arrived, ...data.wins];
  return (
    <>
      <ScopeBar
        range={data.range}
        title={first ? `${greeting()}, ${first}` : 'Overview'}
        description="Where the quarter stands, and where it lands."
      />
      <Columns isMultiline>
        <Column sizeDesktop="two-thirds" display="flex" flexDirection="column">
          <TargetPanel data={data} landed={landed} loading={loading} />
        </Column>
        <Column sizeDesktop="one-third" display="flex" flexDirection="column">
          <ForecastPanel data={data} landed={landed} loading={loading} />
        </Column>
      </Columns>
      <Tiles data={data} loading={loading} />
      <Columns isMultiline>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <FunnelPanel data={data} loading={loading} />
        </Column>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <ChartPanel
            icon="map-location-dot"
            title="Attainment by territory"
            note="Booked against each territory's target"
            actions={
              <Link to="/app/territories">
                <Span mr="1">Territories</Span>
                <Icon name="arrow-right" size="small" />
              </Link>
            }
            flexGrow="1"
          >
            {loading ? (
              <Skeleton variant="lines" lines={8} />
            ) : (
              <TerritoryMap data={data.territories} height={280} />
            )}
          </ChartPanel>
        </Column>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <SectionBox
            icon="ranking-star"
            title="Leaderboard"
            note="Top reps by bookings, against their quota"
            actions={
              <Link to="/app/reps">
                <Span mr="1">All reps</Span>
                <Icon name="arrow-right" size="small" />
              </Link>
            }
            flush
            pb="2"
            flexGrow="1"
          >
            <Leaderboard
              label="Top reps"
              goalLabel="of quota"
              loading={loading}
              entries={data.leaders.slice(0, 5).map(rep => ({
                id: rep.id,
                name: rep.name,
                detail: `${rep.territory} · ${money(rep.booked)}`,
                progress: rep.attainment,
              }))}
              renderName={(entry, name) => (
                <Link to={repHref(entry.id)}>{name}</Link>
              )}
            />
          </SectionBox>
        </Column>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <SectionBox
            icon="trophy"
            title="Recent wins"
            note="Deals as they close"
            actions={
              <PaleTag color="success" isRounded>
                <Badge dot pulse color="success" mr="2" />
                Live
              </PaleTag>
            }
            flush
            pb="2"
            flexGrow="1"
          >
            <ActivityFeed
              variant="list"
              live
              loading={loading}
              rows={5}
              events={wins.slice(0, 5).map(win => ({
                id: win.id,
                icon: 'trophy',
                color: 'success',
                subject: win.company,
                title: win.company,
                announce: `${win.owner} won ${win.company}, ${money(win.amount, 1)}`,
                detail: `${win.product} · ${win.owner}`,
                value: money(win.amount, 1),
                time: win.when,
              }))}
              empty={
                <EmptyState
                  icon={<Icon name="trophy" />}
                  title="No wins yet"
                  titleAs="h3"
                  description="The first one lands here the moment it closes."
                />
              }
            />
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}
