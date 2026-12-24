import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Avatar,
  Block,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  ScrollArea,
  Skeleton,
  Span,
  Strong,
  Table,
} from '@allxsmith/bestax-bulma';
import { BarChart, Heatmap, Sankey } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { ChartPanel } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { REPS, SOURCES } from '../data/seed';
import { money, salesApi, scopeOf, type Pipeline as Data } from '../api';
import { ScopeBar, useReloading, useRepHref } from '../composites/Scope';
import { StageTag } from '../composites/StageTag';
import { useNarrow } from '../composites/useNarrow';

export async function pipelineLoader({ request }: LoaderFunctionArgs) {
  return salesApi.pipeline(scopeOf(request.url));
}

const SOURCE_COLORS = {
  Inbound: 'primary',
  Outbound: 'link',
  Partners: 'info',
  Expansion: 'success',
} as const;

const NODE_COLORS: Record<string, string> = {
  Qualified: 'link',
  Demo: 'primary',
  Proposal: 'primary-30',
  Negotiation: 'primary-25',
  Won: 'success',
  'Still open': 'info',
  Lost: 'danger',
};

const repName = (id: string) => REPS.find(r => r.id === id)?.name ?? id;

function Figures({ data, loading }: { data: Data; loading: boolean }) {
  const narrow = useNarrow();
  const size = narrow ? 'small' : undefined;
  const { kpis } = data;
  const compact = {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 2,
  } as const;
  return (
    <Columns isMultiline isMobile mb="4">
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Open pipeline"
          value={kpis.open}
          format={compact}
          locale="en-US"
          description={`${kpis.openCount} open deals`}
          icon="layer-group"
          color="link"
        />
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Weighted"
          value={kpis.weighted}
          format={compact}
          locale="en-US"
          description="at each stage's odds"
          icon="scale-balanced"
        />
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Created this period"
          value={kpis.created}
          format={compact}
          locale="en-US"
          description={`${kpis.createdCount} new deals`}
          icon="seedling"
          color="success"
        />
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          loading={loading}
          label="Average age"
          value={`${kpis.avgAge} days`}
          description="since a deal opened"
          icon="hourglass-half"
          color="warning"
        />
      </Column>
    </Columns>
  );
}

function Flow({ data, loading }: { data: Data; loading: boolean }) {
  const narrow = useNarrow();
  const won = data.flow.links
    .filter(link => data.flow.nodes[link.target].name === 'Won')
    .reduce((sum, link) => sum + link.value, 0);
  const qualified = data.flow.links
    .filter(link => link.source === 0)
    .reduce((sum, link) => sum + link.value, 0);
  const chart = (
    <Sankey
      label="Where the period's deals went, stage by stage"
      data={{
        nodes: data.flow.nodes.map(node => ({
          name: node.name,
          color: NODE_COLORS[node.name],
        })),
        links: data.flow.links,
      }}
      nodePadding={22}
      linkOpacity={0.3}
      labels={{ value: 'Deals' }}
      // On a phone the flow keeps a readable width and scrolls sideways.
      width={narrow ? 640 : undefined}
      height={320}
    />
  );
  return (
    <ChartPanel
      icon="diagram-project"
      title="How the period's deals moved"
      note={`${qualified} qualified deals, by the stage each reached and where it went next`}
      actions={
        <PaleTag color="success" isRounded>
          {won} won
        </PaleTag>
      }
      mb="5"
    >
      {loading ? (
        <Skeleton variant="lines" lines={8} />
      ) : narrow ? (
        <>
          <Paragraph textSize="7" textColor="grey" mb="2">
            <Icon name="arrows-left-right" size="small" mr="1" />
            Scroll sideways to follow the deals
          </Paragraph>
          <ScrollArea
            orientation="horizontal"
            aria-label="How the period's deals moved"
          >
            {chart}
          </ScrollArea>
        </>
      ) : (
        chart
      )}
    </ChartPanel>
  );
}

