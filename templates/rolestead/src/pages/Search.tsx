import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Input,
  Modal,
  Paragraph,
  Radio,
  Radios,
  Section,
  Stack,
  StatusRegion,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import {
  ActiveFilters,
  FilterPanel,
  FiltersButton,
  useFilters,
  type Facet,
  type FilterValues,
  isActive,
  valueOf,
} from '../blocks/filter-panel';
import {
  ResultsBar,
  ResultsEmpty,
  ResultsPager,
  usePages,
} from '../blocks/results-bar';
import { SearchBar } from '../blocks/search-bar';
import { api } from '../api';
import { Tile } from '../composites/CompanyLogo';
import { JobCard } from '../composites/JobCard';
import {
  CATEGORIES,
  JOBS,
  LEVELS,
  PLACES,
  TYPES,
  companyById,
  yearly,
  type Job,
} from '../data/jobs';
import { alerts, useList, type Frequency } from '../stores';

const options = (values: readonly string[]) =>
  values.map(value => ({ value, label: value }));

const FACETS: Facet<Job>[] = [
  {
    id: 'place',
    kind: 'checks',
    title: 'Work place',
    options: options(PLACES),
    accessor: job => job.place,
  },
  {
    id: 'type',
    kind: 'checks',
    title: 'Job type',
    options: options(TYPES),
    accessor: job => job.type,
  },
  {
    id: 'pay',
    kind: 'range',
    title: 'Pay',
    min: 30,
    max: 160,
    step: 5,
    format: value =>
      value === 30 ? 'Any pay' : `$${String(value)}k a year or more`,
    formatValue: value => `$${String(value)}k`,
    marks: ['$30k', '$160k'],
    accessor: job => Math.round(yearly(job) / 1000),
  },
  {
    id: 'level',
    kind: 'checks',
    title: 'Experience',
    options: options(LEVELS),
    accessor: job => job.level,
  },
  {
    id: 'posted',
    kind: 'select',
    title: 'Posted',
    icon: 'calendar',
    defaultValue: 'any',
    options: [
      { value: 'any', label: 'Any time' },
      { value: '1', label: 'In the past day' },
      { value: '7', label: 'In the past week' },
    ],
    accessor: job =>
      job.posted <= 1
        ? ['any', '1', '7']
        : job.posted <= 7
          ? ['any', '7']
          : ['any'],
  },
  {
    id: 'category',
    kind: 'checks',
    title: 'Category',
    showFirst: 4,
    options: options(CATEGORIES.map(([, name]) => name)),
    accessor: job => job.category,
  },
];

const SORTS = [
  { value: 'relevant', label: 'Most relevant' },
  {
    value: 'newest',
    label: 'Newest',
    compare: (a: Job, b: Job) => a.posted - b.posted,
  },
  {
    value: 'pay',
    label: 'Highest pay',
    compare: (a: Job, b: Job) => yearly(b) - yearly(a),
  },
];

const searchable = (job: Job) =>
  [
    job.title,
    companyById(job.company)?.name,
    job.category,
    job.type,
    job.place,
  ].join(' ');

/** Whether a job is in a town, or anywhere when the box is empty or says so. */
const inTown = (job: Job, where: string) => {
  const town = where.trim().toLowerCase();
  if (!town || town === 'anywhere') return true;
  if (town === 'remote') return job.place === 'Remote';
  return job.where.toLowerCase().includes(town) || job.place === 'Remote';
};

const FREQUENCIES: [Frequency, string][] = [
  ['Daily', 'Every day, when there is something new'],
  ['Weekly', 'Once a week, on Monday'],
  ['Never', 'Never: just keep the search'],
];

/** The filters an address carries, or none. The panel checks each value. */
function filtersIn(params: URLSearchParams): FilterValues {
  const category = params.get('category');
  if (category) return { category: [category] };
  try {
    const held: unknown = JSON.parse(params.get('filters') ?? '{}');
    return held && typeof held === 'object' && !Array.isArray(held)
      ? (held as FilterValues)
      : {};
  } catch {
    return {};
  }
}

