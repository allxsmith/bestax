import { Link } from 'react-router';
import {
  Box,
  Button,
  DataTable,
  Icon,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { Sky } from '../composites/Page';
import { StateTag } from '../composites/StateTag';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import type { Invoice } from '../office';
import {
  amountOf,
  customerOf,
  daysLate,
  dueOf,
  dueWords,
  lastWords,
  lateOnes,
  sorted,
  stateOf,
  totalOf,
  waitingOnes,
  type InvoiceState,
} from '../reading';
import { useWork } from '../work';
import { capital, many, money, monthDay, monthOf } from '../write';

const SHOWS: { id: string; name: string; states: InvoiceState[] }[] = [
  { id: 'late', name: 'Late', states: ['late'] },
  { id: 'waiting', name: 'Waiting', states: ['seen', 'sent'] },
  { id: 'draft', name: 'Drafts', states: ['draft'] },
  { id: 'paid', name: 'Paid', states: ['paid'] },
];

const NOTHING: Record<string, string> = {
  late: 'Nobody is late.',
  waiting: 'Nothing is waiting to be paid.',
  draft: 'No drafts to finish.',
  paid: 'Nothing has been paid yet.',
};

const DoButton = ({
  invoice,
  state,
}: {
  invoice: Invoice;
  state: InvoiceState;
}) =>
  state === 'late' ? (
    <Button as={Link} size="small" to={`/invoices/${invoice.n}`}>
      Remind them<span className="is-sr-only"> about {invoice.n}</span>
    </Button>
  ) : state === 'draft' ? (
    <Button as={Link} size="small" to={`/invoices/${invoice.n}/edit`}>
      Finish it<span className="is-sr-only">, {invoice.n}</span>
    </Button>
  ) : null;

export function Invoices() {
  const { office } = useWork();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  useTitle('Invoices');
  const all = sorted(office);
  const late = lateOnes(office);
  const waiting = waitingOnes(office);
  const show = SHOWS.find(({ id }) => id === params.get('show'));
  const here = all.filter(
    invoice => !show || show.states.includes(stateOf(office, invoice))
  );
  const nameOf = (invoice: Invoice) =>
    customerOf(office, invoice.customer).name;
  const lastDue = waiting
    .map(invoice => dueOf(invoice)!)
    .sort()
    .at(-1);
  const rest = !waiting.length
    ? ''
    : lastDue && monthOf(lastDue) === monthOf(office.now.date)
      ? 'The rest is due this month.'
      : `The rest is due by ${monthDay(lastDue!)}.`;
  const columns: DataTableColumn<Invoice>[] = [
    {
      id: 'n',
      header: 'Number',
      sortable: true,
      cell: ({ n }) => <span className="is-quiet figure">{n}</span>,
    },
    {
      id: 'who',
      header: 'Who',
      accessor: nameOf,
      isRowHeader: true,
      sortable: true,
      cell: invoice => (
        <Link to={`/invoices/${invoice.n}`}>{nameOf(invoice)}</Link>
      ),
    },
    {
      id: 'sent',
      header: 'Sent',
      accessor: ({ sent }) => sent ?? '',
      sortable: true,
      cell: ({ sent }) => (
        <span className="is-quiet">{sent ? monthDay(sent) : 'Not sent'}</span>
      ),
    },
    {
      id: 'due',
      header: 'Due',
      accessor: invoice => dueOf(invoice) ?? '',
      sortable: true,
      cell: invoice => {
        const due = dueOf(invoice);
        return due ? (
          <>
            {monthDay(due)}
            {stateOf(office, invoice) === 'late' ? (
              <strong className="is-bad due-ago">
                {many(daysLate(office, invoice), 'day')} ago
              </strong>
            ) : null}
          </>
        ) : (
          <span className="is-quiet">No day yet</span>
        );
      },
    },
    {
      id: 'amount',
      header: 'Amount',
      accessor: ({ lines }) => totalOf(lines),
      align: 'right',
      sortable: true,
      cell: ({ lines }) => (
        <strong className="figure">{money(totalOf(lines))}</strong>
      ),
    },
    {
      id: 'state',
      header: 'Where it is',
      accessor: invoice => stateOf(office, invoice),
      cell: invoice => (
        <span className="state-cell">
          <StateTag state={stateOf(office, invoice)} />
          <span className="is-quiet">{lastWords(office, invoice)}</span>
        </span>
      ),
    },
    {
      id: 'do',
      header: 'Do something',
      accessor: () => '',
      align: 'right',
      cell: invoice => (
        <DoButton invoice={invoice} state={stateOf(office, invoice)} />
      ),
    },
  ];
  const views = [
    { id: null, name: 'All', count: all.length },
    ...SHOWS.map(({ id, name, states }) => ({
      id,
      name,
      count: all.filter(each => states.includes(stateOf(office, each))).length,
    })),
  ];
  return (
    <>
      <Sky
        title={
          late.length + waiting.length
            ? `${money(amountOf([...late, ...waiting]))} is owed to you`
            : 'Nobody owes you anything'
        }
        lead={
          late.length
            ? `${money(amountOf(late))} of it is late. ${rest}`
            : waiting.length
              ? `None of it is late. ${rest.replace('The rest', 'It')}`
              : 'Every invoice you’ve sent is paid.'
        }
        actions={
          <Button as={Link} color="primary" to="/invoices/new">
            <Icon name="plus" />
            <span>New invoice</span>
          </Button>
        }
      />
      <div className="page">
        <div className="shows" role="group" aria-label="Which invoices">
          {views.map(({ id, name, count }) => (
            <Button
              key={name}
              aria-pressed={id === (show?.id ?? null)}
              onClick={() => pick({ show: id })}
            >
              {name} <span className="figure">{count}</span>
            </Button>
          ))}
        </div>
        <Box className="slab is-flush">
          {!here.length ? (
            <p className="nothing">
              {NOTHING[show?.id ?? ''] ?? 'No invoices yet.'}
            </p>
          ) : isDesktop ? (
            <DataTable
              className="plain-table invoice-table"
              data={here}
              getRowId={({ n }) => String(n)}
              columns={columns}
              caption={<span className="is-sr-only">Invoices</span>}
              isFullwidth
              isResponsive={false}
              rowProps={invoice => ({
                className: stateOf(office, invoice) === 'paid' ? 'is-paid' : '',
              })}
            />
          ) : (
            <ul className="invoice-list">
              {here.map(invoice => {
                const state = stateOf(office, invoice);
                return (
                  <li key={invoice.n}>
                    <span>
                      <Link to={`/invoices/${invoice.n}`}>
                        {nameOf(invoice)}
                      </Link>
                      <span
                        className={state === 'late' ? 'is-bad' : 'is-quiet'}
                      >
                        {capital(dueWords(office, invoice))}
                      </span>
                    </span>
                    <span>
                      <strong className="figure">
                        {money(totalOf(invoice.lines))}
                      </strong>
                      <StateTag state={state} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Box>
      </div>
    </>
  );
}
