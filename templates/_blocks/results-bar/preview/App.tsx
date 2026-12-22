import { useRef, useState } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Input,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ResultsBar,
  ResultsEmpty,
  ResultsPager,
  usePages,
} from './blocks/results-bar';

const JOBS = [
  'Senior product designer',
  'Product designer',
  'Brand designer',
  'Design systems lead',
  'Interior designer',
  'UX researcher',
  'Motion designer',
  'Content designer',
  'Design manager',
  'Packaging designer',
  'Service designer',
];

const SORTS = [
  { value: 'relevant', label: 'Most relevant' },
  { value: 'name', label: 'By name' },
];

const VIEWS = [
  { value: 'list', label: 'List', icon: 'list' },
  { value: 'grid', label: 'Grid', icon: 'table-cells-large' },
];

// A list with its line, its pager and, once the search matches nothing, its
// empty state.
function Jobs() {
  const [query, setQuery] = useState('designer');
  const searchRef = useRef<HTMLInputElement>(null);
  const [sort, setSort] = useState('relevant');
  const [view, setView] = useState('list');
  const found = JOBS.filter(job =>
    job.toLowerCase().includes(query.trim().toLowerCase())
  );
  const sorted = sort === 'name' ? [...found].sort() : found;
  const { page, setPage, pages, items } = usePages(sorted, 4);
  return (
    <>
      <Input
        ref={searchRef}
        type="search"
        aria-label="Search jobs"
        iconLeftName="magnifying-glass"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      <ResultsBar
        count={found.length}
        noun={['job', 'jobs']}
        context={query.trim() ? `for ${query.trim()}` : undefined}
        sort={{ value: sort, options: SORTS, onChange: setSort }}
        views={{ value: view, options: VIEWS, onChange: setView }}
        actions={
          <Button color="primary" isOutlined>
            <Icon name="bell" />
            <Span>Save search</Span>
          </Button>
        }
      />
      {found.length === 0 ? (
        <ResultsEmpty
          boxed
          title={`No jobs match "${query.trim()}"`}
          description="Check the spelling, or try a wider word such as designer."
          clearLabel="Clear search"
          onClear={() => {
            setQuery('');
            searchRef.current?.focus();
          }}
        />
      ) : (
        <Columns isMultiline mt="3">
          {items.map(job => (
            <Column key={job} size={view === 'grid' ? 'half' : 'full'}>
              <Box>
                <Strong>{job}</Strong>
              </Box>
            </Column>
          ))}
        </Columns>
      )}
      <ResultsPager page={page} pages={pages} onPageChange={setPage} />
    </>
  );
}

// The block on its own: the counted line with a sort, views and an action,
// then the "Showing n of m" line a filtered grid takes.
export default function App() {
  return (
    <>
      <Section>
        <Container>
          <Title as="h1" textSize="4">
            Results bar
          </Title>
          <Jobs />
        </Container>
      </Section>
      <Section>
        <Container>
          <Title as="h2" textSize="5">
            Over a filtered grid
          </Title>
          <ResultsBar count={2} total={8} noun="projects" context="in motion" />
        </Container>
      </Section>
    </>
  );
}
