import { useSearchParams } from 'react-router';
import {
  Block,
  Column,
  Columns,
  Container,
  Section,
} from '@allxsmith/bestax-bulma';
import {
  FilterPanel,
  countFacets,
  filterItems,
  type Facet,
  type FilterValues,
} from '../blocks/filter-panel';
import { ResultsBar, ResultsEmpty } from '../blocks/results-bar';
import { ConsultCta } from '../composites/ConsultCta';
import { InsightCard } from '../composites/InsightCard';
import { PageBand } from '../composites/PageBand';
import { AREAS, INSIGHTS, type Insight } from '../content';

/** The page's one filter: the practice area an article comes from. */
const FACETS: Facet<Insight>[] = [
  {
    id: 'area',
    title: 'Practice area',
    kind: 'segmented',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All' },
      ...AREAS.map(area => ({ value: area.slug, label: area.short })),
    ],
    accessor: insight => insight.area,
  },
];

/**
 * Every article, the newest large. The area lives in the address
 * (`/insights?area=family`), so a narrowed list can be linked to and the
 * back button undoes a pick. An area the firm doesn't have counts as not set.
 */
export function Insights() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('area');
  const area = AREAS.find(item => item.slug === asked);
  const values: FilterValues = { area: area?.slug ?? 'all' };
  const shown = filterItems(INSIGHTS, FACETS, values);
  const [first, ...rest] = shown;
  const pick = (next: FilterValues) =>
    setParams(next.area === 'all' ? {} : { area: String(next.area) }, {
      preventScrollReset: true,
    });
  return (
    <>
      <PageBand
        crumbs={[{ label: 'Insights' }]}
        eyebrow="Insights"
        title="Plain-language notes from our attorneys"
        lead="Checklists and short guides about working with a lawyer. Written for this demo, and not legal advice."
      />
      <Section>
        <Container>
          <Block mb="4">
            <FilterPanel
              layout="bar"
              title="Filter the insights"
              inline={['area']}
              facets={countFacets(INSIGHTS, FACETS, values)}
              values={values}
              onChange={pick}
            />
          </Block>
          <Block mb="4">
            <ResultsBar
              count={shown.length}
              total={INSIGHTS.length}
              noun={['article', 'articles']}
            />
          </Block>
          {!first && (
            <ResultsEmpty
              boxed
              icon="newspaper"
              title="No articles here yet"
              description="Pick another practice area, or All to see every article."
            />
          )}
          <Columns isMultiline>
            {first && (
              <Column size="full">
                <InsightCard insight={first} isLarge headingLevel="h2" />
              </Column>
            )}
            {rest.map(insight => (
              <Column
                key={insight.slug}
                sizeTablet="half"
                sizeDesktop="one-third"
              >
                <InsightCard insight={insight} headingLevel="h2" />
              </Column>
            ))}
          </Columns>
        </Container>
      </Section>
      <ConsultCta />
    </>
  );
}
