import { useMemo, useState } from 'react';
import {
  Link,
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
  useHref,
} from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Buttons,
  Dialog,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Select,
  Span,
  Strong,
  Toast,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { DataTablePanel } from '../blocks/data-table-panel';
import { saveFile } from '../blocks/file-save';
import { adminApi, ago, money, type Customer, type Status } from '../api';
import { COUNTRIES, PLANS } from '../data/seed';
import { AddCustomer, PlanPicker } from '../composites/CustomerForms';
import { PageHeader } from '../composites/PageHeader';
import { PlanTag, StatusTag } from '../composites/Tags';
import { useNarrow } from '../composites/useNarrow';

export async function customersLoader({ request }: LoaderFunctionArgs) {
  const { customers } = await adminApi.customers();
  return { customers, url: request.url };
}

/** The views the tabs and the nav link to, by their address. */
const VIEWS: { key: string; label: string; status?: Status }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active', status: 'Active' },
  { key: 'trial', label: 'Trial', status: 'Trial' },
  { key: 'past-due', label: 'Past due', status: 'Past due' },
  { key: 'churned', label: 'Churned', status: 'Churned' },
];

function workspaceCell(c: Customer, narrow: boolean) {
  return (
    <Flex alignItems="center" gap="3">
      <Avatar name={c.name} size="32x32" shape="rounded" aria-hidden />
      <Block mb="0">
        <Link to={`/app/customers/${c.id}`}>
          <Strong textColor="link">{c.name}</Strong>
        </Link>
        {narrow ? (
          <Block mb="0" mt="1">
            <StatusTag status={c.status} />
          </Block>
        ) : (
          <Paragraph textSize="7" textColor="grey">
            {c.owner}
          </Paragraph>
        )}
      </Block>
    </Flex>
  );
}

function makeColumns(narrow: boolean): DataTableColumn<Customer>[] {
  const all: (DataTableColumn<Customer> & { wide?: boolean })[] = [
    {
      id: 'name',
      header: 'Workspace',
      sortable: true,
      isRowHeader: true,
      cell: c => workspaceCell(c, narrow),
    },
    {
      id: 'plan',
      header: 'Plan',
      wide: true,
      cell: c => <PlanTag plan={c.plan} />,
    },
    {
      id: 'status',
      header: 'Status',
      wide: true,
      cell: c => <StatusTag status={c.status} />,
    },
    {
      id: 'seats',
      header: 'Seats',
      align: 'right',
      sortable: true,
      wide: true,
    },
    {
      id: 'mrr',
      header: 'MRR',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      format: value => money(Number(value)),
    },
    {
      id: 'lastActive',
      header: 'Last active',
      sortable: true,
      wide: true,
      format: value => ago(Number(value)),
    },
    {
      id: 'open',
      header: 'Open',
      filterable: false,
      align: 'right',
      wide: true,
      cell: c => (
        <IconButton
          as={Link}
          to={`/app/customers/${c.id}`}
          icon="chevron-right"
          aria-label={`Open ${c.name}`}
          color="text"
          size="small"
        />
      ),
    },
  ];
  return all.filter(column => !(narrow && column.wide));
}

