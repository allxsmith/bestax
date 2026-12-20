import { useMemo, useState } from 'react';
import {
  Link,
  useLoaderData,
  useRevalidator,
  useSearchParams,
} from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Buttons,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Progress,
  Select,
  Span,
  Strong,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { DataTablePanel } from '../blocks/data-table-panel';
import {
  OPEN_STAGES,
  REPS,
  TERRITORIES,
  STAGE_ODDS,
  TODAY,
} from '../data/seed';
import { dollars, money, salesApi, shortDay, type Deal } from '../api';
import { AddDeal } from '../composites/AddDeal';
import { PageHeader } from '../composites/PageHeader';
import { StageTag } from '../composites/StageTag';
import { useReloading } from '../composites/Scope';
import { useNarrow } from '../composites/useNarrow';

export async function dealsLoader() {
  return salesApi.deals();
}

const isOpen = (d: Deal) => OPEN_STAGES.includes(d.stage);
const atRisk = (d: Deal) => isOpen(d) && d.daysInStage > 30;

/** The views the tabs and the links to them name, by their address. */
const VIEWS: { key: string; label: string; test: (d: Deal) => boolean }[] = [
  { key: 'open', label: 'Open', test: isOpen },
  {
    key: 'closing',
    label: 'Closing this month',
    test: d => isOpen(d) && d.close <= '2026-12-31',
  },
  { key: 'at-risk', label: 'At risk', test: atRisk },
  { key: 'won', label: 'Won', test: d => d.stage === 'Won' },
  { key: 'lost', label: 'Lost', test: d => d.stage === 'Lost' },
  { key: 'all', label: 'All', test: () => true },
];

const repName = (id: string) => REPS.find(r => r.id === id)?.name ?? id;
const territoryName = (id: string) =>
  TERRITORIES.find(t => t.id === id)?.name ?? id;

function Odds({ deal }: { deal: Deal }) {
  const odds = STAGE_ODDS[deal.stage];
  return (
    <Flex alignItems="center" gap="2">
      <Progress
        value={odds}
        max={100}
        size="small"
        color={odds >= 70 ? 'success' : odds >= 40 ? 'primary' : 'warning'}
        mb="0"
        aria-label={`${deal.company}: ${odds}% likely`}
      />
      <Span textSize="7" aria-hidden>
        {odds}%
      </Span>
    </Flex>
  );
}

function makeColumns(narrow: boolean): DataTableColumn<Deal>[] {
  const all: (DataTableColumn<Deal> & { wide?: boolean })[] = [
    {
      id: 'company',
      header: 'Deal',
      sortable: true,
      isRowHeader: true,
      cell: d => (
        <Flex alignItems="center" gap="3">
          <Avatar
            name={d.company}
            size="32x32"
            shape="rounded"
            displayMobile="none"
            aria-hidden
          />
          <Block mb="0" flexGrow="1">
            <Strong display="block">{d.company}</Strong>
            <Paragraph textSize="7" textColor="grey">
              {narrow
                ? `${d.product} · closes ${shortDay(d.close)}`
                : `${d.product} · ${territoryName(d.territory)}`}
            </Paragraph>
            {/* The warning sits at the end, so it lines up from row to row
                whatever the stage's width. */}
            {narrow && (
              <Flex
                alignItems="center"
                justifyContent="space-between"
                gap="2"
                mt="1"
              >
                <StageTag stage={d.stage} />
                {atRisk(d) && (
                  <Icon
                    name="triangle-exclamation"
                    textColor="warning"
                    colorShade="bold"
                    aria-label={`${d.daysInStage} days at this stage`}
                    role="img"
                  />
                )}
              </Flex>
            )}
          </Block>
        </Flex>
      ),
    },
    {
      id: 'owner',
      header: 'Owner',
      wide: true,
      accessor: d => repName(d.owner),
      cell: d => (
        <Flex alignItems="center" gap="2">
          <Avatar name={repName(d.owner)} size="24x24" aria-hidden />
          <Link to={`/app/reps/${d.owner}`}>
            {repName(d.owner).split(' ')[0]}
          </Link>
        </Flex>
      ),
    },
    {
      id: 'stage',
      header: 'Stage',
      wide: true,
      filterFn: (d, value) => !value || d.stage === value,
      cell: d => (
        <Flex alignItems="center" justifyContent="space-between" gap="1">
          <StageTag stage={d.stage} />
          {atRisk(d) && (
            <Icon
              name="triangle-exclamation"
              textColor="warning"
              colorShade="bold"
              aria-label={`${d.daysInStage} days at this stage`}
              role="img"
            />
          )}
        </Flex>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      format: value =>
        narrow ? money(Number(value), 1) : dollars(Number(value)),
    },
    {
      id: 'odds',
      header: 'Odds',
      wide: true,
      filterable: false,
      accessor: d => STAGE_ODDS[d.stage],
      cell: d => <Odds deal={d} />,
    },
    {
      id: 'close',
      header: 'Close',
      sortable: true,
      wide: true,
      format: value => shortDay(String(value)),
    },
  ];
  return all.filter(column => !(narrow && column.wide));
}

function downloadCsv(name: string, csv: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = name;
  // Some browsers download only from a link in the page, and read the file
  // after the click returns, so it's let go on the next task.
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href));
}