function Stalled({ data, loading }: { data: Data; loading: boolean }) {
  const repHref = useRepHref();
  return (
    <SectionBox
      icon="triangle-exclamation"
      title="Stalled deals"
      note={`Over 30 days at their stage, biggest first: ${data.late.count} deals worth ${money(data.late.amount)}`}
      actions={
        <Link to="/app/deals?view=at-risk">
          <Span mr="1">Every deal at risk</Span>
          <Icon name="arrow-right" size="small" />
        </Link>
      }
      flush
    >
      {loading ? (
        <Block px="5" pb="5">
          <Skeleton variant="lines" lines={5} />
        </Block>
      ) : (
        <Table
          isFullwidth
          isHoverable
          isResponsive
          aria-label="Stalled deals"
          mb="0"
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th pl="5">Deal</Table.Th>
              <Table.Th displayMobile="none">Stage</Table.Th>
              <Table.Th displayMobile="none">Owner</Table.Th>
              <Table.Th>In stage</Table.Th>
              <Table.Th textAlign="right" pr="5">
                Amount
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.stalled.map(deal => (
              <Table.Tr key={deal.id}>
                <Table.Td pl="5">
                  <Strong display="block">{deal.company}</Strong>
                  <Paragraph textSize="7" textColor="grey">
                    {deal.next}
                  </Paragraph>
                </Table.Td>
                <Table.Td isVcentered displayMobile="none">
                  <StageTag stage={deal.stage} />
                </Table.Td>
                <Table.Td isVcentered displayMobile="none">
                  <Flex alignItems="center" gap="2">
                    <Avatar
                      name={repName(deal.owner)}
                      size="24x24"
                      aria-hidden
                    />
                    <Link to={repHref(deal.owner)}>{repName(deal.owner)}</Link>
                  </Flex>
                </Table.Td>
                <Table.Td isVcentered>
                  <PaleTag color="warning" isRounded>
                    <Icon name="clock" />
                    <Span>{deal.daysInStage} days</Span>
                  </PaleTag>
                </Table.Td>
                <Table.Td
                  isVcentered
                  textAlign="right"
                  pr="5"
                  textWeight="semibold"
                >
                  {money(deal.amount, 1)}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </SectionBox>
  );
}

export function Pipeline() {
  const data = useLoaderData<typeof pipelineLoader>();
  const loading = useReloading('/app/pipeline');
  return (
    <>
      <ScopeBar
        range={data.range}
        title="Pipeline"
        description={`${data.kpis.openCount} open deals worth ${money(data.kpis.open)}, and how they got there.`}
      />
      <Figures data={data} loading={loading} />
      <Flow data={data} loading={loading} />
      <Columns isMultiline>
        <Column
          sizeDesktop="three-fifths"
          display="flex"
          flexDirection="column"
        >
          <ChartPanel
            icon="chart-column"
            title="New pipeline by source"
            note="What the deals created in each slice of the period are worth"
            flexGrow="1"
          >
            {loading ? (
              <Skeleton variant="lines" lines={8} />
            ) : (
              <BarChart
                label="New pipeline by source"
                type="stacked"
                data={data.sources}
                dataKey="label"
                series={SOURCES.map(source => ({
                  name: source,
                  color: SOURCE_COLORS[source],
                }))}
                valueFormatter={value => money(value, 0)}
                hasLegend
                height={260}
              />
            )}
          </ChartPanel>
        </Column>
        <Column sizeDesktop="two-fifths" display="flex" flexDirection="column">
          <ChartPanel
            icon="hourglass-half"
            title="Time in stage"
            note="Open deals by how long they've sat at their stage"
            flexGrow="1"
          >
            {loading ? (
              <Skeleton variant="lines" lines={8} />
            ) : (
              <Heatmap
                label="Open deals by stage and time at it"
                data={data.aging}
                dataKey={{ x: 'bucket', y: 'stage', value: 'count' }}
                xCategories={data.ages}
                yCategories={['Qualified', 'Demo', 'Proposal', 'Negotiation']}
                highColor="primary"
                valueLabel="Deals"
                showLabels
                height={260}
              />
            )}
            <Paragraph textSize="7" textColor="grey" mt="2">
              <Icon name="circle-info" size="small" mr="1" />
              Past 30 days: {data.late.count} deals worth{' '}
              {money(data.late.amount)}.
            </Paragraph>
          </ChartPanel>
        </Column>
      </Columns>
      <Stalled data={data} loading={loading} />
      <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="5">
        Weighted pipeline counts each deal at its stage's odds of closing.
      </Paragraph>
    </>
  );
}
