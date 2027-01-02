import { Link } from 'react-router';
import { ReferenceDot } from 'recharts';
import { LineChart } from '@allxsmith/bestax-charts';
import { Select, Title } from '@allxsmith/bestax-bulma';
import type { Finished } from '../board';
import { Card, Needs, Strip, Wall } from '../composites/Page';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import {
  currentShelf,
  dueSentence,
  inTheWay,
  needsFirst,
  progress,
} from '../reading';
import { useWork } from '../work';
import {
  axisDay,
  capital,
  count,
  many,
  manyWords,
  monthDay,
  weekday,
} from '../write';

/** How a line's name is written beside its end. */
const WORDS = {
  position: 'center',
  fill: 'var(--bulma-text)',
  fontSize: 14,
  fontWeight: 700,
} as const;

/** Evenly spaced days from the first one, no more than fit under the chart. */
function spaced(days: string[], most: number) {
  let step = 1;
  while (Math.ceil(days.length / step) > most) step += 1;
  return days.filter((_, at) => at % step === 0);
}

/** A guess against what it took, as a bar with a mark across it. */
function Guesses({ finished }: { finished: Finished[] }) {
  const guess = finished.reduce((total, each) => total + each.guess, 0);
  const took = finished.reduce((total, each) => total + each.took, 0);
  const most = Math.max(...finished.flatMap(each => [each.guess, each.took]));
  const at = (days: number) => `${(days / most) * 88}%`;
  return (
    <Card className="guesses">
      <div className="guesses-words">
        <Title as="h2" className="head-3">
          {took > guess
            ? 'You guess low'
            : took < guess
              ? 'You guess high'
              : 'You guess well'}
        </Title>
        <p className="is-quiet">
          The last {count(finished.length)} finished things were down as{' '}
          {many(guess, 'day')}. They took {took}.
        </p>
        <p className="guesses-key is-quiet is-small" aria-hidden="true">
          <span>
            <i className="is-mark" />
            Guess
          </span>
          <span>
            <i />
            Took
          </span>
        </p>
      </div>
      <ul>
        {finished.map(each => (
          <li key={each.n}>
            <span>{each.title}</span>
            <span className="guess" aria-hidden="true">
              <i style={{ width: at(each.took) }} />
              <i className="is-mark" style={{ left: at(each.guess) }} />
              <strong className="figure">{each.took}</strong>
            </span>
            <span className="is-sr-only">
              , down as {many(each.guess, 'day')}, took {each.took}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Going() {
  const { board } = useWork();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  useTitle('How it’s going');
  const shelf = currentShelf(board);
  const isAll = params.get('shelf') === 'all';
  const now = progress(board, isAll ? undefined : shelf);
  const { last } = now;
  const title = !now.gap
    ? 'Right on an even pace'
    : now.isBehind
      ? `${capital(manyWords(now.gap, 'day'))} behind, ${now.isCatchingUp ? 'and catching up' : 'and not catching up yet'}`
      : `${capital(manyWords(now.gap, 'day'))} ahead`;
  const until = !last
    ? ''
    : last.date === board.now.date
      ? ' so far today'
      : ` by ${weekday(last.date)} night`;
  const aDay = Math.ceil(now.left / Math.max(1, now.daysLeft));

  const scope = board.things.filter(thing =>
    isAll ? thing.shelf !== null : thing.shelf === shelf.id
  );
  const step = now.all > 60 ? 20 : 10;
  const top = Math.ceil((now.all + 1) / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, at) => at * step);
  const tied = scope.filter(thing => needsFirst(board, thing).length > 0);
  const worst = inTheWay(board).find(({ thing }) =>
    tied.some(({ after }) => after.includes(thing.n))
  );
  const rest = tied
    .filter(({ after }) => !worst || !after.includes(worst.thing.n))
    .slice(0, 6);

  return (
    <>
      <Wall
        title={title}
        lead={`${many(now.done, 'day')} of work done${until}. An even pace would be ${Math.round(now.pace)}.`}
        actions={
          <Select
            aria-label="Which shelf"
            isRounded
            value={isAll ? 'all' : 'one'}
            onChange={event =>
              pick({ shelf: event.target.value === 'all' ? 'all' : null })
            }
          >
            <option value="one">{shelf.name}</option>
            <option value="all">All of {board.project}</option>
          </Select>
        }
      />
      <div className="page">
        <div className="split is-wide-first is-level">
          <Card
            title="Work done, day by day"
            note={
              now.left
                ? `${many(now.left, 'day')} of work would fill the ${now.goal} by ${isAll ? monthDay(now.ends) : weekday(now.ends)}. That’s about ${count(aDay)} a day${last ? `, and you did ${count(last.days)} ${last.date === board.now.date ? 'today' : `last ${weekday(last.date)}`}` : ''}.`
                : 'That’s every day there is room for.'
            }
          >
            <LineChart
              label={`Days of work done, ${isAll ? board.project : shelf.name.toLowerCase()}`}
              description={`${now.done} done against ${Math.round(now.pace)} at an even pace.`}
              data={now.points.map(({ day, done, pace }) => ({
                day: axisDay(day),
                done,
                pace: Math.round(pace * 10) / 10,
              }))}
              dataKey="day"
              series={[
                {
                  name: 'done',
                  label: 'Done',
                  color: 'var(--tallshelf-burn)',
                },
                {
                  name: 'pace',
                  label: 'Even pace',
                  color: 'var(--bulma-text-weak)',
                },
              ]}
              curveType="linear"
              connectNulls={false}
              hasDots={false}
              strokeWidth={3}
              height={360}
              referenceLines={
                now.all > now.goal
                  ? [
                      {
                        y: now.all,
                        color: 'var(--bulma-text-weak)',
                      },
                    ]
                  : []
              }
              xAxisProps={{
                interval: 0,
                ticks: spaced(
                  now.points.map(({ day }) => day),
                  isDesktop ? 10 : 4
                ).map(axisDay),
              }}
              yAxisProps={{ domain: [0, top], ticks }}
              chartProps={{ margin: { top: 20, right: 72 } }}
            >
              {now.points.map(({ day, done }) =>
                done === null ? null : (
                  <ReferenceDot
                    key={day}
                    x={axisDay(day)}
                    y={done}
                    r={4.5}
                    fill="var(--tallshelf-burn)"
                    stroke="var(--bulma-scheme-main)"
                    strokeWidth={2}
                    label={
                      day === last?.date
                        ? { ...WORDS, value: `Done, ${done}`, dx: 32, dy: 18 }
                        : undefined
                    }
                  />
                )
              )}
              {now.all > now.goal && now.points[0] ? (
                <ReferenceDot
                  x={axisDay(now.points[0].day)}
                  y={now.all}
                  r={0}
                  label={{
                    ...WORDS,
                    value: `${now.all} on the shelf`,
                    position: 'right',
                    dy: -9,
                    fontSize: 13,
                    // Its own ground, where a line of the grid runs behind it.
                    stroke: 'var(--bulma-scheme-main)',
                    strokeWidth: 5,
                    paintOrder: 'stroke',
                  }}
                />
              ) : null}
              <ReferenceDot
                x={axisDay(now.ends)}
                y={now.goal}
                r={0}
                label={{ ...WORDS, value: `Pace, ${now.goal}`, dx: 38 }}
              />
            </LineChart>
          </Card>
          <Card
            title="What’s in the way"
            note={
              tied.length
                ? `${capital(manyWords(tied.length, 'thing'))} ${tied.length === 1 ? 'needs' : 'need'} something else first.${worst ? ' This holds up the most.' : ''}`
                : 'Nothing waits for anything else.'
            }
          >
            {worst ? (
              <div className="worst">
                <Link to={`/things/${worst.thing.n}`}>{worst.thing.title}</Link>
                <p>
                  {capital(manyWords(worst.thing.days, 'day'))} of work.{' '}
                  {capital(dueSentence(board, worst.thing))}, and{' '}
                  {manyWords(worst.days, 'day')}{' '}
                  {worst.days === 1 ? 'waits' : 'wait'} for it.
                </p>
              </div>
            ) : null}
            <ul className="lines is-tight">
              {rest.map(thing => (
                <li key={thing.n} data-thing={thing.n}>
                  <Strip thing={thing} />
                  <div className="line-words">
                    <Link to={`/things/${thing.n}`}>{thing.title}</Link>
                    <Needs thing={thing} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        {board.finished.length ? (
          <Guesses finished={board.finished.slice(-8).reverse()} />
        ) : null}
      </div>
    </>
  );
}
