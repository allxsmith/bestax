import { useId, useState, type ReactNode } from 'react';
import { ReferenceDot } from 'recharts';
import { Paragraph, Title, ToggleButton } from '@allxsmith/bestax-bulma';
import { BarChart, Heatmap, LineChart } from '@allxsmith/bestax-charts';
import {
  COSTS,
  FERRY,
  QUEUE,
  QUEUE_DAYS,
  QUEUE_HOURS,
  TRIPS,
} from '../data/figures';
import { useIsPhone } from './hooks';

const BLUE = 'var(--bell-blue)';
const RED = 'var(--bell-red)';
const GRID = { strokeDasharray: '0' };
const INK = 'var(--bulma-text-strong)';

/** A chart in a story: what it says, what it counts, and who counted. */
export function ChartStory({
  title,
  counts,
  source,
  children,
}: {
  title: string;
  counts: string;
  source: string;
  /** The chart, told whether the reader asked for its numbers. */
  children: (showTable: boolean) => ReactNode;
}) {
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  return (
    <section className="chart-story" aria-labelledby={id}>
      <Title as="h2" className="hd is-32" id={id} mb="0">
        {title}
      </Title>
      <Paragraph className="dek is-18">{counts}</Paragraph>
      <div className="chart-box">{children(showTable)}</div>
      <div className="chart-foot">
        <span>{source}</span>
        <ToggleButton
          className="link-button"
          size="small"
          pressed={showTable}
          onPressedChange={setShowTable}
          aria-label={`See the numbers: ${title}`}
        >
          See the numbers
        </ToggleButton>
      </div>
    </section>
  );
}

const thousands = (value: number) => (value ? `${value}K` : '0');

interface MonthTickProps {
  x: number | string;
  y: number | string;
  payload: { value: unknown };
}

/** A month's first letter, and the year under the first month of each. */
function MonthTick({
  x,
  y,
  month,
  letterSize,
}: Pick<MonthTickProps, 'x' | 'y'> & { month: string; letterSize: number }) {
  const [name = '', year] = month.split(' ');
  const startsYear = name === 'January' || month === FERRY[0]!.month;
  return (
    <text x={x} y={y} textAnchor="middle" fill="var(--bulma-text-weak)">
      {letterSize > 0 && (
        <tspan x={x} dy="0.9em" fontSize={letterSize}>
          {name.slice(0, 1)}
        </tspan>
      )}
      {startsYear && (
        <tspan
          x={x}
          dy={letterSize > 0 ? '1.5em' : '0.9em'}
          fontSize={13}
          fontWeight={600}
          textAnchor={letterSize > 0 ? 'middle' : 'start'}
        >
          {year}
        </tspan>
      )}
    </text>
  );
}

