import { useRef } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Icon,
  IconButton,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import type { Goal, Thing } from '../board';
import { useBookColors } from '../composites/Book';
import { Views, Wall } from '../composites/Page';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import { busiestDay, goalOn, isLate, opening, spoken } from '../reading';
import { useWork } from '../work';
import {
  capital,
  count,
  dateNumber,
  daysOn,
  isWorkday,
  longDay,
  many,
  mondayOf,
  ordinal,
  span,
  weekday,
} from '../write';

const GoalPill = ({ goal }: { goal: Goal }) => (
  <span className="goal">
    <Icon name="flag" size="small" />
    {goal.short}
  </span>
);

const Chip = ({ thing }: { thing: Thing }) => {
  const { board } = useWork();
  const colors = useBookColors();
  return (
    <Link
      to={`/things/${thing.n}`}
      data-thing={thing.n}
      aria-label={spoken(board, thing)}
      className={`chip${thing.stage === 'done' ? ' is-done' : ''}${isLate(board, thing) ? ' is-late' : ''}`}
      style={colors(thing)}
    >
      {thing.stage === 'done' ? <Icon name="check" size="small" /> : null}
      <span>{thing.title}</span>
    </Link>
  );
};

/** One day of the phone's list. */
const DayCard = ({
  day,
  things,
  as,
}: {
  day: string;
  things: Thing[];
  as: 'h2' | 'h3';
}) => {
  const { board } = useWork();
  const goal = goalOn(board, day);
  return (
    <section data-day={day} tabIndex={-1} aria-label={longDay(day)}>
      <Box className="slab">
        <div className="day-head">
          <Title as={as} className="head-4">
            {longDay(day)}
          </Title>
          {goal ? <GoalPill goal={goal} /> : null}
        </div>
        <ul>
          {things.map(thing => (
            <li key={thing.n}>
              <Chip thing={thing} />
            </li>
          ))}
        </ul>
      </Box>
    </section>
  );
};

