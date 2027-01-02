import { Link } from 'react-router';
import { Box, Icon, Title } from '@allxsmith/bestax-bulma';
import type { Area, Board, Goal, Thing } from '../board';
import { useBookColors } from '../composites/Book';
import { Views, Wall } from '../composites/Page';
import { useIsWide, useTitle, useWidth } from '../hooks';
import { isLate, opening, spoken } from '../reading';
import { useWork } from '../work';
import {
  capital,
  longDay,
  many,
  manyWords,
  monthDay,
  span,
  workdays,
} from '../write';

const SIDE = 150;
const ROW = 42;
const HEAD = 92;

interface Bar {
  thing: Thing;
  from: number;
  to: number;
  row: number;
  /** What's written on it. */
  name: string;
}

/** What's planned, each ending on the day it's due, packed into rows. */
function barsOf(board: Board, area: string, days: string[]): Bar[] {
  const rows: number[] = [];
  return board.things
    .filter(
      thing => thing.area === area && thing.shelf !== null && thing.due !== null
    )
    .map(thing => {
      const on = days.findLastIndex(day => day <= thing.due!);
      const to = Math.max(1, on + 1);
      return {
        thing,
        from: Math.max(0, to - thing.days),
        to,
        // Due before the chart starts, it says the day it can't stand on.
        name: on < 0 ? `${thing.title}, ${monthDay(thing.due!)}` : thing.title,
      };
    })
    .sort((a, b) => a.from - b.from || a.to - b.to)
    .map(bar => {
      // Its name can be wider than its days, so it takes that much room.
      const need = Math.max(bar.to - bar.from, bar.name.length * 0.185 + 0.35);
      let row = rows.findIndex(end => end <= bar.from);
      if (row < 0) row = rows.push(0) - 1;
      rows[row] = bar.from + need;
      return { ...bar, row };
    });
}

const GoalFlag = ({
  goal,
  isOff,
  ...at
}: {
  goal: Goal;
  /** Its day isn't one of the chart's, so the flag says which it is. */
  isOff: boolean;
  left?: number;
  right?: number;
}) => (
  <span className="goal" style={at}>
    <Icon name="flag" size="small" />
    {goal.short}
    {isOff ? `, ${monthDay(goal.date)}` : ''}
  </span>
);

