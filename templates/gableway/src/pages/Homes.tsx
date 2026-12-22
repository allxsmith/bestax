import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router';
import {
  Affix,
  Block,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Grid,
  Icon,
  Paragraph,
  Section,
  SegmentedControl,
  Span,
  Stack,
  Strong,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ActiveFilters,
  FilterPanel,
  useFilters,
  type Facet,
  type FilterValues,
  isActive,
  valueOf,
} from '../blocks/filter-panel';
import { ListingMap } from '../blocks/listing-map';
import {
  ResultsBar,
  ResultsEmpty,
  ResultsPager,
  usePages,
} from '../blocks/results-bar';
import { FrontArt } from '../composites/Art';
import { HomeCard } from '../composites/HomeCard';
import { PlainLink } from '../composites/PlainLink';
import {
  EXTRAS,
  FOR_RENT,
  FOR_SALE,
  HOODS,
  TYPE_ICON,
  dollars,
  openHouse,
  pinText,
  priceText,
  sizeText,
  type Deal,
  type Home,
  type HomeType,
} from '../data/homes';
import { searches, useValue } from '../stores';

/** The ends of the price facet: thousands for a sale, dollars for a rent. */
const PRICES = {
  buy: { min: 300, max: 900, step: 25, say: (n: number) => `$${String(n)}k` },
  rent: { min: 1000, max: 4000, step: 100, say: dollars },
};

const atLeast = (most: number) =>
  Array.from({ length: most + 1 }, (_, n) =>
    n === 0
      ? { value: 'any', label: 'Any' }
      : { value: String(n), label: `${String(n)}+` }
  );
const upTo = (count: number) =>
  Array.from({ length: Math.floor(count) }, (_, n) => String(n + 1));

function facetsFor(deal: Deal): Facet<Home>[] {
  const { min, max, step, say } = PRICES[deal];
  return [
    {
      id: 'price',
      kind: 'range',
      title: deal === 'rent' ? 'Rent' : 'Price',
      accessor: home => (deal === 'rent' ? home.price : home.price / 1000),
      min,
      max,
      step,
      range: true,
      openEnded: true,
      formatValue: say,
      format: value => {
        const [low, high] = value as [number, number];
        if (high >= max) return `${say(low)} or more`;
        return low <= min
          ? `Up to ${say(high)}`
          : `${say(low)} to ${say(high)}`;
      },
      marks: [say(min), `${say(max)}+`],
    },
    {
      id: 'beds',
      kind: 'segmented',
      title: 'Bedrooms',
      accessor: home => upTo(home.beds),
      defaultValue: 'any',
      options: atLeast(4),
    },
    {
      id: 'type',
      kind: 'cards',
      title: 'Home type',
      accessor: home => home.type,
      options: (Object.keys(TYPE_ICON) as HomeType[]).map(type => ({
        value: type,
        label: type,
        icon: TYPE_ICON[type],
      })),
    },
    {
      id: 'baths',
      kind: 'segmented',
      title: 'Bathrooms',
      accessor: home => upTo(home.baths),
      defaultValue: 'any',
      options: atLeast(3),
    },
    {
      id: 'extras',
      kind: 'checks',
      title: 'Has any of these',
      accessor: home => home.extras,
      options: EXTRAS.map(extra => ({ value: extra, label: extra })),
    },
    ...(deal === 'buy'
      ? [
          {
            id: 'open',
            kind: 'switch',
            title: 'Open house',
            label: 'Only homes with an open house this week',
            accessor: home => openHouse(home) !== undefined,
          } satisfies Facet<Home>,
        ]
      : []),
    {
      id: 'listed',
      kind: 'select',
      title: 'Listed',
      icon: 'calendar',
      defaultValue: 'any',
      options: [
        { value: 'any', label: 'Any time' },
        { value: '3', label: 'In the past 3 days' },
        { value: '14', label: 'In the past 2 weeks' },
      ],
      accessor: home => [
        'any',
        ...['3', '14'].filter(days => home.listed <= Number(days)),
      ],
    },
  ];
}

const SORTS = [
  {
    value: 'newest',
    label: 'Newest first',
    compare: (a: Home, b: Home) => a.listed - b.listed,
  },
  {
    value: 'low',
    label: 'Lowest price',
    compare: (a: Home, b: Home) => a.price - b.price,
  },
  {
    value: 'high',
    label: 'Highest price',
    compare: (a: Home, b: Home) => b.price - a.price,
  },
  {
    value: 'size',
    label: 'Largest',
    compare: (a: Home, b: Home) => b.size - a.size,
  },
];