/** Four weeks, with each thing on the day it's due. */
export function CalendarPage() {
  const { board } = useWork();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  const daysRef = useRef<HTMLDivElement>(null);
  useTitle('Calendar');

  const today = board.now.date;
  // A thing can be due before the first shelf starts.
  const earliest = mondayOf(
    board.things.reduce(
      (first, { due, shelf }) =>
        shelf !== null && due !== null && due < first ? due : first,
      board.shelves[0]!.starts
    )
  );
  const latest = daysOn(mondayOf(opening(board).date), -21);
  const last = latest > earliest ? latest : earliest;
  const usual = daysOn(mondayOf(today), -7);
  const asked = params.get('from') ?? '';
  const wanted = /^\d{4}-\d\d-\d\d$/.test(asked) ? mondayOf(asked) : usual;
  const from = wanted < earliest ? earliest : wanted > last ? last : wanted;
  const weeks = [0, 1, 2, 3].map(week =>
    Array.from({ length: 7 }, (_, day) => daysOn(from, week * 7 + day))
  );
  const all = weeks.flat();
  const on = (day: string) =>
    board.things.filter(({ due, shelf }) => due === day && shelf !== null);
  const isOver = (day: string) =>
    day < today && on(day).every(({ stage }) => stage === 'done');
  // On a phone, what's over and done goes under what's still to do.
  const filled = all.filter(day => on(day).length || goalOn(board, day));
  const ahead = filled.filter(day => !isOver(day));
  const over = filled.filter(isOver);
  const busy = busiestDay(board);
  const go = (weeksOn: number) => {
    const next = daysOn(from, weeksOn * 7);
    pick({ from: next === usual ? null : next });
  };

  return (
    <>
      <Wall
        title={span(all[0]!, all.at(-1)!)}
        lead={`Each thing sits on the day it’s due.${
          busy && busy[1] > 1 && all.includes(busy[0])
            ? ` ${weekday(busy[0])} the ${ordinal(dateNumber(busy[0]))} has ${count(busy[1])}.`
            : ''
        }`}
        actions={
          <>
            <span className="steps-by">
              <IconButton
                isRounded
                icon={<Icon name="arrow-left" />}
                aria-label="A week earlier"
                title="A week earlier"
                // Still there to press at the end, so the focus stays.
                aria-disabled={from <= earliest}
                onClick={() => {
                  if (from > earliest) go(-1);
                }}
              />
              <IconButton
                isRounded
                icon={<Icon name="arrow-right" />}
                aria-label="A week later"
                title="A week later"
                aria-disabled={from >= last}
                onClick={() => {
                  if (from < last) go(1);
                }}
              />
            </span>
            <Views at="/calendar" />
          </>
        }
      />
      <div className="page">
        {isDesktop ? (
          <Table className="month" isFullwidth>
            <caption className="is-sr-only">
              What’s due, {span(all[0]!, all.at(-1)!)}
            </caption>
            <Thead>
              <Tr>
                {weeks[0]!.map(day => (
                  <Th
                    key={day}
                    scope="col"
                    className={isWorkday(day) ? undefined : 'is-weekend'}
                  >
                    {isWorkday(day) ? (
                      weekday(day)
                    ) : (
                      <abbr title={weekday(day)}>
                        {weekday(day).slice(0, 3)}
                      </abbr>
                    )}
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody>
              {weeks.map(week => (
                <Tr key={week[0]}>
                  {week.map(day => {
                    const goal = goalOn(board, day);
                    const things = on(day);
                    return (
                      <Td
                        key={day}
                        className={isWorkday(day) ? undefined : 'is-weekend'}
                      >
                        <div className="month-day">
                          <time
                            dateTime={day}
                            className={day === today ? 'is-today' : undefined}
                            aria-current={day === today ? 'date' : undefined}
                          >
                            {dateNumber(day)}
                          </time>
                          {goal ? <GoalPill goal={goal} /> : null}
                        </div>
                        {things.length ? (
                          <ul>
                            {things.map(thing => (
                              <li key={thing.n}>
                                <Chip thing={thing} />
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </Td>
                    );
                  })}
                </Tr>
              ))}
            </Tbody>
          </Table>
        ) : (
          <>
            <div className="small-month">
              {weeks[0]!.map(day => (
                <abbr key={day} title={weekday(day)}>
                  {weekday(day).charAt(0)}
                </abbr>
              ))}
              {all.map(day => {
                const things = on(day);
                const inside = (
                  <>
                    <span>{dateNumber(day)}</span>
                    <span className="small-books" aria-hidden="true">
                      {things.map(({ n, area }) => (
                        <i
                          key={n}
                          style={{
                            background: board.areas.find(
                              ({ id }) => id === area
                            )!.color,
                          }}
                        />
                      ))}
                    </span>
                  </>
                );
                return things.length ? (
                  <button
                    key={day}
                    type="button"
                    className={day === today ? 'is-today' : undefined}
                    aria-label={`${longDay(day)}, ${many(things.length, 'thing')}`}
                    onClick={() => {
                      const section =
                        daysRef.current?.querySelector<HTMLElement>(
                          `[data-day="${day}"]`
                        );
                      section?.focus({ preventScroll: true });
                      section?.scrollIntoView({ block: 'start' });
                    }}
                  >
                    {inside}
                  </button>
                ) : (
                  <span
                    key={day}
                    className={day === today ? 'is-today' : undefined}
                  >
                    {inside}
                  </span>
                );
              })}
            </div>
            <div ref={daysRef}>
              <div className="day-list">
                {ahead.map(day => (
                  <DayCard key={day} day={day} things={on(day)} as="h2" />
                ))}
              </div>
              {over.length ? (
                <>
                  <Title as="h2" className="head-4">
                    Already done
                  </Title>
                  <div className="day-list">
                    {over.map(day => (
                      <DayCard key={day} day={day} things={on(day)} as="h3" />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </>
        )}
        {all.includes(today) ? null : (
          <p className="month-note is-quiet">
            Today, {capital(longDay(today))}, isn’t in these weeks.
          </p>
        )}
      </div>
    </>
  );
}
