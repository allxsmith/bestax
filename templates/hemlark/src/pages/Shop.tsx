import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useLocation,
  useParams,
  useSearchParams,
  type Location,
} from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Paragraph,
  Progress,
  Section,
} from '@allxsmith/bestax-bulma';
import {
  ActiveFilters,
  FilterPanel,
  FiltersButton,
  useFilters,
  type Facet,
  type FilterValues,
  type SortOption,
} from '../blocks/filter-panel';
import { ResultsBar, ResultsEmpty } from '../blocks/results-bar';
import { Crumbs } from '../composites/Crumbs';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn } from '../composites/focus';
import { PieceGrid } from '../composites/PieceGrid';
import { soft } from '../composites/soft';
import {
  CATEGORIES,
  CLOTHING_SIZES,
  MATERIALS,
  PIECES,
  SECTIONS,
  TONES,
  type Piece,
} from '../data/products';
import { matching } from '../search';
import { useInStock, useStock } from '../stores';
import { NotFound } from './NotFound';

const PAGE = 9;
const TOP = 300;

const options = (values: readonly string[]) =>
  values.map(value => ({ value, label: value }));

const SORTS: SortOption<Piece>[] = [
  { value: 'featured', label: 'Featured' },
  {
    value: 'low',
    label: 'Price, low to high',
    compare: (a, b) => a.price - b.price,
  },
  {
    value: 'high',
    label: 'Price, high to low',
    compare: (a, b) => b.price - a.price,
  },
  {
    value: 'rated',
    label: 'Best rated',
    compare: (a, b) => b.rating - a.rating,
  },
];

/** The filters an address names, such as `?category=Knitwear&price=0-150`. */
function readFilters(params: URLSearchParams): FilterValues {
  const values: FilterValues = {};
  for (const id of ['category', 'size', 'color', 'material']) {
    const held = params.getAll(id);
    if (held.length) values[id] = held;
  }
  const price = /^(\d+)-(\d+)$/.exec(params.get('price') ?? '');
  if (price) {
    const [low, high] = [Number(price[1]), Number(price[2])];
    if (low <= high && high <= TOP) values.price = [low, high];
  }
  for (const id of ['stock', 'sale']) if (params.has(id)) values[id] = true;
  return values;
}

function writeFilters(values: FilterValues, query: string) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  for (const [id, value] of Object.entries(values)) {
    if (id === 'price') {
      const [low, high] = value as [number, number];
      if (low > 0 || high < TOP)
        params.set(id, `${String(low)}-${String(high)}`);
    } else if (Array.isArray(value)) {
      value.forEach(each => params.append(id, String(each)));
    } else if (value) params.set(id, '1');
  }
  return params;
}