/**
 * The filters in force, spelled one way whatever order they were set in, so
 * the same search has the same address.
 */
const inForce = (values: FilterValues): FilterValues =>
  Object.fromEntries(
    FACETS.filter(facet => isActive(facet, values)).map(facet => [
      facet.id,
      valueOf(facet, values),
    ])
  );

/** How a search or a filter set on the page itself marks its address. */
const FROM_PAGE = { fromPage: true };
/** And how a cleared one does, which moves focus to the heading. */
const CLEARED = { cleared: true };

/**
 * The search page. A link to a search, or the way back to one, starts the
 * page over from its address, while a search run on the page keeps the
 * filters that are set.
 */
export function Search() {
  const { key, state } = useLocation();
  const type = useNavigationType();
  const [seen, setSeen] = useState(key);
  const [board, setBoard] = useState(0);
  if (key !== seen) {
    setSeen(key);
    const fromPage = (state as { fromPage?: boolean } | null)?.fromPage;
    if (!fromPage || type === 'POP') setBoard(board + 1);
  }
  const cleared = (state as { cleared?: boolean } | null)?.cleared;
  return <Board key={board} cleared={!!cleared && type !== 'POP'} />;
}

/** What saving a search last did. A new `id` has it read out again. */
interface Note {
  id: string;
  text: string;
}
const noteText = (note: Note) => note.text;

