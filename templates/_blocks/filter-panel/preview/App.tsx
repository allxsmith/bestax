import { useState } from 'react';
import {
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Paragraph,
  Section,
  Select,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import {
  ActiveFilters,
  FilterPanel,
  FiltersButton,
  useFilters,
  type Facet,
  type FilterValues,
} from './blocks/filter-panel';

interface Job {
  title: string;
  company: string;
  place: 'remote' | 'hybrid' | 'onsite';
  type: 'full' | 'part' | 'contract';
  level: 'entry' | 'mid' | 'senior' | 'lead';
  team: string;
  pay: number;
  visa: boolean;
}

const JOBS: Job[] = [
  [
    'Senior product designer',
    'Brightkiln',
    'hybrid',
    'full',
    'senior',
    'design',
    112,
    true,
  ],
  [
    'Product designer',
    'Gannet & Vale',
    'hybrid',
    'full',
    'mid',
    'design',
    88,
    false,
  ],
  [
    'Brand designer',
    'Fenlight Solar',
    'onsite',
    'full',
    'mid',
    'design',
    86,
    false,
  ],
  [
    'Design systems lead',
    'Tallyrook',
    'onsite',
    'full',
    'lead',
    'design',
    140,
    true,
  ],
  [
    'UX researcher',
    'Glimmerstack',
    'remote',
    'full',
    'mid',
    'research',
    104,
    true,
  ],
  [
    'Frontend engineer',
    'Glimmerstack',
    'remote',
    'full',
    'senior',
    'engineering',
    128,
    true,
  ],
  [
    'Support specialist',
    'Otterline Freight',
    'onsite',
    'part',
    'entry',
    'support',
    42,
    false,
  ],
  [
    'Data analyst',
    'Wrenmoor Health',
    'hybrid',
    'contract',
    'mid',
    'data',
    74,
    false,
  ],
  [
    'Content writer',
    'Kettlebay Learning',
    'remote',
    'part',
    'entry',
    'marketing',
    38,
    false,
  ],
  [
    'Marketing manager',
    'Saltgrove Kitchens',
    'hybrid',
    'full',
    'senior',
    'marketing',
    96,
    false,
  ],
  [
    'Platform engineer',
    'Tallyrook',
    'remote',
    'contract',
    'lead',
    'engineering',
    150,
    true,
  ],
  [
    'Sales associate',
    'Brackenport Ferries',
    'onsite',
    'full',
    'entry',
    'sales',
    46,
    false,
  ],
].map(([title, company, place, type, level, team, pay, visa]) => ({
  title,
  company,
  place,
  type,
  level,
  team,
  pay,
  visa,
})) as Job[];

const k = (value: number) => `$${value}k`;

const JOB_FACETS: Facet<Job>[] = [
  {
    id: 'place',
    kind: 'checks',
    title: 'Work place',
    accessor: job => job.place,
    options: [
      { value: 'remote', label: 'Remote' },
      { value: 'hybrid', label: 'Hybrid' },
      { value: 'onsite', label: 'On site' },
    ],
  },
  {
    id: 'pay',
    kind: 'range',
    title: 'Pay',
    accessor: job => job.pay,
    min: 30,
    max: 160,
    step: 10,
    format: value => `${k(value as number)} a year or more`,
    marks: ['$30k', '$160k'],
  },
  {
    id: 'level',
    kind: 'radios',
    title: 'Experience',
    accessor: job => job.level,
    defaultValue: 'any',
    options: [
      { value: 'any', label: 'Any level' },
      { value: 'entry', label: 'Entry level' },
      { value: 'mid', label: 'Mid level' },
      { value: 'senior', label: 'Senior' },
      { value: 'lead', label: 'Lead' },
    ],
  },
  {
    id: 'type',
    kind: 'select',
    title: 'Job type',
    icon: 'briefcase',
    accessor: job => job.type,
    defaultValue: 'any',
    options: [
      { value: 'any', label: 'Any type' },
      { value: 'full', label: 'Full time' },
      { value: 'part', label: 'Part time' },
      { value: 'contract', label: 'Contract' },
    ],
  },
  {
    id: 'visa',
    kind: 'switch',
    title: 'Visa',
    label: 'Sponsors a visa',
    help: 'Only jobs whose employer says it will sponsor one.',
    accessor: job => job.visa,
  },
  {
    id: 'team',
    kind: 'checks',
    title: 'Category',
    accessor: job => job.team,
    showFirst: 3,
    options: [
      { value: 'design', label: 'Design and creative' },
      { value: 'engineering', label: 'Engineering and IT' },
      { value: 'marketing', label: 'Sales and marketing' },
      { value: 'research', label: 'Research' },
      { value: 'data', label: 'Data' },
      { value: 'support', label: 'Support' },
      { value: 'sales', label: 'Retail' },
    ],
  },
];

interface Home {
  street: string;
  deal: 'sale' | 'rent';
  kind: 'house' | 'condo' | 'townhouse';
  beds: number;
  price: number;
  garden: boolean;
  listed: number;
}

const HOMES: Home[] = [
  ['14 Tidemark Lane', 'sale', 'house', 3, 649, true, 3],
  ['7 Kilnworks Row', 'sale', 'townhouse', 2, 489, false, 1],
  ['3 Bramble Close', 'sale', 'house', 3, 559, true, 12],
  ['19 Millrace Lane', 'sale', 'townhouse', 3, 612, true, 20],
  ['88 Harbor Street', 'sale', 'house', 4, 735, true, 40],
  ['210 Quay Street', 'sale', 'condo', 2, 412, false, 6],
  ['5 Orchard Hill', 'rent', 'condo', 1, 180, false, 2],
  ['31 Lantern Quay', 'rent', 'townhouse', 2, 260, true, 9],
].map(([street, deal, kind, beds, price, garden, listed]) => ({
  street,
  deal,
  kind,
  beds,
  price,
  garden,
  listed,
})) as Home[];

const HOME_FACETS: Facet<Home>[] = [
  {
    id: 'deal',
    kind: 'segmented',
    title: 'Buy or rent',
    accessor: home => home.deal,
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All' },
      { value: 'sale', label: 'For sale' },
      { value: 'rent', label: 'For rent' },
    ],
  },
  {
    id: 'price',
    kind: 'range',
    title: 'Price',
    accessor: home => home.price,
    min: 100,
    max: 800,
    step: 50,
    range: true,
    openEnded: true,
    formatValue: k,
    format: value => {
      const [low, high] = value as [number, number];
      return high >= 800 ? `${k(low)} or more` : `${k(low)} to ${k(high)}`;
    },
    marks: ['$100k', '$800k+'],
  },
  {
    id: 'beds',
    kind: 'segmented',
    title: 'Bedrooms',
    accessor: home => ['1', '2', '3', '4'].filter(n => home.beds >= Number(n)),
    defaultValue: 'any',
    options: [
      { value: 'any', label: 'Any' },
      { value: '1', label: '1+' },
      { value: '2', label: '2+' },
      { value: '3', label: '3+' },
      { value: '4', label: '4+' },
    ],
  },
  {
    id: 'kind',
    kind: 'cards',
    title: 'Home type',
    accessor: home => home.kind,
    options: [
      { value: 'house', label: 'House', icon: 'house' },
      { value: 'condo', label: 'Condo', icon: 'building' },
      { value: 'townhouse', label: 'Townhouse', icon: 'house-chimney' },
    ],
  },
  {
    id: 'garden',
    kind: 'switch',
    title: 'Outside',
    label: 'Only homes with a garden',
    accessor: home => home.garden,
  },
];

