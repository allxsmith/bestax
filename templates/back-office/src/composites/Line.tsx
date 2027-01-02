import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import type { Bill, Day } from '../office';
import { useIsWide, useWidth } from '../hooks';
import {
  customerOf,
  daysLate,
  lateOnes,
  leftWords,
  lineOf,
  lowestOf,
  spell,
  sum,
  totalOf,
  type Coming,
  type LineDay,
  type What,
} from '../reading';
import { useWork } from '../work';
import { axisDay, capital, count, longDay, money, mondayOf } from '../write';
import { BillPopover } from './Bills';

/** The picture's own measures, from its top. */
const GROUND = 432;
const PAPER = 84;
const HEIGHT = 556;
/** Where the first day starts, with the post and the balance before it. */
const START = 90;
const END = 34;
const WEEK = 9;
/** A pole takes this much of its day, and the paper has the rest. */
const POLE = 12;

/** The papers of one day: one on its own, or how many. */
const paperOf = (bills: Bill[]) =>
  bills.length === 1
    ? { short: bills[0]!.short, full: bills[0]!.full }
    : {
        short: `${bills.length} bills`,
        full: `${capital(count(bills.length))} bills: ${bills.map(({ full }) => full).join(', ')}`,
      };
const paying = (bills: Bill[]) => sum(bills.map(({ amount }) => amount));
const wasMoved = (bills: Bill[]) => bills.some(({ movedFrom }) => movedFrom);

/** A rope through the points, with a little slack between them. */
const rope = (points: [x: number, y: number][]) =>
  points
    .map(([x, y], at) => {
      const from = points[at - 1];
      if (!from) return `M${x} ${y}`;
      const sag = Math.abs(from[1] - y) < 30 ? 5 : 2;
      return `Q${(from[0] + x) / 2} ${(from[1] + y) / 2 + sag} ${x} ${y}`;
    })
    .join('');

/** Two pegs at the top of a paper. */
const Pegs = () => (
  <>
    <i className="peg" />
    <i className="peg" />
  </>
);

/** A pole of wood, lying or standing. */
const Pole = ({ d }: { d: string }) => (
  <>
    <path className="pole-edge" d={d} />
    <path className="pole" d={d} />
  </>
);

/**
 * Four weeks of the bank as a washing line. Its height is what's left that
 * day, papers pull it down and poles hold it up.
 */
