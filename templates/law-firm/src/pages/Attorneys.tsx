import { Block, Container, Section } from '@allxsmith/bestax-bulma';
import {
  ActiveFilters,
  FilterPanel,
  useFilters,
  type Facet,
} from '../blocks/filter-panel';
import { ResultsBar, ResultsEmpty } from '../blocks/results-bar';
import { AttorneyGrid } from '../composites/AttorneyGrid';
import { CallButton } from '../composites/ConsultButton';
import { ConsultCta } from '../composites/ConsultCta';
import { PageBand } from '../composites/PageBand';
import { AREAS, ATTORNEYS, OFFICES, type Attorney } from '../content';

const FACETS: Facet<Attorney>[] = [
  {
    id: 'area',
    title: 'Practice area',
    kind: 'select',
    icon: 'scale-balanced',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All practice areas' },
      ...AREAS.map(area => ({ value: area.slug, label: area.short })),
    ],
    accessor: person => person.areas,
  },
  {
    id: 'office',
    title: 'Office',
    kind: 'select',
    icon: 'location-dot',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All offices' },
      ...OFFICES.map(({ name }) => ({ value: name, label: name })),
    ],
    accessor: person => person.office,
  },
];

/** Every attorney, searched by name and narrowed by practice area and office. */
export function Attorneys() {
  const filters = useFilters({
    items: ATTORNEYS,
    facets: FACETS,
    search: person => person.name,
  });
  const { results, facets, values, setValues, query, setQuery } = filters;
  // The button goes with the empty state, so focus moves to the search box.
  const clear = () => {
    filters.clearAll();
    document
      .querySelector<HTMLInputElement>('#attorney-filters input[type="search"]')
      ?.focus();
  };
  return (
    <>
      <PageBand
        crumbs={[{ label: 'Attorneys' }]}
        eyebrow="Our people"
        title="Our attorneys"
        lead="Twelve attorneys across three offices. Search by name, or narrow the list by practice area and office."
      />
      <Section>
        <Container>
          <Block id="attorney-filters" mb="4">
            <FilterPanel
              layout="bar"
              title="Filter the attorneys"
              inline={['area', 'office']}
              moreLabel="All filters"
              facets={facets}
              values={values}
              onChange={setValues}
              showLabel={`Show ${results.length}`}
              search={{
                value: query,
                onChange: setQuery,
                label: 'Search attorneys by name',
                placeholder: 'Search by name',
              }}
            />
          </Block>
          <ActiveFilters facets={facets} values={values} onChange={setValues} />
          <Block mb="4">
            <ResultsBar
              count={results.length}
              total={ATTORNEYS.length}
              noun={['attorney', 'attorneys']}
            />
          </Block>
          {results.length > 0 ? (
            <AttorneyGrid people={results} />
          ) : (
            <ResultsEmpty
              boxed
              icon="user-slash"
              title="No attorneys match"
              description="Clear the filters, or call and we’ll find the right person."
              onClear={clear}
            >
              <CallButton />
            </ResultsEmpty>
          )}
        </Container>
      </Section>
      <ConsultCta />
    </>
  );
}