// A column of filters beside a list. Below a desktop the column is gone and
// the Filters button over the list opens the same facets in a sheet.
function Jobs() {
  const [open, setOpen] = useState(false);
  const filters = useFilters({
    items: JOBS,
    facets: JOB_FACETS,
    initialValues: { place: ['hybrid', 'onsite'] },
  });
  const count = filters.results.length;
  return (
    <Columns isDesktop>
      <Column size="one-quarter" displayTouch="none">
        <FilterPanel
          facets={filters.facets}
          values={filters.values}
          onChange={filters.setValues}
          open={open}
          onOpenChange={setOpen}
          showLabel={`Show ${count} ${count === 1 ? 'job' : 'jobs'}`}
        />
      </Column>
      <Column>
        <Flex alignItems="center" justifyContent="space-between" mb="3">
          <Paragraph role="status">
            <Strong>{count}</Strong> of {filters.total} jobs
          </Paragraph>
          <FiltersButton
            displayDesktop="none"
            count={filters.active.length}
            onClick={() => setOpen(true)}
          />
        </Flex>
        <ActiveFilters
          facets={filters.facets}
          values={filters.values}
          onChange={filters.setValues}
        />
        {filters.results.map(job => (
          <Box key={job.title} mt="3" mb="0">
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              <Paragraph>
                <Strong>{job.title}</Strong>
                <br />
                {job.company}
              </Paragraph>
              <PaleTag color="success">{k(job.pay)}</PaleTag>
            </Flex>
          </Box>
        ))}
      </Column>
    </Columns>
  );
}