/** Areas against working days, with a bar for each thing. */
function Chart() {
  const { board } = useWork();
  const colors = useBookColors();
  const [ref, width] = useWidth<HTMLDivElement>(1296);
  const days = workdays(board.shelves[0]!.starts, board.shelves.at(-1)!.ends);
  const unit = (width - SIDE - 16) / days.length;
  const xOf = (day: number) => SIDE + day * unit;
  /** Where a day ends, for what has to be ready by it. */
  const endOf = (day: string) => days.filter(each => each <= day).length;

  const places = new Map<number, { x1: number; x2: number; y: number }>();
  const sections: {
    area: Area;
    bars: ReturnType<typeof barsOf>;
    top: number;
    end: number;
  }[] = [];
  for (const area of board.areas) {
    const bars = barsOf(board, area.id, days);
    const top = sections.at(-1)?.end ?? HEAD;
    for (const { thing, from, to, row } of bars)
      places.set(thing.n, {
        x1: xOf(from),
        x2: xOf(to),
        y: top + 14 + row * ROW + 15,
      });
    const rows = Math.max(0, ...bars.map(({ row }) => row)) + 1;
    sections.push({ area, bars, top, end: top + rows * ROW + 22 });
  }
  const height = (sections.at(-1)?.end ?? HEAD) + 6;
  const now =
    days.findIndex(day => day >= board.now.date) +
    Math.min(1, Math.max(0, (board.now.time - 9 * 60) / (8 * 60)));
  const cords = board.things.flatMap(thing =>
    thing.after.flatMap(n => {
      const from = places.get(n);
      const to = places.get(thing.n);
      return from && to ? [{ id: `${n}-${thing.n}`, from, to }] : [];
    })
  );

  return (
    <div ref={ref} className="time" style={{ height }}>
      <svg width={width} height={height} aria-hidden="true">
        {board.shelves.map((shelf, index) => {
          const from = days.indexOf(shelf.starts);
          return (
            <rect
              key={shelf.id}
              x={xOf(from)}
              width={(endOf(shelf.ends) - from) * unit - 3}
              height={44}
              fill={
                index === 0 ? 'var(--tallshelf-wall)' : 'var(--tallshelf-soft)'
              }
            />
          );
        })}
        {days.map((day, index) =>
          index % 5 ? null : (
            <g key={day}>
              <path
                d={`M${xOf(index)} 44V${height}`}
                stroke="var(--bulma-border)"
              />
              {Math.floor(now / 5) * 5 === index ? null : (
                <text x={xOf(index) + 8} y={68}>
                  {monthDay(day)}
                </text>
              )}
            </g>
          )
        )}
        {sections.map(({ area, top }) => (
          <path
            key={area.id}
            d={`M0 ${top}H${width}`}
            stroke="var(--bulma-border)"
          />
        ))}
        {board.goals.map(({ name, date }) => (
          <path
            key={name}
            className="time-goal"
            d={`M${xOf(endOf(date))} 52V${height}`}
          />
        ))}
        {cords.map(({ id, from, to }) => {
          const x1 = from.x2 - 5;
          const x2 = to.x1 + 5;
          return (
            <path
              key={id}
              className="time-cord"
              d={
                Math.abs(to.y - from.y) < 4
                  ? `M${x1} ${from.y}H${x2}`
                  : `M${x1} ${from.y}C${x1 + 26} ${from.y} ${x2 - 26} ${to.y} ${x2} ${to.y}`
              }
            />
          );
        })}
        <path className="time-now" d={`M${xOf(now)} 44V${height}`} />
      </svg>
      {board.shelves.map(shelf => (
        <strong
          key={shelf.id}
          className="time-shelf"
          style={{ left: xOf(days.indexOf(shelf.starts)) + 10 }}
        >
          {shelf.name}
        </strong>
      ))}
      <span className="time-today" style={{ left: xOf(now) }}>
        Today, {monthDay(board.now.date)}
      </span>
      {board.goals.map(goal => (
        <GoalFlag
          key={goal.name}
          goal={goal}
          isOff={!days.includes(goal.date)}
          right={width - xOf(endOf(goal.date)) - 1}
        />
      ))}
      {sections.map(({ area, bars, top }) => (
        <section key={area.id}>
          <h2 className="time-area" style={{ top: top + 16 }}>
            {area.name}
          </h2>
          <ul>
            {bars.map(({ thing, from, to, row, name }) => {
              const left = xOf(from) + 2;
              const wide = (to - from) * unit - 4;
              // A name near the end is pulled back, so it stays on the chart.
              const past = Math.max(
                0,
                left + 12 + name.length * 7.1 + 14 - (width - 8)
              );
              return (
                <li key={thing.n} style={{ left, top: top + 14 + row * ROW }}>
                  <Link
                    to={`/things/${thing.n}`}
                    data-thing={thing.n}
                    aria-label={spoken(board, thing)}
                    className={`bar${isLate(board, thing) ? ' is-late' : ''}`}
                    style={{ ...colors(thing), width: wide }}
                  >
                    <span style={{ marginInlineStart: 6 - past }}>{name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The same weeks as a list, for a narrow screen. */
function Weeks() {
  const { board } = useWork();
  const colors = useBookColors();
  const rows = [
    ...board.shelves.map(shelf => ({
      key: shelf.ends,
      name: `${shelf.name}, ${span(shelf.starts, shelf.ends)}`,
      things: board.things
        .filter(thing => thing.shelf === shelf.id && thing.stage !== 'done')
        .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999')),
    })),
    ...board.goals.map(goal => ({
      // A goal comes after the shelf that ends on its day.
      key: `${goal.date}+`,
      name: `${goal.short}, ${monthDay(goal.date)}`,
      things: null,
    })),
  ].sort((a, b) => a.key.localeCompare(b.key));
  return (
    <ol className="weeks">
      {rows.map(({ key, name, things }) => (
        <li key={key} className={things ? undefined : 'is-goal'}>
          {things ? null : (
            <span className="weeks-flag">
              <Icon name="flag" size="small" />
            </span>
          )}
          <Title as="h2" className="head-4">
            {name}
          </Title>
          {things?.length ? (
            <Box className="slab is-flush">
              <ul className="lines is-tight">
                {things.map(thing => (
                  <li key={thing.n} data-thing={thing.n}>
                    <span
                      className="size-bar is-tall"
                      style={{ ...colors(thing), width: thing.days * 7 }}
                      aria-hidden="true"
                    />
                    <Link to={`/things/${thing.n}`} className="line-words">
                      {thing.title}
                    </Link>
                    <span
                      className={`figure is-small ${isLate(board, thing) ? 'is-late' : 'is-quiet'}`}
                    >
                      {thing.due
                        ? monthDay(thing.due)
                        : many(thing.days, 'day')}
                      {isLate(board, thing) ? ', late' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </Box>
          ) : things ? (
            <p className="is-quiet">Everything on it is done.</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export function TimelinePage() {
  const { board } = useWork();
  const isWide = useIsWide();
  useTitle('Timeline');
  const left = workdays(board.now.date, board.shelves.at(-1)!.ends).length;
  return (
    <>
      <Wall
        title={`${capital(manyWords(left, 'working day'))} to go`}
        lead={`${board.project} opens on ${longDay(opening(board).date)}.${isWide ? ' Today is the line.' : ''}`}
        actions={<Views at="/timeline" />}
      />
      <div className="page">{isWide ? <Chart /> : <Weeks />}</div>
    </>
  );
}
