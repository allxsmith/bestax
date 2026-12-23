import { useRef } from 'react';
import {
  Block,
  Box,
  Container,
  Section,
  Select,
} from '@allxsmith/bestax-bulma';
import { FilterPanel, useFilters, type Facet } from '../blocks/filter-panel';
import { ResultsBar, ResultsEmpty } from '../blocks/results-bar';
import { WorkGrid } from '../blocks/work-grid';
import { PageBand } from '../composites/PageBand';
import { ProjectCard } from '../composites/ProjectCard';
import { useTitle } from '../composites/useTitle';
import { KINDS, PROJECTS, type Kind, type Project } from '../content';

const FACETS: Facet<Project>[] = [
  {
    id: 'kind',
    kind: 'segmented',
    title: 'Kind',
    accessor: project => project.kind,
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All' },
      ...(Object.keys(KINDS) as Kind[]).map(kind => ({
        value: kind,
        label: KINDS[kind].many,
      })),
    ],
  },
];

/** Every project: narrow them by kind or by a word, and put them in order. */
export function Projects() {
  useTitle('Projects');
  const barRef = useRef<HTMLDivElement>(null);
  const filters = useFilters({
    items: PROJECTS,
    facets: FACETS,
    search: project =>
      [project.slug, project.line, project.language, ...project.tags].join(' '),
    sorts: [
      {
        value: 'stars',
        label: 'Most stars',
        compare: (a, b) => b.stars - a.stars,
      },
      {
        value: 'newest',
        label: 'Newest first',
        compare: (a, b) => b.since - a.since,
      },
      {
        value: 'name',
        label: 'By name',
        compare: (a, b) => a.slug.localeCompare(b.slug),
      },
    ],
  });
  // The button goes with the empty state, so focus moves to the search box.
  const clear = () => {
    filters.clearAll();
    barRef.current
      ?.querySelector<HTMLInputElement>('input[type="search"]')
      ?.focus();
  };
  return (
    <>
      <PageBand
        icon="folder-open"
        path="~/projects"
        title="Projects"
        text="Open source I started or look after: command-line tools, build tooling and editor extensions."
      />
      <Section>
        <Container>
          <div ref={barRef}>
            <FilterPanel
              layout="bar"
              title="Filter the projects"
              inline={['kind']}
              facets={filters.facets}
              values={filters.values}
              onChange={filters.setValues}
              search={{
                label: 'Search projects',
                value: filters.query,
                onChange: filters.setQuery,
              }}
              end={
                <Select
                  aria-label="Sort"
                  value={filters.sort}
                  onChange={event => filters.setSort(event.target.value)}
                >
                  <option value="stars">Most stars</option>
                  <option value="newest">Newest first</option>
                  <option value="name">By name</option>
                </Select>
              }
            />
          </div>
          <Block my="5">
            <ResultsBar
              count={filters.results.length}
              total={filters.total}
              noun={['project', 'projects']}
            />
          </Block>
          {filters.results.length > 0 ? (
            <WorkGrid
              columns={3}
              items={filters.results}
              itemKey={project => project.slug}
            >
              {project => <ProjectCard project={project} headingLevel="h2" />}
            </WorkGrid>
          ) : (
            <Box>
              <ResultsEmpty
                title={
                  filters.query
                    ? `No projects match “${filters.query}”`
                    : 'No projects match'
                }
                description={`Try another word, or clear the search to see all ${PROJECTS.length} projects.`}
                onClear={clear}
                clearLabel="Clear search"
              />
            </Box>
          )}
        </Container>
      </Section>
    </>
  );
}