/** Everyone the ferry carried, a bar to a month. */
export function FerryBars({
  isSmall,
  showTable,
}: {
  /** Beside other things: shorter, and with the years alone under it. */
  isSmall?: boolean;
  showTable?: boolean;
}) {
  const isPhone = useIsPhone();
  const most = FERRY.reduce((best, row) =>
    row.passengers > best.passengers ? row : best
  );
  return (
    <BarChart
      label="Ferry passengers a month"
      description="From May 2025 to April 2027, most in each August."
      data={FERRY}
      dataKey="month"
      series={[{ name: 'passengers', label: 'Passengers', color: BLUE }]}
      height={isSmall ? 200 : 320}
      valueFormatter={thousands}
      gridProps={GRID}
      showTable={showTable}
      barProps={{ radius: [3, 3, 0, 0] }}
      xAxisProps={{
        interval: 0,
        height: isSmall ? 26 : 44,
        tick: ({ x, y, payload }: MonthTickProps) => (
          <MonthTick
            x={x}
            y={y}
            month={String(payload.value)}
            letterSize={isSmall ? 0 : isPhone ? 11 : 13}
          />
        ),
      }}
      yAxisProps={{ width: 36, ticks: [0, 10, 20, 30, 40], domain: [0, 40] }}
      chartProps={{
        barCategoryGap: isSmall || isPhone ? 2 : '22%',
        margin: { top: 20, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ReferenceDot
        x={most.month}
        y={most.passengers}
        r={0}
        label={{
          value: thousands(most.passengers),
          position: 'top',
          offset: 9,
          fill: INK,
          fontWeight: 700,
          fontSize: 13,
        }}
      />
    </BarChart>
  );
}

/** The same trip two ways, by the hour it starts. */
export function TripLines({ showTable }: { showTable?: boolean }) {
  const isPhone = useIsPhone();
  const last = TRIPS.at(-1)!;
  const end = (value: number, text: string) => (
    <ReferenceDot
      x={last.hour}
      y={value}
      r={0}
      label={{
        value: text,
        position: 'right',
        fill: INK,
        fontWeight: 600,
        fontSize: 14,
      }}
    />
  );
  return (
    <LineChart
      label="Minutes from Bell Hill to the fish market"
      description="Around by Mill Road takes more than three times as long as over the bridge at most hours."
      data={TRIPS}
      dataKey="hour"
      series={[
        { name: 'around', label: 'Around, by Mill Road', color: RED },
        { name: 'over', label: 'Over the bridge', color: BLUE },
      ]}
      unit=" min"
      hasLegend={isPhone}
      curveType="linear"
      gridProps={GRID}
      legendPosition="top"
      hasDots={false}
      strokeWidth={2.5}
      showTable={showTable}
      xAxisProps={{
        ticks: ['6 am', '9 am', 'Noon', '3 pm', '6 pm'],
        interval: 0,
      }}
      yAxisProps={{
        width: 36,
        ticks: [0, 15, 30, 45],
        tickFormatter: (value: number) => String(value),
      }}
      chartProps={{
        margin: { top: 10, right: isPhone ? 12 : 168, bottom: 0, left: 0 },
      }}
    >
      {isPhone ? null : end(last.around, 'Around, by Mill Road')}
      {isPhone ? null : end(last.over, 'Over the bridge')}
    </LineChart>
  );
}

/** How long the line for the boat was, by day and hour. */
export function QueueGrid({ showTable }: { showTable?: boolean }) {
  const isPhone = useIsPhone();
  return (
    <Heatmap
      label="Minutes waiting for the ferry"
      description="Longest at 5 pm on a Friday, and in the middle of the day on Saturdays."
      data={QUEUE}
      dataKey={{ x: 'hour', y: 'day', value: 'minutes' }}
      xCategories={QUEUE_HOURS}
      yCategories={QUEUE_DAYS}
      valueLabel="Wait"
      unit={isPhone ? '' : ' min'}
      valueFormatter={value => String(value)}
      domain={[0, 26]}
      highColor={BLUE}
      lowColor="var(--bell-blue-pale)"
      height={300}
      showTable={showTable}
      xAxisProps={{
        ticks: QUEUE_HOURS.filter((_, at) => at % (isPhone ? 6 : 3) === 0),
        interval: 0,
      }}
      yAxisProps={{ width: 36, interval: 0 }}
    >
      {isPhone
        ? null
        : QUEUE.filter(({ minutes }) => minutes > 20).map(
            ({ hour, day, minutes }) => (
              <ReferenceDot
                key={`${day}-${hour}`}
                x={hour}
                y={day}
                r={0}
                label={{
                  value: minutes,
                  position: 'center',
                  fill: 'var(--bulma-scheme-main)',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              />
            )
          )}
    </Heatmap>
  );
}

const millions = (value: number) => `$${value.toFixed(1)}M`;

/** What the repair cost, part by part. */
export function CostBars({ showTable }: { showTable?: boolean }) {
  const isPhone = useIsPhone();
  return (
    <BarChart
      label="Where the $6.4 million went"
      data={COSTS}
      dataKey="part"
      orientation="vertical"
      series={[{ name: 'cost', label: 'Cost', color: BLUE }]}
      valueFormatter={millions}
      showLabels
      grid="none"
      height={230}
      showTable={showTable}
      barProps={{ radius: [0, 4, 4, 0], barSize: 20 }}
      xAxisProps={{ hide: true }}
      yAxisProps={{
        width: isPhone ? 124 : 150,
        axisLine: false,
        // Read from the left edge, as the words over them are.
        tick: {
          dx: isPhone ? -116 : -142,
          textAnchor: 'start',
          fill: INK,
          fontSize: 15,
        },
      }}
      chartProps={{ margin: { top: 0, right: 52, bottom: 0, left: 0 } }}
    />
  );
}
