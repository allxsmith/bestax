import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BarChart } from '@allxsmith/bestax-charts';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { useMove } from '../composites/Bills';
import { keepFocus } from '../composites/keepFocus';
import { Line } from '../composites/Line';
import { Card, Sky } from '../composites/Page';
import { useTitle } from '../hooks';
import type { Invoice } from '../office';
import {
  amountOf,
  claimTotal,
  customerOf,
  daysLate,
  lateOnes,
  leftWords,
  lineOf,
  firstShortOf,
  lowestOf,
  personOf,
  ruleBroken,
  runningOut,
  spell,
  stateOf,
  sum,
  totalOf,
  waitingClaims,
  waitingOnes,
  waysToLift,
} from '../reading';
import { useWork } from '../work';
import {
  capital,
  count,
  dateNumber,
  dayThe,
  daysBetween,
  firstName,
  listed,
  many,
  manyWords,
  money,
  ordinal,
} from '../write';

/** The 21st */
const the = (day: string) => `the ${ordinal(dateNumber(day))}`;

/** What would keep the line off the ground. */
function Lifts() {
  const { office } = useWork();
  const move = useMove();
  const low = lowestOf(lineOf(office));
  const ways = waysToLift(office);
  const titles =
    low.left >= 0
      ? 'Nothing to lift'
      : ways.length
        ? `${capital(manyWords(ways.length, 'way'))} to lift it`
        : 'It won’t lift by itself';
  return (
    <Card title={titles}>
      {low.left >= 0 ? (
        <p className="card-words">
          The lowest day is {dayThe(low.day)}, with {leftWords(low.left)}. Open
          a paper on the line to pay it another day.
        </p>
      ) : !ways.length ? (
        <p className="card-words">
          No one late payer or bill that can wait is enough by itself. Open a
          paper on the line to pay it another day.
        </p>
      ) : (
        <ul className="rows lifts">
          {ways.map(way => {
            if (way.kind === 'chase') {
              const { invoice, by } = way;
              const { name } = customerOf(office, invoice.customer);
              return (
                <li key={invoice.n}>
                  <div>
                    <strong>Chase {name}</strong>
                    <p className="is-quiet">
                      They owe {money(totalOf(invoice.lines))},{' '}
                      {spell(daysLate(office, invoice))} late. Paid by {the(by)}
                      , the line stays off the ground all month, and the lowest
                      day is {money(way.low.left)}.
                    </p>
                  </div>
                  <Button
                    as={Link}
                    color="primary"
                    to={`/invoices/${invoice.n}`}
                  >
                    Write the reminder
                  </Button>
                </li>
              );
            }
            const { bill, to } = way;
            return (
              <li key={bill.id}>
                <div>
                  <strong>
                    Pay {bill.full} {spell(daysBetween(bill.day, to))} later
                  </strong>
                  <p className="is-quiet">
                    Their terms allow {the(to)}.{' '}
                    {bill.brings
                      ? `The ${bill.brings.what} still ${bill.brings.what.endsWith('s') ? 'come' : 'comes'} on ${the(bill.brings.day)}, and the`
                      : 'The'}{' '}
                    lowest day is {money(way.low.left)}.
                  </p>
                </div>
                <Button
                  onClick={event =>
                    void keepFocus(event.currentTarget, move(bill, to))
                  }
                >
                  Move it to {the(to)}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** What's waiting for the person signed in. */
function Desk() {
  const { office } = useWork();
  const claims = waitingClaims(office);
  const toLook = claims.filter(claim => ruleBroken(office, claim)).length;
  const low = runningOut(office);
  const drafts = office.invoices.filter(({ sent }) => sent === null);
  const [draft] = drafts;
  const left = office.count?.shelves.filter(({ got }) => got === null).length;
  const things: [icon: string, name: string, more: string, to: string][] = [];
  if (claims.length)
    things.push([
      'receipt',
      `${many(claims.length, 'claim')} to approve`,
      `${money(claimTotal(claims), 2)} in all${toLook ? `, ${count(toLook)} to look at` : ''}`,
      '/expenses',
    ]);
  if (low.length)
    things.push([
      'box',
      `${many(low.length, 'thing runs', 'things run')} out too soon`,
      capital(listed(low.map(({ name }) => name.toLowerCase()))),
      '/stock',
    ]);
  if (draft)
    things.push([
      'file-lines',
      `${many(drafts.length, 'invoice')} to finish`,
      drafts.length === 1
        ? `${money(totalOf(draft.lines))} to ${customerOf(office, draft.customer).name}, started by ${firstName(personOf(office, draft.startedBy).name)}`
        : `${money(amountOf(drafts))} in all`,
      drafts.length === 1
        ? `/invoices/${draft.n}/edit`
        : '/invoices?show=draft',
    ]);
  if (office.count)
    things.push([
      'clipboard-list',
      left ? 'Half a count' : 'A count to finish',
      left
        ? `${capital(manyWords(left, 'shelf', 'shelves'))} left`
        : 'Every shelf is counted',
      '/count',
    ]);
  return (
    <Card title="On your desk">
      {things.length ? (
        <ul className="rows desk">
          {things.map(([icon, name, more, to]) => (
            <li key={to}>
              <Link to={to}>
                <Icon name={icon} />
                <span>
                  <strong>{name}</strong>
                  <span className="is-quiet">{more}</span>
                </span>
                <Icon name="chevron-right" size="small" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card-words">Nothing. It’s all done.</p>
      )}
    </Card>
  );
}

function ByMonth() {
  const { office } = useWork();
  const paid = sum(office.months.map(each => each.in));
  const spent = sum(office.months.map(each => each.out));
  const kept = paid - spent;
  const top = Math.ceil(
    Math.max(...office.months.flatMap(each => [each.in, each.out])) / 10_000
  );
  return (
    <Card title="In and out, by month" className="by-month">
      <p className="key is-quiet" aria-hidden="true">
        <span>
          <i className="is-in" />
          In
        </span>
        <span>
          <i className="is-out" />
          Out
        </span>
        <span>in thousands</span>
      </p>
      <BarChart
        label="Money in and out, by month"
        data={office.months.map(each => ({
          month: each.name,
          in: each.in,
          out: each.out,
        }))}
        dataKey="month"
        series={[
          { name: 'in', label: 'In', color: 'var(--pegline-in)' },
          { name: 'out', label: 'Out', color: 'var(--pegline-out)' },
        ]}
        valueFormatter={value => money(value)}
        height={262}
        gridProps={{ strokeDasharray: '0' }}
        barProps={{ barSize: 18, radius: [3, 3, 0, 0] }}
        yAxisProps={{
          domain: [0, top * 10_000],
          ticks: Array.from({ length: top + 1 }, (_, at) => at * 10_000),
          tickFormatter: (value: number) => String(value / 1000),
          width: 32,
        }}
        chartProps={{ barGap: 2, margin: { top: 18 } }}
      />
      <p className="is-quiet">
        In: {money(paid)}. Out: {money(spent)}. So {money(Math.abs(kept))}{' '}
        {kept < 0 ? 'less' : 'kept'} since{' '}
        {MONTH_NAMES[office.months[0]!.name] ?? office.months[0]!.name}.
      </p>
    </Card>
  );
}
const MONTH_NAMES: Record<string, string> = {
  Jan: 'January',
  Feb: 'February',
  Mar: 'March',
  Apr: 'April',
  Jun: 'June',
  Jul: 'July',
  Aug: 'August',
  Sep: 'September',
  Oct: 'October',
  Nov: 'November',
  Dec: 'December',
};

/** What's owed as one bar, by how late it is. */
function Owed() {
  const { office } = useWork();
  const isLate = (invoice: Invoice, from: number, to: number) =>
    stateOf(office, invoice) === 'late' &&
    daysLate(office, invoice) > from &&
    daysLate(office, invoice) <= to;
  const who = (invoices: Invoice[]) =>
    invoices.length === 1
      ? customerOf(office, invoices[0]!.customer).name
      : many(invoices.length, 'invoice');
  const parts = [
    { name: 'Not due yet', of: waitingOnes(office), look: 'is-in' },
    {
      name: 'Up to a week late',
      of: office.invoices.filter(invoice => isLate(invoice, 0, 7)),
      look: 'is-new',
    },
    {
      name: 'More than a week late',
      of: office.invoices.filter(invoice => isLate(invoice, 7, Infinity)),
      look: 'is-old',
    },
  ]
    .filter(({ of }) => of.length)
    .map(part => ({ ...part, amount: amountOf(part.of) }));
  return (
    <Card title="Owed to you">
      <p className="big figure">
        {money(sum(parts.map(({ amount }) => amount)))}
      </p>
      <div className="owed-bar" aria-hidden="true">
        {parts.map(({ name, look, amount }) => (
          <i key={name} className={look} style={{ flexGrow: amount }} />
        ))}
      </div>
      <ul className="rows owed">
        {parts.map(({ name, look, amount, of }) => (
          <li key={name}>
            <i className={look} aria-hidden="true" />
            <span>
              {name}
              <span className="is-quiet">{who(of)}</span>
            </span>
            <strong className="figure">{money(amount)}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Home() {
  const { office } = useWork();
  useTitle('The line');
  const line = lineOf(office);
  const low = lowestOf(line);
  const short = firstShortOf(line);
  const late: ReactNode = lateOnes(office).length
    ? ` ${money(amountOf(lateOnes(office)))} is already late.`
    : '';
  const chase = waysToLift(office).find(way => way.kind === 'chase');
  return (
    <>
      <Sky
        title={
          short
            ? `The line touches the ground on ${dayThe(short.day)}`
            : 'The line stays off the ground all month'
        }
        lead={
          short ? (
            <>
              You’d be {leftWords(short.left)} that day
              {short.day === low.day
                ? ''
                : ` and ${leftWords(low.left)} on ${dayThe(low.day)}`}
              , if everyone pays when they should.{late}
            </>
          ) : (
            <>
              The lowest day is {dayThe(low.day)}, with {leftWords(low.left)},
              if everyone pays when they should.{late}
            </>
          )
        }
      >
        <Line
          what={chase && { paid: { n: chase.invoice.n, day: chase.by } }}
          label={
            chase &&
            `If ${customerOf(office, chase.invoice.customer).short} pays on ${the(chase.by)}`
          }
        />
      </Sky>
      <div className="page home">
        <Lifts />
        <Desk />
        <ByMonth />
        <Owed />
      </div>
    </>
  );
}
