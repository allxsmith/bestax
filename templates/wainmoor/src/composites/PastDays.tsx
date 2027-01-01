import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Label, ReferenceDot } from 'recharts';
import {
  Column,
  Columns,
  Flex,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart, LineChart, ScatterChart } from '@allxsmith/bestax-charts';
import { TARGET, type Reason } from '../data/day.ts';
import { percent, sum, whole } from '../data/format.ts';
import {
  daysIn,
  failuresByReason,
  PERIODS,
  SNOW,
  type Period,
} from '../data/history.ts';
import { VANS } from '../data/vans.ts';
import { failedFor } from './links.ts';
import { ListTick } from './ListTick.tsx';
import { Panel } from './Panel.tsx';
import { useWidth } from './useWidth.ts';

const POWERS = [
  { name: 'Electric', color: 'primary', shape: 'circle' },
  { name: 'Diesel', color: 'var(--diesel)', shape: 'diamond' },
] as const;

/** The rounds the pace chart names: both its ends, and the one off its line. */
const NAMED = [
  { round: 'Gantry Street', position: 'right' },
  { round: 'Brackwater', position: 'bottom' },
  { round: 'Easterholt', position: 'bottom' },
] as const;

const PaceChart = () => (
  <ScatterChart
    gridProps={{ strokeDasharray: '0' }}
    label="Stops an hour against miles between stops, by round"
    description="Rounds with stops further apart make fewer an hour. Brackwater makes fewer than the rounds as spread out as it is."
    series={POWERS.map(({ name, color, shape }) => ({
      name,
      color,
      shape,
      data: VANS.filter(van => van.power === name).map(van => ({
        round: `${van.id} ${van.round}`,
        spread: van.spread,
        pace: van.pace,
      })),
    }))}
    dataKey={{ x: 'spread', y: 'pace' }}
    nameKey="round"
    xAxisLabel="Miles between stops"
    yAxisLabel="Stops an hour"
    hasLegend
    height={300}
    xAxisProps={{ domain: [0, 6], ticks: [0, 2, 4, 6] }}
    yAxisProps={{ domain: [1, 5], ticks: [1, 2, 3, 4, 5], width: 44 }}
    chartProps={{ margin: { top: 8, right: 16, bottom: 6, left: 0 } }}
  >
    {NAMED.map(({ round, position }) => {
      const van = VANS.find(one => one.round === round);
      return (
        van && (
          <ReferenceDot
            key={round}
            x={van.spread}
            y={van.pace}
            r={6}
            fill="none"
            stroke="none"
          >
            <Label
              value={round}
              position={position}
              fill="var(--bulma-text)"
              fontSize={13}
            />
          </ReferenceDot>
        )
      );
    })}
  </ScatterChart>
);

/** The days before this one: how many stops kept their hour, and what went wrong. */
export function PastDays() {
  const navigate = useNavigate();
  const isPhone = useWidth() === 'phone';
  const [period, setPeriod] = useState<Period>('4w');
  const days = daysIn(period);
  const stops = sum(days.map(day => day.stops));
  const onTime = sum(days.map(day => day.onTime));
  const reasons = failuresByReason(days);
  const listFor = (reason: string) =>
    reasons.some(one => one.reason === reason && one.stops > 0)
      ? failedFor(reason as Reason, period)
      : null;
  const hasSnow = days.some(({ day }) => day === SNOW);
  return (
    <section aria-labelledby="past-days">
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="3"
        mt="6"
        mb="5"
      >
        <div>
          <Title as="h2" textSize="3" mb="0" id="past-days">
            Up to yesterday
          </Title>
          <Paragraph className="is-quiet">
            {whole(stops)} stops on {days.length} working days,{' '}
            {percent(onTime / stops)} of them on time.
          </Paragraph>
        </div>
        <SegmentedControl
          aria-label="Period"
          color="primary"
          value={period}
          onChange={next => {
            const picked = PERIODS.find(({ id }) => id === next);
            if (picked) setPeriod(picked.id);
          }}
        >
          {PERIODS.map(({ id, label }) => (
            <SegmentedControl.Segment key={id} value={id}>
              {label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </Flex>
      <Panel
        title="Stops reached in their promised hour"
        titleProps={{ as: 'h3' }}
        note={`Share of each day’s stops. The dashed line is the ${TARGET * 100}% target.${hasSnow ? ' Snow closed the hill roads on Jan 5.' : ''}`}
      >
        <LineChart
          gridProps={{ strokeDasharray: '0' }}
          label="Share of each day's stops reached in their promised hour"
          data={days.map(day => ({
            date: day.date,
            share: Math.round((day.onTime / day.stops) * 1000) / 10,
          }))}
          dataKey="date"
          series={[{ name: 'share', label: 'On time', color: 'primary' }]}
          curveType="linear"
          unit="%"
          height={270}
          referenceLines={[
            {
              y: TARGET * 100,
            },
          ]}
          xAxisProps={{ minTickGap: isPhone ? 34 : 26 }}
          yAxisProps={{
            domain: [86, 100],
            ticks: [88, 92, 96, 100],
            width: 44,
          }}
          chartProps={{ margin: { top: 8, right: 16, bottom: 0, left: 0 } }}
        />
      </Panel>
      <Columns>
        <Column sizeDesktop={5}>
          <Panel
            title="Why stops failed"
            titleProps={{ as: 'h3' }}
            note={`${sum(reasons.map(one => one.stops))} stops failed. Pick a bar or a reason to list them.`}
          >
            <BarChart
              label="Failed stops, by reason"
              orientation="vertical"
              data={reasons}
              dataKey="reason"
              series={[{ name: 'stops', label: 'Stops', color: 'primary' }]}
              grid="none"
              hasXAxis={false}
              showLabels
              height={300}
              barProps={{
                barSize: 20,
                radius: [0, 4, 4, 0],
                className: 'list-bar',
                onClick: ({ payload }: { payload?: { reason?: Reason } }) => {
                  if (payload?.reason)
                    void navigate(failedFor(payload.reason, period));
                },
              }}
              yAxisProps={{
                width: 116,
                axisLine: false,
                tick: props => (
                  <ListTick
                    {...props}
                    to={reason => listFor(reason)}
                    label={reason =>
                      `List the stops that failed: ${reason.toLowerCase()}`
                    }
                  />
                ),
              }}
              chartProps={{ margin: { top: 0, right: 40, bottom: 0, left: 0 } }}
            />
          </Panel>
        </Column>
        <Column sizeDesktop={7}>
          <Panel
            title="Pace against distance"
            titleProps={{ as: 'h3' }}
            note="Each point is a round, over all four weeks. Brackwater makes 2.5 stops an hour, where rounds as spread out make 2.8 or more."
          >
            <PaceChart />
          </Panel>
        </Column>
      </Columns>
    </section>
  );
}