export function Customers() {
  const { customers } = useLoaderData<typeof customersLoader>();
  const [params, setParams] = useSearchParams();
  const navigation = useNavigation();
  const { revalidate } = useRevalidator();
  const narrow = useNarrow();
  const viewKey = VIEWS.some(v => v.key === params.get('status'))
    ? params.get('status')!
    : 'all';
  const view = VIEWS.find(v => v.key === viewKey)!;
  const [pageSize, setPageSize] = useState(10);
  // Open while the address asks for it (?add=1, as the header's search
  // links), or after the button, so the search opens it from this page too.
  const [addPressed, setAddPressed] = useState(false);
  const adding = addPressed || params.get('add') === '1';
  const setAdding = (open: boolean) => setAddPressed(open);
  const [planFor, setPlanFor] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState<string[] | null>(null);

  const [plan, setPlan] = useState('');
  const [country, setCountry] = useState('');
  const rows = useMemo(
    () =>
      customers.filter(
        c =>
          (!view.status || c.status === view.status) &&
          (!plan || c.plan === plan) &&
          (!country || c.country === country)
      ),
    [customers, view.status, plan, country]
  );
  const columns = useMemo(() => makeColumns(narrow), [narrow]);
  const table = useDataTable({
    columns,
    data: rows,
    selectionMode: 'multiple',
    pageSize,
  });
  // A selection is of the rows on show: a new view or filter starts it
  // again, so a bulk action never reaches rows the table no longer shows.
  const shown = `${view.key}|${plan}|${country}`;
  const [selectionFor, setSelectionFor] = useState(shown);
  if (selectionFor !== shown) {
    setSelectionFor(shown);
    if (table.state.selected.length) table.setSelected([]);
  }
  const [problem, setProblem] = useState<string | null>(null);
  const filtered = Boolean(table.state.search || plan || country);
  const clearFilters = () => {
    setPlan('');
    setCountry('');
    table.setSearch('');
    table.setPage(1);
  };
  // Where a navigation goes is the whole address, its folder included.
  const customersHref = useHref('/app/customers');
  const loading =
    navigation.state === 'loading' &&
    navigation.location.pathname === customersHref;

  return (
    <>
      <PageHeader
        title="Customers"
        description="Every workspace on Mossgate, its plan and what it pays."
        actions={
          <>
            <Button
              onClick={() =>
                saveFile('mossgate-customers.csv', table.toCSV(), 'text/csv')
              }
            >
              <Icon name="file-csv" />
              <Span>Export CSV</Span>
            </Button>
            <Button color="primary" onClick={() => setAdding(true)}>
              <Icon name="plus" />
              <Span>Add customer</Span>
            </Button>
          </>
        }
      />
      <DataTablePanel
        table={table}
        label="Customers"
        noun="workspaces"
        searchLabel="Search customers"
        views={VIEWS.map(v => ({
          key: v.key,
          label: v.label,
          count: (v.status
            ? customers.filter(c => c.status === v.status)
            : customers
          ).length.toLocaleString('en-US'),
        }))}
        view={viewKey}
        renderViewLink={(v, children, active) => (
          <Link
            to={
              v.key === 'all'
                ? '/app/customers'
                : `/app/customers?status=${v.key}`
            }
            preventScrollReset
            aria-current={active ? 'page' : undefined}
          >
            {children}
          </Link>
        )}
        filters={
          <>
            <Select
              aria-label="Plan"
              value={plan}
              onChange={event => {
                setPlan(event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">All plans</option>
              {PLANS.map(plan => (
                <option key={plan}>{plan}</option>
              ))}
            </Select>
            <Select
              aria-label="Country"
              value={country}
              onChange={event => {
                setCountry(event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">All countries</option>
              {COUNTRIES.map(country => (
                <option key={country}>{country}</option>
              ))}
            </Select>
          </>
        }
        tools={
          filtered ? (
            <Button color="text" onClick={clearFilters}>
              <Icon name="xmark" />
              <Span>Clear filters</Span>
            </Button>
          ) : (
            <IconButton
              icon="arrow-rotate-right"
              aria-label="Refresh"
              color="text"
              onClick={revalidate}
            />
          )
        }
        bulkActions={selected => (
          <Buttons mb="0">
            <Button size="small" onClick={() => setPlanFor(selected)}>
              <Icon name="arrows-rotate" />
              <Span>Change plan</Span>
            </Button>
            <Button
              size="small"
              onClick={() =>
                saveFile(
                  'mossgate-selected.csv',
                  table.toCSV({ rows: 'selected', columns: ['name', 'mrr'] }),
                  'text/csv'
                )
              }
            >
              <Icon name="download" />
              <Span>Export</Span>
            </Button>
            <Button
              size="small"
              color="danger"
              isLight
              onClick={() => setDeleting(selected)}
            >
              <Icon name="trash" />
              <Span>Delete</Span>
            </Button>
          </Buttons>
        )}
        loading={loading}
        empty={
          <EmptyState
            icon={<Icon name="building" />}
            title="No customers yet"
            titleAs="h2"
            description="Add the first, or put the demo's back with Reset the data, under Demo data."
          >
            <EmptyState.Actions>
              <Button color="primary" onClick={() => setAdding(true)}>
                <Icon name="plus" />
                <Span>Add customer</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        }
        noResults={
          <EmptyState
            icon={<Icon name="magnifying-glass" />}
            title="No customers match"
            titleAs="h2"
            description="Try a shorter search, or fewer filters."
          >
            <EmptyState.Actions>
              <Button onClick={clearFilters}>
                <Icon name="xmark" />
                <Span>Clear filters</Span>
              </Button>
              <Button color="primary" onClick={() => setAdding(true)}>
                <Icon name="plus" />
                <Span>Add customer</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        }
        pageSizes={[10, 25, 50]}
        onPageSizeChange={setPageSize}
      />
      <AddCustomer
        open={adding}
        onClose={() => {
          setAdding(false);
          if (params.has('add'))
            setParams(p => (p.delete('add'), p), {
              replace: true,
              preventScrollReset: true,
            });
        }}
        onAdded={revalidate}
      />
      <PlanPicker
        ids={planFor}
        onClose={() => setPlanFor(null)}
        onChanged={() => {
          table.setSelected([]);
          revalidate();
        }}
      />
      <Dialog
        isOpen={deleting !== null}
        type="danger"
        title={
          deleting?.length === 1
            ? 'Delete this workspace?'
            : `Delete ${deleting?.length ?? 0} workspaces?`
        }
        message="Their records and invoices go too. In this demo, Reset the data, under Demo data in the nav, brings them back."
        confirmText="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            if (deleting) await adminApi.deleteCustomers(deleting);
            setProblem(null);
            table.setSelected([]);
          } catch (error) {
            setProblem(errorMessage(error));
          }
          setDeleting(null);
          revalidate();
        }}
      />
      {problem && (
        <Toast
          message={problem}
          type="danger"
          duration={6000}
          onClose={() => setProblem(null)}
        />
      )}
    </>
  );
}
