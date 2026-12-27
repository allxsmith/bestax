import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Avatar,
  Block,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  RingProgress,
  Span,
  Strong,
  Table,
} from '@allxsmith/bestax-bulma';
import { ScatterChart } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { Leaderboard } from '../blocks/leaderboard';
import { SectionBox } from '../blocks/section-box';
import { money, salesApi, scopeOf } from '../api';
import { ScopeBar, useReloading, useRepHref } from '../composites/Scope';
import { useNarrow } from '../composites/useNarrow';

export async function repsLoader({ request }: LoaderFunctionArgs) {
  return salesApi.reps(scopeOf(request.url));
}

export function Reps() {
  const data = useLoaderData<typeof repsLoader>();
  const narrow = useNarrow();
  const loading = useReloading('/app/reps');
  const { team, reps } = data;
  const share = team.quota ? Math.round((team.booked / team.quota) * 100) : 0;
  // A rep with no wins in the period has no point to plot.
  const plotted = reps.filter(r => r.avgDeal !== null && r.winRate !== null);
  const point = (r: (typeof reps)[number]) => ({
    name: r.name,
    avgDeal: Math.round(r.avgDeal ?? 0),
    winRate: Math.round((r.winRate ?? 0) * 1000) / 10,
    pipeline: r.pipeline,
  });
  const repHref = useRepHref();
  return (
    <>
      <ScopeBar
        range={data.range}
        title="Reps"
        description="The team ranked by what each rep booked, against their quota."
      />
      <Columns isMultiline>
        <Column sizeDesktop="one-third" display="flex" flexDirection="column">
          <SectionBox
            icon="people-group"
            title="The team"
            note="Booked against the sum of every rep's quota"
            flexGrow="1"
          >
            <Flex justifyContent="center" py="3">
              <RingProgress
                size="large"
                value={Math.min(share, 100)}
                label="The team's quota booked"
                isRounded
              >
                {share}%
              </RingProgress>
            </Flex>
            <DescriptionList hasDividers aria-label="The team, in figures">
              <DescriptionList.Item label="Booked" value={money(team.booked)} />
              <DescriptionList.Item label="Quota" value={money(team.quota)} />
              <DescriptionList.Item
                label="At quota"
                value={`${team.atQuota} of ${reps.length}`}
              />
              <DescriptionList.Item
                label="Ramping"
                value={`${team.ramping} rep${team.ramping === 1 ? '' : 's'}`}
              />
            </DescriptionList>
          </SectionBox>
        </Column>
        <Column sizeDesktop="two-thirds" display="flex" flexDirection="column">
          <ChartPanel
            icon="braille"
            title="Win rate and deal size"
            note="Each rep, sized by their open pipeline"
            flexGrow="1"
          >
            <ScatterChart
              label="Each rep's win rate against their average deal, sized by open pipeline"
              dataKey={{ x: 'avgDeal', y: 'winRate', z: 'pipeline' }}
              nameKey="name"
              series={[
                {
                  name: 'ahead',
                  label: '85% of quota or more',
                  color: 'primary',
                  data: plotted.filter(r => r.attainment >= 85).map(point),
                },
                {
                  name: 'behind',
                  label: 'Under 85%',
                  color: 'warning',
                  data: plotted.filter(r => r.attainment < 85).map(point),
                },
              ]}
              xAxisLabel="Average deal"
              yAxisLabel="Win rate"
              zAxisLabel="Open pipeline"
              pointSizeRange={[120, 700]}
              // The axes start near the team's lowest figures, so the reps
              // spread out rather than bunch at the end of each axis.
              xAxisProps={{ domain: [40_000, 'auto'] }}
              yAxisProps={{ domain: [15, 'auto'] }}
              xValueFormatter={value => money(value, 0)}
              valueFormatter={value => `${value}%`}
              zValueFormatter={value => money(value)}
              hasLegend
              height={narrow ? 240 : 270}
            />
          </ChartPanel>
        </Column>
      </Columns>
      <SectionBox
        icon="ranking-star"
        title="Leaderboard"
        note="Ranked by what each rep booked"
        flush
        pb={narrow ? '2' : undefined}
      >
        {narrow || loading ? (
          <Leaderboard
            label="Every rep"
            goalLabel="of quota"
            loading={loading}
            entries={reps.map(rep => ({
              id: rep.id,
              name: rep.name,
              detail: `${rep.territory} · ${money(rep.booked)}`,
              progress: rep.attainment,
            }))}
            renderName={(entry, name) => (
              <Link to={repHref(entry.id)}>{name}</Link>
            )}
          />
        ) : (
          <Table
            isFullwidth
            isHoverable
            isResponsive
            aria-label="Every rep, ranked"
            mb="0"
          >
            <Table.Thead>
              <Table.Tr>
                <Table.Th pl="5">Place</Table.Th>
                <Table.Th>Rep</Table.Th>
                <Table.Th textAlign="right">Booked</Table.Th>
                <Table.Th>Of quota</Table.Th>
                <Table.Th textAlign="right">Win rate</Table.Th>
                <Table.Th textAlign="right">Won</Table.Th>
                <Table.Th textAlign="right">Cycle</Table.Th>
                <Table.Th pr="5">Twelve weeks</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {reps.map((rep, k) => (
                <Table.Tr key={rep.id}>
                  <Table.Td pl="5" isVcentered>
                    {k === 0 ? (
                      <Icon
                        name="crown"
                        textColor="warning"
                        colorShade="bold"
                        aria-label="1"
                        role="img"
                      />
                    ) : (
                      <Span textColor="grey" textWeight="semibold">
                        {k + 1}
                      </Span>
                    )}
                  </Table.Td>
                  <Table.Td isVcentered>
                    <Flex alignItems="center" gap="3">
                      <Avatar name={rep.name} size="32x32" aria-hidden />
                      <Block mb="0">
                        <Link to={repHref(rep.id)}>
                          <Strong>{rep.name}</Strong>
                        </Link>
                        <Paragraph textSize="7" textColor="grey">
                          {rep.territory}
                        </Paragraph>
                      </Block>
                      {rep.title.includes('ramping') && (
                        <PaleTag color="info" isRounded>
                          Ramping
                        </PaleTag>
                      )}
                    </Flex>
                  </Table.Td>
                  <Table.Td isVcentered textAlign="right" textWeight="semibold">
                    {money(rep.booked)}
                  </Table.Td>
                  <Table.Td isVcentered>
                    <PaleTag
                      color={
                        rep.attainment >= 100
                          ? 'success'
                          : rep.attainment >= 85
                            ? 'primary'
                            : rep.attainment >= 70
                              ? 'warning'
                              : 'danger'
                      }
                      isRounded
                    >
                      {rep.attainment}%
                    </PaleTag>
                  </Table.Td>
                  <Table.Td isVcentered textAlign="right">
                    {rep.winRate === null
                      ? '—'
                      : `${(rep.winRate * 100).toFixed(1)}%`}
                  </Table.Td>
                  <Table.Td isVcentered textAlign="right">
                    {rep.won}
                  </Table.Td>
                  <Table.Td isVcentered textAlign="right">
                    {rep.cycle === null ? '—' : `${rep.cycle} d`}
                  </Table.Td>
                  <Table.Td isVcentered pr="5">
                    <Sparkline
                      label={`${rep.name}, booked week by week`}
                      values={rep.trend}
                      color={rep.attainment >= 85 ? 'primary' : 'warning'}
                      height={28}
                    />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </SectionBox>
    </>
  );
}
