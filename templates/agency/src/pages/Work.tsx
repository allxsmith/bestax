import { useSearchParams } from 'react-router';
import { Block, Container, Section } from '@allxsmith/bestax-bulma';
import {
  countFacets,
  filterItems,
  FilterPanel,
  type Facet,
  type FilterValues,
} from '../blocks/filter-panel';
import { ResultsBar } from '../blocks/results-bar';
import { WorkGrid } from '../blocks/work-grid';
import { ProjectCard } from '../composites/ProjectCard';
import { ProjectCta } from '../composites/ProjectCta';
import { Eyebrow, Lead, PageTitle } from '../composites/Type';
import {
  KIND_LABEL,
  PROJECTS,
  STUDIO,
  type Kind,
  type Project,
} from '../content';

const KINDS = Object.keys(KIND_LABEL) as Kind[];

/** The page's one filter: a project's kinds of work, as segments with counts. */
const FACETS: Facet<Project>[] = [
  {
    id: 'kind',
    title: 'Kind of work',
    kind: 'segmented',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All' },
      ...KINDS.map(kind => ({ value: kind, label: KIND_LABEL[kind] })),
    ],
    accessor: project => project.kinds,
  },
];

/**
 * Every project, narrowed by kind of work. The kind lives in the address
 * (`/work?kind=Brand`), so a filtered list can be linked to and the back
 * button undoes a pick. A kind the address names that the studio doesn't do
 * counts as not set.
 */
export function Work() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('kind');
  const kind = KINDS.find(value => value === asked);
  const values: FilterValues = { kind: kind ?? 'all' };
  const shown = filterItems(PROJECTS, FACETS, values);
  const pick = (next: FilterValues) =>
    setParams(next.kind === 'all' ? {} : { kind: String(next.kind) }, {
      preventScrollReset: true,
    });
  return (
    <>
      <Section pb="4">
        <Container>
          <Eyebrow>Work</Eyebrow>
          <PageTitle>Projects we’ve shipped, 2022 to now</PageTitle>
          <Lead mt="4">
            Brands, apps, sites and films for teams in {STUDIO.city} and well
            beyond. Pick a kind of work to narrow the list.
          </Lead>
          <Block mt="5" mb="0">
            <FilterPanel
              layout="bar"
              title="Filter the projects"
              inline={['kind']}
              facets={countFacets(PROJECTS, FACETS, values)}
              values={values}
              onChange={pick}
            />
          </Block>
        </Container>
      </Section>
      <Section pt="4">
        <Container>
          <Block mb="5">
            <ResultsBar
              count={shown.length}
              total={PROJECTS.length}
              noun={['project', 'projects']}
              context={kind && `in ${KIND_LABEL[kind].toLowerCase()}`}
            />
          </Block>
          <WorkGrid items={shown} itemKey={project => project.slug}>
            {project => <ProjectCard project={project} />}
          </WorkGrid>
        </Container>
      </Section>
      <ProjectCta />
    </>
  );
}