function Listing({
  id,
  items,
  query,
}: {
  /** Which visit to the shop this is, which its own changes to the address keep. */
  id: string;
  items: Piece[];
  query: string;
}) {
  const [params, setParams] = useSearchParams();
  const stock = useStock();
  const inStock = useInStock();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);

  // A color, a size and In stock only go together: a piece counts where one
  // of the colors picked can be bought in one of the sizes picked.
  const inColor = params.getAll('color');
  const inSize = params.getAll('size');
  const buyable = params.has('stock');
  const colorsOf = (piece: Piece) =>
    piece.colors
      .map(each => each.name)
      .filter(name => inColor.length === 0 || inColor.includes(name));

  const facets: Facet<Piece>[] = [
    {
      kind: 'checks',
      id: 'category',
      title: 'Category',
      options: options(CATEGORIES),
      accessor: piece => piece.category,
    },
    {
      kind: 'cards',
      id: 'size',
      title: 'Size',
      options: options(CLOTHING_SIZES),
      // A size counts where it can still be bought in some color.
      accessor: piece =>
        piece.sizes.filter(size =>
          colorsOf(piece).some(name => stock(piece, name, size) > 0)
        ),
    },
    {
      kind: 'checks',
      id: 'color',
      title: 'Color',
      options: options(TONES.map(each => each.name)),
      showFirst: 5,
      accessor: piece =>
        piece.colors
          .map(each => each.name)
          .filter(
            name =>
              (!buyable || inStock(piece, name)) &&
              (inSize.length === 0 ||
                inSize.some(size => stock(piece, name, size) > 0))
          ),
    },
    {
      kind: 'range',
      id: 'price',
      title: 'Price',
      min: 0,
      max: TOP,
      step: 10,
      range: true,
      format: value => {
        const [low, high] = value as [number, number];
        return `$${String(low)} to $${String(high)}`;
      },
      formatValue: value => `$${String(value)}`,
      accessor: piece => piece.price / 100,
    },
    {
      kind: 'checks',
      id: 'material',
      title: 'Material',
      options: options(MATERIALS),
      accessor: piece => piece.material,
    },
    {
      kind: 'switch',
      id: 'stock',
      title: 'Availability',
      label: 'In stock only',
      accessor: piece => colorsOf(piece).some(name => inStock(piece, name)),
    },
    {
      kind: 'switch',
      id: 'sale',
      title: 'Price drops',
      label: 'On sale',
      accessor: piece => piece.was !== undefined,
    },
  ];
  const filters = useFilters({
    items,
    facets,
    initialValues: readFilters(params),
    sorts: SORTS,
  });
  // The filters are kept in the address too, so the way back from a piece
  // brings them, and a filtered shop can be sent to someone.
  const change = (values: FilterValues) => {
    filters.setValues(values);
    setShown(PAGE);
    setParams(writeFilters(values, query), {
      replace: true,
      state: { kept: id },
      preventScrollReset: true,
    });
  };

  // The empty state's buttons go with it, so the results take the focus.
  const changeFromEmpty = (values: FilterValues) => {
    change(values);
    focusOn('results');
  };
  // Show more goes with the last pieces, so the first card it brought takes
  // the focus. The card and not its link, which a held Enter would follow.
  const firstNewRef = useRef<number>(null);
  useEffect(() => {
    if (firstNewRef.current === null) return;
    document
      .querySelectorAll<HTMLElement>('#pieces [role="listitem"]')
      [firstNewRef.current]?.focus();
    firstNewRef.current = null;
  }, [shown]);

  const { results, active, values } = filters;
  const picked = (values.category as string[] | undefined) ?? [];
  const colors = (values.color as string[] | undefined) ?? [];
  const last = active.at(-1);
  const visible = results.slice(0, shown);

  return (
    <>
      <Block
        className="pill-row"
        display="flex"
        gap="2"
        mb="5"
        role="group"
        aria-label="Category"
      >
        {['All', ...CATEGORIES].map(name => {
          const on =
            name === 'All'
              ? picked.length === 0
              : picked.length === 1 && picked[0] === name;
          return (
            <Button
              key={name}
              isRounded
              {...(on ? soft('primary') : undefined)}
              aria-pressed={on}
              onClick={() =>
                change({ ...values, category: name === 'All' ? [] : [name] })
              }
            >
              {name}
            </Button>
          );
        })}
      </Block>
      <Columns isDesktop gap="6">
        <Column sizeDesktop="3">
          <FilterPanel
            facets={filters.facets}
            values={values}
            onChange={change}
            open={open}
            onOpenChange={setOpen}
            showLabel={`Show ${String(results.length)} ${results.length === 1 ? 'piece' : 'pieces'}`}
          />
        </Column>
        <Column>
          <Block
            id="results"
            tabIndex={-1}
            role="group"
            aria-label="Results"
            mb="0"
          >
            <ResultsBar
              count={results.length}
              noun={['piece', 'pieces']}
              context={query ? `for “${query}”` : undefined}
              sort={{
                value: filters.sort,
                options: SORTS,
                onChange: filters.setSort,
                label: 'Sort by',
              }}
              filters={
                <FiltersButton
                  count={active.length}
                  displayDesktop="none"
                  onClick={() => setOpen(true)}
                />
              }
            />
          </Block>
          <Block mt="4" mb={active.length > 0 ? '4' : '0'}>
            <ActiveFilters
              facets={filters.facets}
              values={values}
              onChange={change}
            />
          </Block>
          {results.length === 0 ? (
            <ResultsEmpty
              boxed
              icon="shirt"
              title={
                active.length > 1
                  ? 'Nothing matches all of those'
                  : 'Nothing matches'
              }
              description={
                active.length > 0
                  ? 'Take one filter off, or clear them and start again.'
                  : 'Try a color, a cloth or a shorter word.'
              }
              onClear={
                active.length > 0 ? () => changeFromEmpty({}) : undefined
              }
            >
              {last && (
                <Button onClick={() => changeFromEmpty(last.without)}>
                  <Icon name="xmark" />
                  <span>Remove “{last.label}”</span>
                </Button>
              )}
            </ResultsEmpty>
          ) : (
            <>
              <Block id="pieces" mb="0">
                <PieceGrid
                  pieces={visible}
                  across={3}
                  headingAs="h2"
                  colorOf={piece =>
                    piece.colors.find(each => colors.includes(each.name))?.name
                  }
                />
              </Block>
              {results.length > PAGE && (
                <Block textAlign="centered" mt="6">
                  <Paragraph textSize="7" textColor="grey" mb="2" role="status">
                    Showing {visible.length} of {results.length}
                  </Paragraph>
                  <Progress
                    size="small"
                    color="primary"
                    value={visible.length}
                    max={results.length}
                    aria-label="Pieces shown"
                  />
                  {visible.length < results.length && (
                    <Button
                      onClick={() => {
                        firstNewRef.current = visible.length;
                        setShown(count => count + PAGE);
                      }}
                    >
                      Show more
                    </Button>
                  )}
                </Block>
              )}
            </>
          )}
        </Column>
      </Columns>
    </>
  );
}

/** Everything the shop sells, or one of its sections, with the filters. */
export function Shop() {
  const { section } = useParams();
  const { key, pathname, state } = useLocation() as Location<{
    kept?: string;
  }>;
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const shop = section === undefined ? undefined : SECTIONS[section];
  const items = useMemo(
    () => matching(shop ? PIECES.filter(shop.has) : PIECES, query),
    [shop, query]
  );
  if (section !== undefined && !shop) return <NotFound />;
  return (
    <Section>
      <Container>
        <Crumbs
          items={[
            { label: 'Home', to: '/' },
            ...(shop ? [{ label: 'Shop', to: '/shop' }] : []),
            { label: shop?.title ?? 'All clothing', to: pathname },
          ]}
        />
        <DisplayTitle as="h1" textSize="1" mb="3">
          {shop?.title ?? (query ? `“${query}”` : 'All clothing')}
        </DisplayTitle>
        <Paragraph mb="5">
          {shop?.text ??
            'Everything we make right now, cut in small runs, every one covered by free repairs.'}
        </Paragraph>
        <Listing
          key={state?.kept ?? key}
          id={state?.kept ?? key}
          items={items}
          query={query}
        />
      </Container>
    </Section>
  );
}
