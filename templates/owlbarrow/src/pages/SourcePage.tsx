import { Link, useParams } from 'react-router';
import type { DotItemDotProps } from 'recharts';
import {
  Container,
  DescriptionList,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ComposedChart } from '@allxsmith/bestax-charts';
import { md, service, sum, team, wd } from '../blocks/skelderby-world';
import { Key, Keys } from '../composites/Keys';
import { Panel } from '../composites/Panel';
import {
  useIsDesktop,
  useIsPhone,
  useIsSmall,
  useTitle,
} from '../composites/hooks';
import { useWatching } from '../composites/watching';
import {
  clock,
  figure,
  forHowLong,
  since,
  span,
  type SourceDay,
} from '../data/day';
import type { Count } from '../data/store';
import { NotFound } from './NotFound';

export function SourcePage() {
  const { id } = useParams();
  const { days } = useWatching();
  const day = days.find(one => one.id === id);
  return day ? <One key={day.id} day={day} /> : <NotFound />;
}

function One({ day }: { day: SourceDay }) {
  useTitle(day.name);
  const { past } = useWatching();
  const { silence } = day;
  const before = past.filter(one => one.source === day.id);
  const why = day.isSteady
    ? `It says hello every minute, even with nobody there, so ${silence ? 'this isn’t an empty office' : 'a silence always means something'}.`
    : `It can be quiet for a while, so it counts as silent after ${span(day.quiet)}.`;
  return (
    <Container className="page-width">
      <Link to="/sources" className="back">
        <Icon name="arrow-left" size="small" />
        Sources
      </Link>
      <Title as="h1" mb="4">
        {silence
          ? `${day.name}: nothing for ${forHowLong(silence)}`
          : `${day.name} is talking`}
      </Title>
      <Paragraph className="is-quiet page-lead" mb="5">
        {day.about.replace(/\.?$/, '.')} {why}
      </Paragraph>
      <Panel title="Came, against usual" lead="Lines every ten minutes">
        <CameAndUsual day={day} />
      </Panel>
      <div className={silence && day.tries ? 'trio' : 'pair'}>
        <Panel title="What’s known">
          <DescriptionList
            hasDividers
            orientation="horizontal"
            className="facts"
          >
            {silence && (
              <DescriptionList.Item
                label="Silent from"
                value={since(silence).replace(/^b/, 'B')}
              />
            )}
            <DescriptionList.Item
              label={silence ? 'Lines before that' : 'Lines in the last day'}
              value={figure(day.total)}
            />
            {silence ? (
              <DescriptionList.Item
                label="Told"
                value={`${team(service(day.service).team).name}${silence.isOlder ? '' : `, ${clock(silence.told)}`}`}
              />
            ) : (
              <DescriptionList.Item
                label="In the last hour"
                value={figure(day.lastHour)}
              />
            )}
            <DescriptionList.Item
              label="Silent after"
              value={span(day.quiet)}
            />
          </DescriptionList>
        </Panel>
        {silence && day.tries && (
          <Panel title="What to try">
            <ol className="lines is-numbered">
              {day.tries.map(text => (
                <li key={text}>{text}</li>
              ))}
            </ol>
          </Panel>
        )}
        <Panel
          title={before.length ? 'It’s done this before' : 'Silent before'}
        >
          <ul className="lines">
            {before.map(one => (
              <li key={md(one.day)}>
                On {md(one.day)} it stopped for {span(one.minutes)}.
                <span className="is-quiet is-under">
                  Told:{' '}
                  {one.due
                    ? one.told.replace(/\.$/, `, due ${md(one.due)}.`)
                    : one.told}
                </span>
              </li>
            ))}
          </ul>
          <Paragraph className="is-quiet sheet-note">
            {before.length === 0 && 'Not that anyone has written down. '}
            {silence
              ? 'If its lines never come, this hole stays drawn. A day with a hole in it is never shown as calm.'
              : 'If it stops, the hole stays drawn until its lines come.'}
          </Paragraph>
        </Panel>
      </div>
    </Container>
  );
}