/** The filters an address carries, or none. The panel checks each value. */
function filtersIn(params: URLSearchParams, deal: Deal): FilterValues {
  const values: FilterValues = {};
  const upto = Number(params.get('upto'));
  if (upto > 0) values.price = [PRICES[deal].min, upto];
  const beds = params.get('beds');
  if (beds) values.beds = beds;
  try {
    const held: unknown = JSON.parse(params.get('filters') ?? '{}');
    return held && typeof held === 'object' && !Array.isArray(held)
      ? { ...values, ...(held as FilterValues) }
      : values;
  } catch {
    return values;
  }
}

/**
 * The filters in force, spelled one way whatever order they were set in, so
 * the same search has the same address.
 */
const inForce = (
  facets: readonly Facet<Home>[],
  values: FilterValues
): FilterValues =>
  Object.fromEntries(
    facets
      .filter(facet => isActive(facet, values))
      .map(facet => [facet.id, valueOf(facet, values)])
  );

/** How the page marks an address it wrote itself, to match what is set. */
const FROM_PAGE = { fromPage: true };
/** And how the switch between Buy and Rent marks the search it opens. */
const SWITCHED = { switched: true };

interface FromState {
  fromPage?: boolean;
  switched?: boolean;
}

/**
 * The search page. A link to a search, or the way back to one, starts it
 * over from its address, while what is set on the page only writes there.
 */
export function Homes() {
  const { key, state } = useLocation();
  const type = useNavigationType();
  const from = state as FromState | null;
  const [seen, setSeen] = useState(key);
  const [board, setBoard] = useState(0);
  if (key !== seen) {
    setSeen(key);
    if (!from?.fromPage || type === 'POP') setBoard(board + 1);
  }
  return <Results key={board} switched={!!from?.switched && type !== 'POP'} />;
}

/** What saving a search last did. A new `id` has it read out again. */
interface Note {
  id: string;
  text: string;
}
const noteText = (note: Note) => note.text;

