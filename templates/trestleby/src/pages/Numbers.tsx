import type { LabelProps } from 'recharts';
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import {
  averageDays,
  cameAndWent,
  daysFrom,
  fillsOf,
  headsOf,
  heardOf,
  openJobs,
  PROMISE,
  useOffice,
  waitsOf,
  Word,
  word,
} from '../bakehouse';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useWide } from '../composites/useWide';

/** A figure written on a chart, and the words along its axes. */
const FIGURE = {
  fill: 'var(--bulma-text-strong)',
  fontSize: 15,
  fontWeight: 700,
};
const TICK = { fill: 'var(--bulma-text-weak)', fontSize: 14 };
const NAME = { fill: 'var(--bulma-text-strong)', fontSize: 15 };

export function Numbers() {
  const office = useOffice();
  const isWide = useWide(576);
  const fills = fillsOf(office);
  const average = averageDays(office);
  const heads = headsOf(office);
  const { joined, left, leftLately } = cameAndWent(office);
  const heard = heardOf(office);
  const waits = waitsOf(office);
  const applied = office.applicants.length;
  const [longest] = [...openJobs(office)].sort((one, other) =>
    one.emptySince.localeCompare(other.emptySince)
  );
  const most = Math.max(...heads.map(({ people }) => people));
  /** The start, the first month at the top, and now. */
  const marked = new Set([
    0,
    heads.findIndex(({ people }) => people === most),
    heads.length - 1,
  ]);
  const top = Math.ceil(Math.max(30, most) / 10) * 10;
  const tallest = Math.max(1, ...waits.map(({ days }) => days));
  const comings = `${joined} joined and ${left} left since March. ${Word(leftLately)} of the ${word(left)} left in the last three months.`;
  return (
    <>
      <PageHead
        title={`A chair stays empty for about ${average} days`}
        text={`That’s the last ${word(fills.length)} you filled.${longest ? ` The ${longest.title.toLowerCase()}’s is at ${daysFrom(longest.emptySince)}.` : ''}`}
      />
      <div className="site-row page is-numbers">
        <Sheet title="Days each chair was empty">
          <p className="is-quiet">
            From the day it was free to someone starting
          </p>
          <BarChart
            label="Days each chair was empty"
            description={`About ${average} days each.`}
            orientation="vertical"
            data={fills}
            dataKey="name"
            series={[{ name: 'days', label: 'Days', color: 'var(--bar)' }]}
            height={320}
            hasLegend={false}
            hasXAxis={false}
            referenceLines={[{ y: average, label: `About ${average}` }]}
            grid="none"
            barProps={{
              barSize: 18,
              radius: [0, 4, 4, 0],
              isAnimationActive: false,
              label: {
                // At the start of the bar, clear of the line wherever it falls.
                position: 'insideLeft',
                offset: 8,
                ...FIGURE,
                fontSize: 14,
                fill: 'var(--bulma-scheme-main)',
              },
            }}
            yAxisProps={{
              width: isWide ? 124 : 108,
              tick: NAME,
              interval: 0,
              axisLine: false,
            }}
            chartProps={{ margin: { top: 8, right: 16, bottom: 0, left: 0 } }}
          />
        </Sheet>
        <Sheet title="How many of you there are">
          <p className="is-quiet">{comings}</p>
          <LineChart
            label="How many of you there are"
            description={comings}
            data={heads}
            dataKey="month"
            series={[{ name: 'people', label: 'People', color: 'var(--bar)' }]}
            height={300}
            hasLegend={false}
            curveType="stepAfter"
            strokeWidth={2.5}
            lineProps={{
              isAnimationActive: false,
              dot: false,
              label: ({
                x,
                y,
                value,
                index = 0,
              }: LabelProps & { index?: number }) =>
                marked.has(index) ? (
                  <text
                    x={Number(x) + (index === heads.length - 1 ? 8 : 0)}
                    y={Number(y) + (index === heads.length - 1 ? 5 : -11)}
                    {...FIGURE}
                  >
                    {value}
                  </text>
                ) : (
                  <></>
                ),
            }}
            gridProps={{ strokeDasharray: undefined }}
            xAxisProps={{
              interval: 'preserveStartEnd',
              minTickGap: 14,
              tickMargin: 8,
              tick: TICK,
            }}
            yAxisProps={{
              width: 32,
              domain: [0, top],
              ticks: Array.from({ length: top / 10 + 1 }, (_, at) => at * 10),
              tick: TICK,
            }}
            chartProps={{ margin: { top: 24, right: 36, bottom: 0, left: 0 } }}
          />
        </Sheet>
        <Sheet title={`Where the last ${applied} heard of you`}>
          <ul className="heard">
            {heard.map(({ name, many }) => (
              <li key={name}>
                <span>{name}</span>
                <span className="heard-bar" aria-hidden="true">
                  <span
                    style={{ width: `${(many / heard[0]!.many) * 100}%` }}
                  />
                </span>
                <strong>{many}</strong>
              </li>
            ))}
          </ul>
        </Sheet>
        <Sheet title="How long people wait for you">
          <p className="is-quiet">
            {waits.length
              ? `The ${waits.length} waiting today, against your promise of ${PROMISE} days.`
              : 'Nobody is waiting today.'}
          </p>
          {waits.length > 0 && (
            <>
              <ul className="waits">
                {waits.map(({ id, days }) => (
                  <li key={id}>
                    <strong>
                      {days}
                      <span className="is-sr-only">
                        {` ${days === 1 ? 'day' : 'days'}${days > PROMISE ? ', past the promise' : ''}`}
                      </span>
                    </strong>
                    <span
                      className={`wait-bar ${days > PROMISE ? 'is-late' : ''}`}
                      style={{
                        height: `${Math.max(3, (days / tallest) * 104)}px`,
                      }}
                    />
                  </li>
                ))}
              </ul>
              <ul className="waits-key">
                <li className="is-late">Past the promise</li>
                <li>Still in time</li>
              </ul>
            </>
          )}
        </Sheet>
      </div>
    </>
  );
}