/** An hour under the chart. The two at the ends stay inside it. */
function HourTick({
  x,
  y,
  payload,
  index,
  last,
  first,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value: string };
  index?: number;
  first: string;
  last: number;
}) {
  const isFirst = index === 0;
  const isLast = index === last;
  return (
    <text
      x={x}
      y={y}
      dy="0.71em"
      textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
      className="chart-hour"
    >
      {isFirst && first && `${first} `}
      {isLast ? 'Now' : payload?.value.replace(/^\S+ |:00/g, '')}
    </text>
  );
}

/** `Sunday 9:00 AM`, as a day ends at the hour it began. */
const moment = ({ time }: Count) => `${wd(time)} ${clock(time)}`;

/** A dot for a count by itself, which has no neighbor to draw a line to. */
function LoneDot({ cx, cy, index, points, stroke }: DotItemDotProps) {
  const isDrawn = (at: number) => typeof points[at]?.y === 'number';
  if (!isDrawn(index) || isDrawn(index - 1) || isDrawn(index + 1)) return null;
  return <circle cx={cx} cy={cy} r="3" fill={stroke} className="lone-dot" />;
}

/** The lines that came over the day, the usual ones, and what's missing. */
function CameAndUsual({ day }: { day: SourceDay }) {
  const isPhone = useIsPhone();
  const isSmall = useIsSmall();
  const isDesktop = useIsDesktop();
  // Every 3, 6 or 8 hours, and now.
  const every = isPhone ? 48 : isDesktop ? 18 : 36;
  const hours = day.counts
    .filter((_, at, { length }) => at % every === 0 && at < length - every / 2)
    .concat(day.counts.slice(-1))
    .map(moment);
  const weekday = day.counts[0] ? wd(day.counts[0].time) : '';
  const gone = day.silences.filter(one => !one.isLate);
  const late = day.counts.some(count => count.late > 0);
  const missing = sum(gone.map(one => one.missing));
  const isGone = (at: number) =>
    gone.some(one => at >= one.from && at < one.to);
  const rows = day.counts.map((count, at) => ({
    time: moment(count),
    came: count.came || (isGone(at) || count.late ? null : 0),
    late: count.late || null,
    usual: count.usual,
    missing: isGone(at) && !count.late ? count.usual : null,
  }));
  return (
    <>
      <ComposedChart
        label={`${day.name}: lines every ten minutes, against the usual`}
        description={
          missing
            ? `About ${figure(missing)} lines are missing.`
            : 'Nothing is missing.'
        }
        data={rows}
        dataKey="time"
        series={[
          ...(missing
            ? [
                {
                  name: 'missing',
                  label: 'Missing, about',
                  type: 'area' as const,
                  color: 'var(--owl-night)',
                },
              ]
            : []),
          {
            name: 'usual',
            label: 'Usual',
            color: 'var(--owl-night-line)',
            strokeDasharray: '6 4',
          },
          { name: 'came', label: 'Came', color: 'var(--owl-bar)' },
          ...(late
            ? [
                {
                  name: 'late',
                  label: 'Came late',
                  color: 'var(--owl-bar)',
                  strokeDasharray: '2 4',
                },
              ]
            : []),
        ]}
        lineProps={{ dot: LoneDot }}
        connectNulls={false}
        fillOpacity={1}
        curveType="linear"
        grid="horizontal"
        height={isPhone ? 240 : 300}
        xAxisProps={{
          ticks: hours,
          interval: 0,
          tick: (
            <HourTick
              first={isSmall ? '' : isPhone ? weekday.slice(0, 3) : weekday}
              last={hours.length - 1}
            />
          ),
        }}
        yAxisProps={{ width: isPhone ? 36 : 40, allowDecimals: false }}
      />
      <Keys>
        <Key mark="line">Came</Key>
        <Key mark="usual">Usual</Key>
        {late && <Key mark="dotted">Came late</Key>}
        {missing > 0 && (
          <Key mark="night">Missing, about {figure(missing)}</Key>
        )}
      </Keys>
    </>
  );
}