// The homes' values from `?homes=`, as a page that keeps its filters in its
// address reads them. Whatever it holds goes to the hook unchecked, which
// takes a value no facet offers as not set.
function fromAddress(): FilterValues {
  try {
    const held = new URLSearchParams(window.location.search).get('homes');
    return held ? (JSON.parse(held) as FilterValues) : {};
  } catch {
    return {};
  }
}

// A bar over a grid: one facet as segments with counts, two that open under
// their buttons, all but the segments behind More filters, and a search and
// a sort at the far end.
function Homes() {
  const filters = useFilters({
    items: HOMES,
    facets: HOME_FACETS,
    initialValues: fromAddress(),
    search: home => home.street,
    sorts: [
      {
        value: 'newest',
        label: 'Newest first',
        compare: (a, b) => a.listed - b.listed,
      },
      {
        value: 'price',
        label: 'Lowest price',
        compare: (a, b) => a.price - b.price,
      },
    ],
  });
  return (
    <>
      <FilterPanel
        layout="bar"
        title="Filter the homes"
        inline={['deal', 'price', 'beds']}
        asButton={['beds']}
        facets={filters.facets}
        values={filters.values}
        onChange={filters.setValues}
        showLabel={`Show ${filters.results.length} of ${filters.total}`}
        search={{
          label: 'Search by street',
          value: filters.query,
          onChange: filters.setQuery,
        }}
        end={
          <Select
            aria-label="Sort"
            value={filters.sort}
            onChange={event => filters.setSort(event.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="price">Lowest price</option>
          </Select>
        }
      />
      <Paragraph role="status" textSize="7" textColor="grey" my="4">
        Showing {filters.results.length} of {filters.total} homes
      </Paragraph>
      <Columns isMultiline>
        {filters.results.map(home => (
          <Column key={home.street} size="one-quarter">
            <Box>
              <Strong>{k(home.price)}</Strong>
              <br />
              {home.street}
            </Box>
          </Column>
        ))}
      </Columns>
    </>
  );
}

// The block on its own, both ways round.
export default function App() {
  return (
    <>
      <Section>
        <Container>
          <Title as="h1" textSize="4">
            Filter panel
          </Title>
          <Title as="h2" textSize="5">
            A column beside the results
          </Title>
          <Jobs />
        </Container>
      </Section>
      <Section>
        <Container>
          <Title as="h2" textSize="5">
            A bar over them
          </Title>
          <Homes />
        </Container>
      </Section>
    </>
  );
}