function WideLine({ line, ghost }: { line: LineDay[]; ghost?: LineDay[] }) {
  const { office } = useWork();
  const [ref, width] = useWidth<HTMLDivElement>(1296);
  const today = office.now.date;
  const weekOf = (day: Day) =>
    line.filter(
      (each, at) =>
        at > 0 &&
        each.day <= day &&
        mondayOf(each.day) !== mondayOf(line[at - 1]!.day)
    ).length;
  const weeks = weekOf(line.at(-1)!.day);
  const pitch = (width - START - END - weeks * WEEK) / line.length;
  const sheet = pitch - POLE - 2;
  const most = Math.max(
    1,
    office.bank,
    ...[...line, ...(ghost ?? [])].map(({ left }) => left)
  );
  const per = Math.min(0.0228, (GROUND - PAPER - 62) / most);
  // It lies on the ground however short the bank is. The words say by how much.
  const y = (left: number) => GROUND - PAPER - Math.max(left * per, -20);
  /** Where a day's own room starts. */
  const startOf = (at: number) =>
    START + at * pitch + weekOf(line[at]!.day) * WEEK;
  const middle = (at: number) => startOf(at) + pitch / 2;
  const end = width - 12;
  const path = (days: LineDay[]) =>
    rope([
      [30, y(office.bank)],
      ...days.map(({ left }, at) => [middle(at), y(left)] as [number, number]),
      [end, y(days.at(-1)!.left)],
    ]);
  const lowAt = line.indexOf(lowestOf(line));
  const firstAt = line.findIndex(({ left }) => left < 0);
  // The first short day has the flag, and the lowest has one too where both fit.
  const flagsAt = [firstAt, lowAt].filter(
    (at, index) => firstAt >= 0 && (index === 0 || at - firstAt > 2)
  );

  // Papers keep to the right of their day when a pole stands in it, and a
  // pole's words move up until nothing is under them.
  const papers = line.flatMap(({ day, ins, outs, left }, at) =>
    outs.length
      ? [
          {
            day,
            outs,
            left,
            x: ins.length ? startOf(at) + POLE + 1 : middle(at) - sheet / 2,
            top: y(left),
          },
        ]
      : []
  );
  const taken = papers.map(({ x, top }) => ({
    from: x,
    to: x + sheet,
    top: top - 8,
    bottom: top + PAPER,
  }));
  const WORDS = 84;
  const poles = line.flatMap(({ day, ins, outs, left }, at) => {
    if (!ins.length) return [];
    const x = outs.length ? startOf(at) + POLE / 2 : middle(at);
    return ins.map(coming => {
      const box = (top: number) => ({
        from: x - WORDS / 2,
        to: x + WORDS / 2,
        top,
        bottom: top + 40,
      });
      let top = y(left) - 52;
      const isHit = (at: number) =>
        taken.some(
          each =>
            each.from < x + WORDS / 2 &&
            each.to > x - WORDS / 2 &&
            each.top < at + 40 &&
            each.bottom > at
        );
      while (top > 6 && isHit(top)) top -= 6;
      taken.push(box(top));
      return { day, coming, x, top, from: y(left), left };
    });
  });
  const late = lateOnes(office);

  return (
    <div className="line" ref={ref} style={{ height: HEIGHT }}>
      <svg
        className="line-art"
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        aria-hidden="true"
      >
        <path
          className="line-grass"
          d={`M-2000 ${GROUND}H${width + 2000}`}
          strokeWidth={10}
        />
        {line.map(({ day }, at) => (
          <path
            key={day}
            className="line-tuft"
            d={`M${middle(at) - 20} ${GROUND - 3}l-3-9 5 8 2-12 2 12 6-7-4 8`}
          />
        ))}
        {ghost ? <path className="line-ghost" d={path(ghost)} /> : null}
        {[30, end].map(x => (
          <g key={x} className="line-post">
            <rect x={x - 6} y={46} width={12} height={GROUND - 40} rx={3} />
            <rect x={x - 24} y={58} width={48} height={9} rx={3} />
          </g>
        ))}
        {poles.map(({ coming, x, from }) => (
          <g key={coming.id}>
            <Pole d={`M${x} ${from + 8}L${x + 5} ${GROUND + 10}`} />
            <path
              className="pole-fork"
              d={`M${x - 7} ${from - 5}L${x} ${from + 8}l7-13`}
            />
          </g>
        ))}
        <path className="line-rope" d={path(line)} />
        <rect
          className="line-earth"
          x={-2000}
          y={GROUND}
          width={width + 4000}
          height={HEIGHT - GROUND}
        />
        {flagsAt.map(at => (
          <g key={at}>
            <path
              className="line-mud"
              d={`M${middle(at) - 62} ${GROUND}q12-9 30-5 14-8 32-2 22-6 34 2 20-2 26 5-10 22-60 22t-62-22z`}
            />
            <path
              className="line-short-tip"
              d={`M${middle(at)} ${GROUND + 40}l8 12h-16z`}
            />
          </g>
        ))}
        {late.slice(0, 2).map((invoice, at) => {
          const x = 30 + at * 300;
          const w = at ? 150 : 250;
          return (
            <g key={invoice.n}>
              <Pole d={`M${x} ${GROUND + 62}h${w}`} />
              <path
                className="pole-fork"
                d={`M${x + w + 15} ${GROUND + 54}l-13 8 13 8`}
              />
            </g>
          );
        })}
      </svg>
      <p className="line-bank" style={{ top: y(office.bank) - 66 }}>
        <span>In the bank</span>
        <strong className="figure">{money(office.bank)}</strong>
      </p>
      <ol className="line-days" aria-label="What’s coming in and going out">
        {line.flatMap(({ day, left }, at) => [
          ...poles
            .filter(each => each.day === day)
            .map(({ coming, x, top }) => (
              <li key={coming.id}>
                <ComingLink
                  coming={coming}
                  day={day}
                  className="pole-words"
                  style={{ left: x - WORDS / 2, top, width: WORDS }}
                />
              </li>
            )),
          ...papers
            .filter(each => each.day === day)
            .map(({ outs, x, top }) => {
              const { short, full } = paperOf(outs);
              return (
                <li key={`${day}-out`}>
                  <BillPopover
                    bills={outs}
                    day={day}
                    left={left}
                    className="paper-place"
                    style={{ left: x, top: top + 3, width: sheet }}
                  >
                    <button
                      type="button"
                      className={`paper${wasMoved(outs) ? ' is-moved' : ''}`}
                      data-bill={outs.map(({ id }) => id).join(' ')}
                      aria-label={`${full}, ${money(paying(outs))} out on ${longDay(day)}, ${leftWords(left)}`}
                      style={{
                        rotate: `${((at * 7) % 5) * 0.6 - 1.2}deg`,
                      }}
                    >
                      <Pegs />
                      <span>{short}</span>
                      <strong className="figure">{money(paying(outs))}</strong>
                    </button>
                  </BillPopover>
                </li>
              );
            }),
        ])}
      </ol>
      <div aria-hidden="true">
        {line.map(({ day }, at) => (
          <span
            key={day}
            className={`line-day${day === today || flagsAt.includes(at) ? ' is-on' : ''}`}
            style={{ left: middle(at), top: GROUND + 14 }}
          >
            {day === today ? 'Today' : axisDay(day)}
          </span>
        ))}
      </div>
      {flagsAt.map(at => (
        <strong
          key={at}
          className="line-short"
          style={{ left: middle(at), top: GROUND + 50 }}
        >
          {leftWords(line[at]!.left)}
        </strong>
      ))}
      {late.slice(0, 2).map((invoice, at) => (
        <p
          key={invoice.n}
          className="line-late"
          style={{ left: 26 + at * 300, top: GROUND + 74 }}
        >
          <Link to={`/invoices/${invoice.n}`}>
            {customerOf(office, invoice.customer).name},{' '}
            {money(totalOf(invoice.lines))}
          </Link>
          <span>
            {capital(spell(daysLate(office, invoice)))} late, still on the
            ground
          </span>
        </p>
      ))}
    </div>
  );
}