/** The bar of filters, then the homes that match beside a map of them. */
function Results({ switched }: { switched: boolean }) {
  const [params, setParams] = useSearchParams();
  const deal: Deal = params.get('for') === 'rent' ? 'rent' : 'buy';
  const facets = useMemo(() => facetsFor(deal), [deal]);
  const filters = useFilters({
    items: deal === 'rent' ? FOR_RENT : FOR_SALE,
    facets,
    initialValues: filtersIn(params, deal),
    search: home => `${home.street} ${home.hood}`,
    initialQuery: params.get('where') ?? '',
    sorts: SORTS,
  });
  const pages = usePages(filters.results, 8);
  const [selected, setSelected] = useState<string>();
  const [mapped, setMapped] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const kept = useValue(searches);
  const picked = filters.results.find(home => home.id === selected);
  const where = filters.query.trim();

  // The address opens the page as it was left, on its sort and its page.
  const [started, setStarted] = useState(false);
  if (!started) {
    setStarted(true);
    const sort = params.get('sort');
    if (SORTS.some(({ value }) => value === sort)) filters.setSort(sort!);
    const page = Number(params.get('page'));
    if (Number.isInteger(page) && page > 1) pages.setPage(page);
  }

  const search = new URLSearchParams({ for: deal });
  if (where) search.set('where', where);
  if (filters.active.length > 0) {
    search.set('filters', JSON.stringify(inForce(facets, filters.values)));
  }
  if (filters.sort !== SORTS[0].value) search.set('sort', filters.sort);
  const saved = search.toString();
  if (pages.page > 1) search.set('page', String(pages.page));
  const address = search.toString();
  // What is set goes in the address, so the way back from a home finds it.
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

  // The switch starts the page over, so its focus is put back.
  useEffect(() => {
    if (!switched) return;
    document
      .querySelector<HTMLElement>('#buy-or-rent [aria-checked="true"]')
      ?.focus();
  }, [switched]);

  const say = (text: string) => setNotes([{ id: String(Date.now()), text }]);
  const saveSearch = () => {
    const href = `/homes?${saved}`;
    const title = `${deal === 'rent' ? 'To rent' : 'For sale'}${where ? ` in ${where}` : ' in Sablewater'}`;
    if (kept.some(each => each.href === href)) {
      say(`“${title}” is already saved. It is on your Saved homes page.`);
      return;
    }
    searches.set([
      ...kept,
      {
        id: `search-${String(Date.now())}`,
        title,
        detail:
          filters.active.map(filter => filter.label).join(' · ') ||
          'No filters',
        alerts: true,
        href,
      },
    ]);
    say(`Saved “${title}”. It is on your Saved homes page.`);
  };

  const map = (height: string) => (
    <ListingMap
      label={deal === 'rent' ? 'Homes to rent' : 'Homes for sale'}
      height={height}
      pins={filters.results.map(home => ({
        id: home.id,
        label: pinText(home),
        name: home.street,
        x: home.x,
        y: home.y,
      }))}
      labels={HOODS}
      selected={picked?.id}
      onSelect={setSelected}
    >
      {picked && (
        <Columns isMobile gap="2" isVCentered>
          <Column size="one-third">
            <FrontArt home={picked} />
          </Column>
          <Column>
            <Strong display="block" textSize="5">
              <PlainLink to={`/homes/${picked.id}`}>
                {priceText(picked)}
              </PlainLink>
            </Strong>
            <Span display="block">{sizeText(picked)}</Span>
            <Span textColor="grey">{picked.street}</Span>
          </Column>
        </Columns>
      )}
    </ListingMap>
  );

  const save = (
    <Button color="primary" isOutlined onClick={saveSearch}>
      <Icon name="bell" />
      <span>Save search</span>
    </Button>
  );

  return (
    <Section py="5">
      <Container>
        <Title as="h1" id="homes" tabIndex={-1} visibility="sr-only">
          {deal === 'rent' ? 'Homes to rent' : 'Homes for sale'} in Sablewater
        </Title>
        <Block mb="4">
          <FilterPanel
            layout="bar"
            facets={filters.facets}
            values={filters.values}
            onChange={filters.setValues}
            inline={['price', 'beds', 'type']}
            asButton={['beds']}
            showLabel={`Show ${String(filters.results.length)} ${filters.results.length === 1 ? 'home' : 'homes'}`}
            start={
              <SegmentedControl
                id="buy-or-rent"
                aria-label="Buy or rent"
                color="primary"
                value={deal}
                onChange={value =>
                  setParams(where ? { for: value, where } : { for: value }, {
                    state: SWITCHED,
                  })
                }
              >
                <SegmentedControl.Segment value="buy">
                  Buy
                </SegmentedControl.Segment>
                <SegmentedControl.Segment value="rent">
                  Rent
                </SegmentedControl.Segment>
              </SegmentedControl>
            }
            search={{
              value: filters.query,
              onChange: filters.setQuery,
              label: 'Search by neighborhood or street',
              placeholder: 'Neighborhood or street',
            }}
          />
        </Block>
        <Columns isDesktop gap="5">
          <Column
            size="three-fifths"
            displayTouch={mapped ? 'none' : undefined}
          >
            <Stack gap="2">
              <ResultsBar
                count={filters.results.length}
                noun={['home', 'homes']}
                context={`${deal === 'rent' ? 'to rent' : 'for sale'} in ${where || 'Sablewater'}`}
                sort={{
                  options: SORTS,
                  value: filters.sort,
                  onChange: filters.setSort,
                }}
                actions={save}
              />
              <ActiveFilters
                facets={filters.facets}
                values={filters.values}
                onChange={filters.setValues}
              />
              <Button
                displayTablet="none"
                color="primary"
                isOutlined
                onClick={saveSearch}
              >
                <Icon name="bell" />
                <span>Save search</span>
              </Button>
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
                <ResultsEmpty
                  icon="house-circle-xmark"
                  title="No homes match all of that"
                  description="Take a filter off, or save the search and hear about the next one that fits."
                  onClear={() => {
                    filters.clearAll();
                    document.getElementById('homes')?.focus();
                  }}
                  clearLabel="Clear search and filters"
                >
                  {save}
                </ResultsEmpty>
              ) : (
                <>
                  <Grid minCol={11} gap="2">
                    {pages.items.map(home => (
                      <Cell key={home.id}>
                        <HomeCard home={home} headingLevel="h2" />
                      </Cell>
                    ))}
                  </Grid>
                  <ResultsPager
                    page={pages.page}
                    pages={pages.pages}
                    onPageChange={pages.setPage}
                    label="Pages of homes"
                  />
                </>
              )}
            </Stack>
          </Column>
          <Column displayTouch="none">
            <Block className="map-pane" radius="large" overflow="clipped">
              {map('calc(100vh - 2rem)')}
            </Block>
          </Column>
        </Columns>
        {mapped && (
          <Block displayDesktop="none" radius="large" overflow="clipped">
            {map('75vh')}
          </Block>
        )}
        <Affix position="bottom-left" displayDesktop="none">
          <Button
            color="primary"
            isRounded
            onClick={() => {
              setMapped(!mapped);
              window.scrollTo({ top: 0 });
            }}
          >
            <Icon name={mapped ? 'list' : 'map'} />
            <span>{mapped ? 'List' : 'Map'}</span>
          </Button>
        </Affix>
      </Container>
    </Section>
  );
}
