import { useMemo, useState } from 'react';
import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Column,
  Columns,
  CopyButton,
  DescriptionList,
  EmptyState,
  Icon,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Tag,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { DataTablePanel } from '../blocks/data-table-panel';
import { saveFile } from '../blocks/file-save';
import {
  Figure,
  PageHeader,
  dollars,
  ending,
  money,
  shortDay,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type AccountData } from '../api';
import { useNarrow } from '../composites/useNarrow';
import { percent } from '../data/rates';

export async function accountLoader({ params }: LoaderFunctionArgs) {
  const { id } = params;
  if (id !== 'checking' && id !== 'savings') {
    throw new Response('Not found', { status: 404 });
  }
  return bankApi.account(id);
}

type Entry = AccountData['entries'][number];

const FLOWS = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'Money in' },
  { value: 'out', label: 'Money out' },
];
const RANGES = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
];
/** The demo bank's routing number, which no bank has. */
const ROUTING = '000000000';

function Amount({ amount }: { amount: number }) {
  return (
    <Strong
      textColor={amount > 0 ? 'success' : undefined}
      colorShade={amount > 0 ? 'on-scheme' : undefined}
      style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
    >
      {money(amount, { sign: true })}
    </Strong>
  );
}

function makeColumns(narrow: boolean): DataTableColumn<Entry>[] {
  const date: DataTableColumn<Entry> = {
    id: 'date',
    header: 'Date',
    sortable: true,
    sortDescFirst: true,
    format: value => shortDay(String(value)),
  };
  const amount: DataTableColumn<Entry> = {
    id: 'amount',
    header: 'Amount',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    // The search reads what's shown.
    format: value => money(Number(value), { sign: true }),
    cell: ({ amount: value }) => <Amount amount={value} />,
  };
  // A phone's row holds the day and the category under what it was.
  if (narrow) {
    return [
      {
        id: 'title',
        header: 'What',
        isRowHeader: true,
        accessor: ({ title, category, date: day }) =>
          `${title} ${category} ${shortDay(day)}`,
        cell: ({ title, category, date: day }) => (
          <>
            <Span display="block">{title}</Span>
            <Span textSize="7" textColor="grey" textWeight="normal">
              {category} · {shortDay(day)}
            </Span>
          </>
        ),
      },
      amount,
    ];
  }
  return [
    date,
    { id: 'title', header: 'What', isRowHeader: true },
    {
      id: 'category',
      header: 'Category',
      cell: ({ category }) => <Tag>{category}</Tag>,
    },
    amount,
    {
      id: 'balance',
      header: 'Balance',
      align: 'right',
      filterable: false,
      format: value => money(Number(value)),
    },
  ];
}

/** One account: what it holds, how it's moved, and every payment. */
export function Account() {
  const data = useLoaderData<typeof accountLoader>();
  // Another account is another page, so its filters start again.
  return <AccountPage key={data.id} data={data} />;
}

