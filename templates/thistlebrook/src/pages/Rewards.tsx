import { useState } from 'react';
import { useLoaderData } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Notification,
  Paragraph,
  RadioCard,
  Radios,
  RingProgress,
} from '@allxsmith/bestax-bulma';
import { BarChart, PieChart, type ChartSlice } from '@allxsmith/bestax-charts';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import {
  Callout,
  Figure,
  PageHeader,
  dollars,
  money,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { bankApi } from '../api';
import { ChoiceGrid } from '../composites/ChoiceGrid';
import { useChange } from '../composites/useChange';

export async function rewardsLoader() {
  return bankApi.rewards();
}

const COLORS = ['primary', 'info', 'success', 'warning', 'danger'] as const;

const WAYS = [
  {
    value: 'Statement credit',
    text: "Comes off the card's balance",
  },
  {
    value: 'Into Savings ••0004',
    text: 'Lands as cash and earns interest',
  },
  {
    value: 'Gift card',
    text: 'For Tinplate Coffee, Cobble Lane Books or Bellows Cinema',
  },
];

const count = (points: number) => points.toLocaleString('en-US');

/** What the card has earned, where from, and the ways to spend it. */
export function Rewards() {
  const data = useLoaderData<typeof rewardsLoader>();
  const { busy, error, run } = useChange();
  const [how, setHow] = useState(WAYS[0].value);
  const [said, setSaid] = useState('');
  const best = data.sources[0];
  const redeem = async () => {
    setSaid('');
    const { points, worth } = data;
    if (await run(() => bankApi.redeem(how)))
      setSaid(`${count(points)} points redeemed for ${money(worth)}: ${how}.`);
  };
  return (
    <>
      <PageHeader
        title="Rewards"
        description="What the Everyday card has earned, and where it can go."
      />
      {said && (
        <Notification color="success" isLight role="status">
          {said}
        </Notification>
      )}
      <Columns>
        <Column sizeDesktop="5">
          <Box style={{ height: '100%' }}>
            <Flex alignItems="center" gap="5" flexWrap="wrap">
              <RingProgress
                value={data.points}
                max={data.nextAt}
                color="primary"
                label="Points toward the next reward"
              >
                {Math.round((data.points / data.nextAt) * 100)}%
              </RingProgress>
              <Figure
                label="Points to spend"
                value={count(data.points)}
                size="2"
                note={`Worth ${money(data.worth)}. ${count(
                  data.nextAt - data.points
                )} more for a ${dollars(data.nextAt / 100)} credit.`}
              />
            </Flex>
          </Box>
        </Column>
        <Column sizeDesktop="4">
          <Box style={{ height: '100%' }}>
            <Figure
              label="Earned this year"
              value={money(data.earnedYear)}
              size="3"
              note={`Up ${data.change}% on last year`}
            />
            <Sparkline
              label="Rewards earned so far this year, by month"
              values={data.trend}
              color="success"
            />
          </Box>
        </Column>
        <Column sizeDesktop="3">
          <Box style={{ height: '100%' }}>
            <Figure
              label="Best category"
              value={best.category}
              size="4"
              note={`3% back: ${dollars(best.earned)} of this year's rewards`}
            />
          </Box>
        </Column>
      </Columns>
      <Columns>
        <Column sizeDesktop="7">
          <ChartPanel
            icon="chart-column"
            title="Earned by month"
            note="Points, the last six months"
            mb="5"
          >
            <BarChart
              label="Points earned by month"
              data={data.months}
              dataKey="month"
              series={[{ name: 'points', label: 'Points', color: 'primary' }]}
              valueFormatter={count}
              hasLegend={false}
              height={240}
            />
          </ChartPanel>
          <ChartPanel
            icon="chart-pie"
            title="Where it came from"
            note="This year's rewards by category, in dollars"
          >
            <PieChart
              isDonut
              hasLegend
              label="This year's rewards by category"
              data={data.sources.map(
                ({ category, earned }, at): ChartSlice => ({
                  name: category,
                  value: earned,
                  color: COLORS[at],
                })
              )}
              centerLabel={dollars(data.earnedYear)}
              valueFormatter={value => money(value)}
              height={260}
            />
          </ChartPanel>
        </Column>
        <Column sizeDesktop="5">
          <SectionBox
            icon="gift"
            title="Redeem"
            note="Takes effect right away"
            mb="5"
          >
            <Radios
              label="How to redeem"
              name="how"
              value={how}
              onChange={setHow}
            >
              <ChoiceGrid columns={1}>
                {' '}
                {WAYS.map(way => (
                  <RadioCard
                    key={way.value}
                    value={way.value}
                    title={way.value}
                    description={way.text}
                  />
                ))}{' '}
              </ChoiceGrid>
            </Radios>
            {error && (
              <Callout
                color="danger"
                icon="circle-exclamation"
                title={error}
                role="alert"
              />
            )}
            <Button
              color="primary"
              isFullwidth
              isLoading={busy}
              disabled={data.points === 0}
              onClick={() => void redeem()}
            >
              {data.points === 0
                ? 'No points to redeem yet'
                : `Redeem ${count(data.points)} points for ${money(data.worth)}`}
            </Button>
          </SectionBox>
          {data.redeemed.length > 0 && (
            <SectionBox icon="clock-rotate-left" title="Redeemed">
              {data.redeemed.map(({ how: way, points }, at) => (
                <Flex key={at} justifyContent="space-between" mb="2">
                  <Paragraph>{way}</Paragraph>
                  <Paragraph textWeight="semibold">
                    {count(points)} points
                  </Paragraph>
                </Flex>
              ))}
            </SectionBox>
          )}
        </Column>
      </Columns>
      <Paragraph textSize="7" textColor="grey" textAlign="centered">
        Points are invented and worth nothing outside this demo.
      </Paragraph>
    </>
  );
}