/** Money coming in, as a link to the invoice it pays. */
const ComingLink = ({
  coming,
  day,
  ...props
}: {
  coming: Coming;
  day: Day;
  className?: string;
  style?: CSSProperties;
}) => (
  <Link
    to={`/invoices/${coming.n}`}
    aria-label={`${coming.full}, ${money(coming.amount)} in on ${longDay(day)}`}
    {...props}
  >
    <span>{coming.short}</span>
    <strong className="figure">{`+${money(coming.amount)}`}</strong>
  </Link>
);

const ROW = 62;
const EDGE = 22;

/** The same line running down the page, with the ground at its left. */
function TallLine({ line }: { line: LineDay[] }) {
  const { office } = useWork();
  const [ref, width] = useWidth<HTMLDivElement>(358);
  // The smallest phones give some of the drawing's room to the words.
  const swing = width < 330 ? 60 : 104;
  const rows = line.flatMap(each => [
    ...each.ins.map(coming => ({ ...each, coming, bills: null })),
    ...(each.outs.length ? [{ ...each, coming: null, bills: each.outs }] : []),
  ]);
  const most = Math.max(1, office.bank, ...rows.map(({ left }) => left));
  const x = (left: number) => EDGE + 10 + Math.max(-0.02, left / most) * swing;
  const points = [office.bank, ...rows.map(({ left }) => left)].map(
    (left, at) => [x(left), 30 + at * ROW] as const
  );
  const height = points.at(-1)![1] + 36;
  return (
    <div
      className="tall-line"
      ref={ref}
      style={{ height, '--pegline-swing': `${swing}px` } as CSSProperties}
    >
      <svg width={swing + 46} height={height} aria-hidden="true">
        <rect
          className="line-earth"
          x={-400}
          width={EDGE + 400}
          height={height}
        />
        <rect className="tall-grass" x={EDGE - 4} width={6} height={height} />
        <path
          className="line-rope"
          d={points
            .map(([px, py], at) => {
              const from = points[at - 1];
              return from
                ? `C${from[0]} ${from[1] + 30} ${px} ${py - 30} ${px} ${py}`
                : `M${px} ${py}`;
            })
            .join('')}
        />
        {points.map(([px, py], at) => (
          <circle
            key={py}
            className={
              !at ? 'is-now' : rows[at - 1]!.coming ? 'is-in' : 'is-out'
            }
            cx={px}
            cy={py}
            r={at ? 6 : 8}
          />
        ))}
      </svg>
      <p className="tall-now">
        <span className="is-quiet">Today, in the bank</span>
        <strong className="figure">{money(office.bank)}</strong>
      </p>
      <ol aria-label="What’s coming in and going out">
        {rows.map(({ day, left, coming, bills }, at) => {
          const isShort = left < 0;
          const words = (
            <>
              <span className="tall-what">
                <small>{axisDay(day)}</small>
                <strong>{coming ? coming.short : paperOf(bills!).short}</strong>
              </span>
              <span className="tall-much">
                <strong className={`figure${coming ? ' is-in' : ''}`}>
                  {coming
                    ? `+${money(coming.amount)}`
                    : `-${money(paying(bills!))}`}
                </strong>
                <small className="figure">{leftWords(left)}</small>
              </span>
            </>
          );
          const props = {
            className: `tall-row${isShort ? ' is-short' : ''}`,
            'aria-label': coming
              ? `${coming.full}, ${money(coming.amount)} in on ${longDay(day)}, ${leftWords(left)}`
              : `${paperOf(bills!).full}, ${money(paying(bills!))} out on ${longDay(day)}, ${leftWords(left)}`,
          };
          return (
            <li
              key={coming ? coming.id : `${day}-out`}
              style={{ top: 30 + (at + 1) * ROW - 27 }}
            >
              {coming ? (
                <Link to={`/invoices/${coming.n}`} {...props}>
                  {words}
                </Link>
              ) : (
                <BillPopover bills={bills!} day={day} left={left}>
                  <button
                    type="button"
                    data-bill={bills!.map(({ id }) => id).join(' ')}
                    {...props}
                  >
                    {words}
                  </button>
                </BillPopover>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The bank's next four weeks, and what it would be if something else happened. */
export function Line({ what, label }: { what?: What; label?: string }) {
  const { office } = useWork();
  const isWide = useIsWide();
  const line = lineOf(office);
  const late = lateOnes(office);
  if (isWide)
    return (
      <div className="line-band">
        <WideLine line={line} ghost={what ? lineOf(office, what) : undefined} />
        {what ? (
          <p className="line-key">
            <svg width={44} height={6} aria-hidden="true">
              <path className="line-ghost" d="M2 3h40" />
            </svg>
            {label}
          </p>
        ) : null}
      </div>
    );
  return (
    <div className="tall-band">
      <TallLine line={line} />
      {late.length ? (
        <p className="tall-late">
          <strong>Late, and lifting nothing:</strong>{' '}
          {late.map((invoice, at) => (
            <span key={invoice.n}>
              {at ? ', ' : ''}
              <Link to={`/invoices/${invoice.n}`}>
                {customerOf(office, invoice.customer).name},{' '}
                {money(totalOf(invoice.lines))}
              </Link>
            </span>
          ))}
          .
        </p>
      ) : null}
    </div>
  );
}