function AccountPage({ data }: { data: AccountData }) {
  const narrow = useNarrow();
  const [range, setRange] = useState('90');
  const [flow, setFlow] = useState('all');
  const [category, setCategory] = useState('');
  const { entries } = data;
  const categories = [...new Set(entries.map(entry => entry.category))].sort();
  const rows = useMemo(
    () =>
      entries.filter(
        entry =>
          (flow === 'all' || entry.amount > 0 === (flow === 'in')) &&
          (!category || entry.category === category)
      ),
    [entries, flow, category]
  );
  const columns = useMemo(() => makeColumns(narrow), [narrow]);
  const table = useDataTable({
    columns,
    data: rows,
    getRowId: ({ id }) => id,
    pageSize: 8,
  });
  const clear = () => {
    setFlow('all');
    setCategory('');
    table.setSearch('');
    table.setPage(1);
  };
  // A filter starts from the first page of what it finds.
  const pickFlow = (next: string) => {
    setFlow(next);
    table.setPage(1);
  };
  const pickCategory = (next: string) => {
    setCategory(next);
    table.setPage(1);
  };
  const name = `${data.name} ${ending(data.last4)}`;
  const save = () => {
    const quoted = (text: string) => `"${text.replace(/"/g, '""')}"`;
    // What the table shows, on every page of it: searched, filtered, sorted.
    const lines = table
      .getRows()
      .map(entry =>
        [
          entry.date,
          quoted(entry.title),
          entry.category,
          entry.amount.toFixed(2),
          entry.balance.toFixed(2),
        ].join(',')
      );
    saveFile(
      `thistlebrook-${data.id}.csv`,
      ['Date,What,Category,Amount,Balance', ...lines].join('\n'),
      'text/csv'
    );
  };
  return (
    <>
      <PageHeader
        before={
          <Breadcrumb separator="arrow" aria-label="Breadcrumb" mb="2">
            <li>
              <Link to="/app">Home</Link>
            </li>
            <li className="is-active">
              <Link to={`/app/accounts/${data.id}`} aria-current="page">
                {data.name}
              </Link>
            </li>
          </Breadcrumb>
        }
        title={name}
        description={
          data.apy
            ? `Earning ${percent(data.apy)} APY, a demo rate.`
            : 'Everyday money, with no fee to keep it here.'
        }
        actions={
          <>
            <Button as={Link} to="/app/bills">
              <Icon name="file-invoice" />
              <Span>Pay a bill</Span>
            </Button>
            <Button as={Link} to="/app/move" color="primary">
              <Icon name="right-left" />
              <Span>Move money</Span>
            </Button>
          </>
        }
      />
      <Columns>
        <Column sizeDesktop="5">
          <Box>
            <Figure
              label="Balance"
              value={money(data.balance)}
              size="2"
              note={
                data.leaving
                  ? `${money(data.leaving.amount)} leaves by ${shortDay(data.leaving.by)}`
                  : 'Nothing is set to leave'
              }
            />
            <Block mt="4">
              <Paragraph textSize="7" textColor="grey" mb="2">
                Since December 1
              </Paragraph>
              <DescriptionList hasDividers orientation="horizontal">
                <DescriptionList.Item
                  label="Money in"
                  value={money(data.cameIn)}
                />
                <DescriptionList.Item
                  label="Money out"
                  value={money(data.wentOut)}
                />
              </DescriptionList>
            </Block>
          </Box>
          <SectionBox
            icon="hashtag"
            title="For direct deposit"
            note="Demo numbers, which reach no bank"
          >
            <DescriptionList orientation="horizontal" mb="4">
              <DescriptionList.Item label="Routing" value={ROUTING} />
              <DescriptionList.Item
                label="Account"
                value={`0000 ${data.last4}`}
              />
            </DescriptionList>
            <CopyButton
              size="small"
              value={`Routing ${ROUTING}, account 0000${data.last4}`}
              labels={{ copy: 'Copy both' }}
            />
          </SectionBox>
        </Column>
        <Column sizeDesktop="7">
          <ChartPanel
            icon="chart-area"
            title="Balance"
            note={`The last ${range} days`}
            actions={
              <SegmentedControl
                aria-label="How far back"
                size="small"
                value={range}
                onChange={setRange}
              >
                {RANGES.map(({ value, label }) => (
                  <SegmentedControl.Segment key={value} value={value}>
                    {label}
                  </SegmentedControl.Segment>
                ))}
              </SegmentedControl>
            }
            style={{ height: '100%' }}
          >
            <AreaChart
              label={`${name}, balance by day`}
              data={data.days.slice(-Number(range))}
              dataKey="day"
              series={[
                {
                  name: 'balance',
                  label: data.name,
                  color: data.id === 'checking' ? 'primary' : 'success',
                },
              ]}
              valueFormatter={dollars}
              hasGradient
              height={380}
            />
          </ChartPanel>
        </Column>
      </Columns>
      <DataTablePanel
        table={table}
        label={`Payments in and out of ${name}`}
        icon="receipt"
        title="Payments"
        note="The last 90 days"
        noun="payments"
        searchLabel="Search payments"
        actions={
          <Button size="small" onClick={save}>
            <Icon name="download" />
            <Span>Save as CSV</Span>
          </Button>
        }
        filters={
          <>
            <SegmentedControl
              aria-label="Which way"
              value={flow}
              onChange={pickFlow}
            >
              {FLOWS.map(({ value, label }) => (
                <SegmentedControl.Segment key={value} value={value}>
                  {label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
            <Select
              aria-label="Category"
              fieldClassName="mb-0"
              value={category}
              onChange={event => pickCategory(event.target.value)}
            >
              <option value="">Every category</option>
              {categories.map(one => (
                <option key={one}>{one}</option>
              ))}
            </Select>
          </>
        }
        noResults={
          <EmptyState
            icon={<Icon name="magnifying-glass" />}
            title="No payment matches"
            titleAs="h3"
            description="Try another word, or fewer filters."
          >
            <EmptyState.Actions>
              <Button onClick={clear}>
                <Icon name="xmark" />
                <Span>Clear filters</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        }
      />
      <Paragraph textSize="7" textColor="grey" mt="4">
        The account and everything in it is invented.
      </Paragraph>
    </>
  );
}