export function Deals() {
  const { deals } = useLoaderData<typeof dealsLoader>();
  const [params, setParams] = useSearchParams();
  const { revalidate } = useRevalidator();
  const narrow = useNarrow();
  const loading = useReloading('/app/deals');
  const viewKey = VIEWS.some(v => v.key === params.get('view'))
    ? params.get('view')!
    : 'open';
  const view = VIEWS.find(v => v.key === viewKey)!;
  const [owner, setOwner] = useState(params.get('owner') ?? '');
  const [territory, setTerritory] = useState('');
  const [stage, setStage] = useState('');
  const [pageSize, setPageSize] = useState(10);
  // Open while the address asks for it (?add=1, as the header's search
  // links), or after the button.
  const [addPressed, setAddPressed] = useState(false);
  const adding = addPressed || params.get('add') === '1';

  const rows = useMemo(
    () =>
      deals.filter(
        d =>
          view.test(d) &&
          (!owner || d.owner === owner) &&
          (!territory || d.territory === territory) &&
          (!stage || d.stage === stage)
      ),
    [deals, view, owner, territory, stage]
  );
  const columns = useMemo(() => makeColumns(narrow), [narrow]);
  const table = useDataTable({
    columns,
    data: rows,
    getRowId: d => d.id,
    selectionMode: 'multiple',
    defaultSort: [{ id: 'amount', direction: 'descending' }],
    defaultSearch: params.get('q') ?? '',
    pageSize,
  });
  // A search or an owner the address names, from the header's search or a
  // rep's page, reaches the table while it's open, too, and goes when the
  // address drops it, as Back does.
  const asked = `${params.get('q') ?? ''}|${params.get('owner') ?? ''}`;
  const [following, setFollowing] = useState(asked);
  if (following !== asked) {
    setFollowing(asked);
    table.setSearch(params.get('q') ?? '');
    setOwner(params.get('owner') ?? '');
  }
  // A selection is of the rows on show: a new view, filter or search starts
  // it again.
  const shown = `${view.key}|${owner}|${territory}|${stage}|${table.state.search}`;
  const [selectionFor, setSelectionFor] = useState(shown);
  if (selectionFor !== shown) {
    setSelectionFor(shown);
    if (table.state.selected.length) table.setSelected([]);
  }
  const filtered = Boolean(table.state.search || owner || territory || stage);
  const clearFilters = () => {
    setOwner('');
    setTerritory('');
    setStage('');
    table.setSearch('');
    table.setPage(1);
  };
  const open = deals.filter(isOpen);

  return (
    <>
      <PageHeader
        title="Deals"
        description="Every deal in the quarter, with its owner, its stage and the odds it closes."
        actions={
          <>
            <Button
              displayMobile="none"
              onClick={() => downloadCsv('tidewell-deals.csv', table.toCSV())}
            >
              <Icon name="file-csv" />
              <Span>Export CSV</Span>
            </Button>
            <Button color="primary" onClick={() => setAddPressed(true)}>
              <Icon name="plus" />
              <Span>Add a deal</Span>
            </Button>
          </>
        }
      />
      <DataTablePanel
        table={table}
        label="Deals"
        noun="deals"
        searchLabel="Search deals"
        views={VIEWS.map(v => ({
          key: v.key,
          label: v.label,
          count: deals.filter(v.test).length.toLocaleString('en-US'),
        }))}
        view={viewKey}
        renderViewLink={(v, children, active) => (
          <Link
            to={v.key === 'open' ? '/app/deals' : `/app/deals?view=${v.key}`}
            aria-current={active ? 'page' : undefined}
          >
            {children}
          </Link>
        )}
        filters={
          <>
            <Select
              aria-label="Stage"
              iconLeftName="filter"
              value={stage}
              onChange={event => {
                setStage(event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">All stages</option>
              {[...OPEN_STAGES, 'Won', 'Lost'].map(s => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Select
              aria-label="Owner"
              iconLeftName="user"
              value={owner}
              onChange={event => {
                setOwner(event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">All owners</option>
              {REPS.map(rep => (
                <option key={rep.id} value={rep.id}>
                  {rep.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Territory"
              iconLeftName="map-location-dot"
              value={territory}
              onChange={event => {
                setTerritory(event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">All territories</option>
              {TERRITORIES.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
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
        bulkActions={() => (
          <Buttons mb="0">
            <Button
              size="small"
              onClick={() =>
                downloadCsv(
                  'tidewell-selected-deals.csv',
                  table.toCSV({ rows: 'selected' })
                )
              }
            >
              <Icon name="download" />
              <Span>Export</Span>
            </Button>
          </Buttons>
        )}
        loading={loading}
        empty={
          <EmptyState
            icon={<Icon name="handshake" />}
            title="No deals here yet"
            titleAs="h2"
            description="Add the first, or put the demo's back with Reset the data, under Demo data."
          >
            <EmptyState.Actions>
              <Button color="primary" onClick={() => setAddPressed(true)}>
                <Icon name="plus" />
                <Span>Add a deal</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        }
        noResults={
          <EmptyState
            icon={<Icon name="magnifying-glass" />}
            title="No deals match"
            titleAs="h2"
            description="Try a shorter search, or fewer filters."
          >
            <EmptyState.Actions>
              <Button onClick={clearFilters}>
                <Icon name="xmark" />
                <Span>Clear filters</Span>
              </Button>
              <Button color="primary" onClick={() => setAddPressed(true)}>
                <Icon name="plus" />
                <Span>Add a deal</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        }
        pageSizes={[10, 25, 50]}
        onPageSizeChange={setPageSize}
      />
      <Paragraph textSize="7" textColor="grey" mt="3">
        {open.length.toLocaleString('en-US')} open deals worth{' '}
        {money(open.reduce((sum, d) => sum + d.amount, 0))} as of{' '}
        {shortDay(TODAY)}.
      </Paragraph>
      <AddDeal
        open={adding}
        onClose={() => {
          setAddPressed(false);
          if (params.has('add'))
            setParams(p => (p.delete('add'), p), { replace: true });
        }}
        onAdded={revalidate}
      />
    </>
  );
}