/** The band of fields, the filters, and the jobs that match. */
function Board({ cleared }: { cleared: boolean }) {
  // Clearing starts the page over without the button that did it.
  useEffect(() => {
    if (cleared) document.getElementById('jobs')?.focus();
  }, [cleared]);
  const [params, setParams] = useSearchParams();
  const user = useSession()?.user;
  const saved = useList(alerts);
  const [what, setWhat] = useState(params.get('what') ?? '');
  const [where, setWhere] = useState(params.get('where') ?? '');
  const town = params.get('where') ?? '';
  const items = useMemo(() => JOBS.filter(job => inTown(job, town)), [town]);
  const filters = useFilters({
    items,
    facets: FACETS,
    initialValues: filtersIn(params),
    search: searchable,
    initialQuery: params.get('what') ?? '',
    sorts: SORTS,
  });
  const pages = usePages(filters.results, 6);
  const [sheet, setSheet] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertName, setAlertName] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('Daily');
  const [notes, setNotes] = useState<Note[]>([]);
  const say = (text: string) => setNotes([{ id: String(Date.now()), text }]);

  // The address opens the page as it was left, on its sort and its page.
  const [started, setStarted] = useState(false);
  if (!started) {
    setStarted(true);
    const sort = params.get('sort');
    if (SORTS.some(({ value }) => value === sort)) filters.setSort(sort!);
    const page = Number(params.get('page'));
    if (Number.isInteger(page) && page > 1) pages.setPage(page);
  }

  const query = filters.query.trim();
  /** A search's address, with the filters that are set. */
  const searchFor = (text: string, place: string) => {
    const search = new URLSearchParams();
    if (text) search.set('what', text);
    if (place) search.set('where', place);
    if (filters.active.length > 0) {
      search.set('filters', JSON.stringify(inForce(filters.values)));
    }
    return search;
  };
  const withSort = (search: URLSearchParams) => {
    if (filters.sort !== SORTS[0].value) search.set('sort', filters.sort);
    return search;
  };
  const runSearch = (values: Record<string, string>) => {
    setParams(withSort(searchFor(values.what.trim(), values.where)), {
      state: FROM_PAGE,
    });
    filters.setQuery(values.what);
  };
  const now = withSort(searchFor(query, town));
  if (pages.page > 1) now.set('page', String(pages.page));
  const address = now.toString();
  // What is set goes in the address, so the way back from a job finds it.
  // It waits for a pause, since browsers limit how often an address changes.
  useEffect(() => {
    if (address === params.toString()) return;
    const timer = setTimeout(() => {
      setParams(address, {
        replace: true,
        state: FROM_PAGE,
        preventScrollReset: true,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [address, params, setParams]);

  const context = [
    query && `for ${query}`,
    town && town.toLowerCase() !== 'anywhere' && `near ${town}`,
  ]
    .filter(Boolean)
    .join(' ');
  const summary = [query || 'Any job', town || 'Anywhere'].join(' · ');
  const detail = filters.active.map(filter => filter.label).join(' · ');

  const openAlert = () => {
    setAlertName(query ? `${query} jobs` : 'New jobs');
    setAlertOpen(true);
  };
  const saveAlert = async () => {
    const name = alertName.trim() || 'New jobs';
    const address = user?.email ?? 'you@example.com';
    const href = `/jobs?${searchFor(query, town).toString()}`;
    // One alert to a search, so saving it again changes its name and pace.
    const others = saved.filter(alert => alert.href !== href);
    const done = others.length < saved.length ? 'Updated' : 'Saved';
    alerts.set([
      ...others,
      {
        id: `alert-${String(Date.now())}`,
        name,
        query: [summary, detail].filter(Boolean).join(' · '),
        href,
        frequency,
        on: frequency !== 'Never',
        news: 0,
      },
    ]);
    setAlertOpen(false);
    say(`${done} “${name}”. It is on your Saved page.`);
    // The search is kept either way, so a failed email costs only the email.
    if (frequency === 'Never') return;
    await api
      .saveAlert({
        to: address,
        subject: `Your Rolestead alert: ${name}`,
        text: `We will email you ${frequency === 'Weekly' ? 'on Mondays' : 'each day'} when there are new jobs for ${summary}.`,
        link: '/saved',
      })
      .catch(() =>
        say(`${done} “${name}”, but the email about it didn't send.`)
      );
  };

  const alertBox = (
    <Box
      bgColor="primary"
      backgroundColorShade="soft"
      shadow="shadowless"
      mb="0"
    >
      <Flex alignItems="center" flexWrap="wrap" gap="2">
        <Tile name="bell" solid />
        <Paragraph flexGrow="1">
          <Strong display="block">
            Get new {query || 'jobs'} {query ? 'jobs' : ''}
            {town ? ` near ${town}` : ''}
          </Strong>
          One email a day when there is something new. Stop any time.
        </Paragraph>
        <Button onClick={openAlert}>
          <Icon name="bell" />
          <span>Turn on alerts</span>
        </Button>
      </Flex>
    </Box>
  );

  return (
    <>
      <Section bgColor="scheme-main-bis" py="4">
        <Container>
          <Title as="h1" id="jobs" tabIndex={-1} visibility="sr-only">
            Find jobs
          </Title>
          <SearchBar
            label="Search jobs"
            onSearch={runSearch}
            summary={[summary, detail || 'No filters']}
            fields={[
              {
                id: 'what',
                label: 'What',
                icon: 'magnifying-glass',
                placeholder: 'Job title, skill or company',
                value: what,
                onChange: setWhat,
                grow: 2,
              },
              {
                id: 'where',
                label: 'Where',
                icon: 'location-dot',
                placeholder: 'Town, or anywhere',
                value: where,
                onChange: setWhere,
                suggestions: [
                  'Sablewater',
                  'Brackenport',
                  'Fennick Hollow',
                  'Remote',
                ],
              },
            ]}
          />
        </Container>
      </Section>
      <Section>
        <Container>
          <Columns gap="6">
            <Column size="one-quarter" displayTouch="none">
              <FilterPanel
                facets={filters.facets}
                values={filters.values}
                onChange={filters.setValues}
                open={sheet}
                onOpenChange={setSheet}
                showLabel={`Show ${String(filters.results.length)} jobs`}
              />
            </Column>
            <Column>
              <Stack gap="2">
                <ResultsBar
                  count={filters.results.length}
                  noun={['job', 'jobs']}
                  context={context}
                  sort={{
                    options: SORTS,
                    value: filters.sort,
                    onChange: filters.setSort,
                  }}
                  filters={
                    <FiltersButton
                      displayDesktop="none"
                      count={filters.active.length}
                      onClick={() => setSheet(true)}
                    />
                  }
                  actions={
                    <Button color="primary" isOutlined onClick={openAlert}>
                      <Icon name="bell" />
                      <span>Save search</span>
                    </Button>
                  }
                />
                <ActiveFilters
                  facets={filters.facets}
                  values={filters.values}
                  onChange={filters.setValues}
                />
                {notes.map(note => (
                  <Paragraph
                    key="note"
                    textColor="success"
                    colorShade="on-scheme"
                  >
                    <Icon name="circle-check" /> {note.text}
                  </Paragraph>
                ))}
                <StatusRegion items={notes} describe={noteText} />
                {filters.results.length === 0 ? (
                  <>
                    <ResultsEmpty
                      title="No jobs match all of that"
                      description="Nothing on the board fits every filter this week. Clear them, or let us tell you when one comes up."
                      onClear={() => setParams({}, { state: CLEARED })}
                      clearLabel="Clear search and filters"
                    >
                      <Button onClick={openAlert}>
                        <Icon name="bell" />
                        <span>Alert me when one is posted</span>
                      </Button>
                    </ResultsEmpty>
                    <Title as="h2" textSize="5" mb="0">
                      Newest on the board
                    </Title>
                    <Grid isFixed fixedCols={1} fixedColsTablet={2}>
                      {[...JOBS]
                        .sort((a, b) => a.posted - b.posted)
                        .slice(0, 2)
                        .map(job => (
                          <Cell key={job.id}>
                            <JobCard job={job} compact />
                          </Cell>
                        ))}
                    </Grid>
                  </>
                ) : (
                  <>
                    {pages.items.slice(0, 3).map(job => (
                      <JobCard key={job.id} job={job} headingLevel="h2" />
                    ))}
                    {pages.page === 1 && alertBox}
                    {pages.items.slice(3).map(job => (
                      <JobCard key={job.id} job={job} headingLevel="h2" />
                    ))}
                    <ResultsPager
                      page={pages.page}
                      pages={pages.pages}
                      onPageChange={pages.setPage}
                      label="Pages of jobs"
                    />
                  </>
                )}
              </Stack>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Modal
        type="card"
        portal
        active={alertOpen}
        onClose={() => setAlertOpen(false)}
        modalCardTitle="Save this search"
        modalCardFoot={
          <Flex justifyContent="flex-end" gap="1" flexGrow="1">
            <Button onClick={() => setAlertOpen(false)}>Cancel</Button>
            <Button color="primary" onClick={() => void saveAlert()}>
              <Icon name="bell" />
              <span>Save and turn on alerts</span>
            </Button>
          </Flex>
        }
      >
        <Stack gap="2.5">
          <Box bgColor="scheme-main-bis" shadow="shadowless" mb="0">
            <Strong display="block">{summary}</Strong>
            <Paragraph textSize="7" textColor="grey">
              {detail || 'No filters'}
            </Paragraph>
          </Box>
          <Input
            label="Name it"
            value={alertName}
            onChange={event => setAlertName(event.target.value)}
          />
          <Radios
            as="fieldset"
            label="Email me"
            name="frequency"
            value={frequency}
            onChange={value => setFrequency(value as Frequency)}
          >
            <Stack gap="1">
              {FREQUENCIES.map(([value, label]) => (
                <Radio key={value} value={value}>
                  {label}
                </Radio>
              ))}
            </Stack>
          </Radios>
          <Input
            label="Send alerts to"
            iconLeftName="envelope"
            readOnly
            value={user?.email ?? 'Sign in to choose an address'}
            message="In this demo, the email lands in the page viewer's inbox."
          />
        </Stack>
      </Modal>
    </>
  );
}
