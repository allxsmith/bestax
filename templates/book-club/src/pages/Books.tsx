import { useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  EmptyState,
  Field,
  Flex,
  Icon,
  Input,
  Pagination,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Stat,
  Stats,
  Strong,
  Tag,
  Tags,
} from '@allxsmith/bestax-bulma';
import { LineChart, PieChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Band } from '../blocks/marketing-kit';
import { Cover } from '../composites/Cover';
import { PageHead } from '../composites/PageHead';
import { Stars } from '../composites/Stars';
import { CLUB, PAST, type Book } from '../content';

const PER_PAGE = 10;
// Not link, which this club's theme makes the same blue as primary.
const TONES = ['primary', 'info', 'success', 'warning', 'danger'];
const SORTS = ['Most recent', 'Highest rated', 'Most notes', 'Title, A to Z'];
const YEARS = [...new Set(PAST.map(book => (book.read ?? '').slice(-4)))];
const GENRES = [...new Set(PAST.map(book => book.genre))].sort();
/** The pick the club rated highest. */
const LOVED = PAST.reduce((best, book) =>
  (book.rating ?? 0) > (best.rating ?? 0) ? book : best
);

function sorted(books: Book[], sort: string) {
  // PAST is newest first already.
  if (sort === 'Highest rated')
    return [...books].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  if (sort === 'Most notes')
    return [...books].sort((a, b) => (b.notes ?? 0) - (a.notes ?? 0));
  if (sort === 'Title, A to Z')
    return [...books].sort((a, b) => a.title.localeCompare(b.title));
  return books;
}

/** What the club thought, under a book: its stars, its score and its notes. */
function Thought({ book }: { book: Book }) {
  return (
    <Flex alignItems="center" gap="2" flexWrap="wrap">
      <Stars value={book.rating ?? 0} size="small" />
      <Span textSize="7" aria-hidden>
        {book.rating?.toFixed(1)}
      </Span>
      <Span textSize="7" textColor="grey" ml="auto">
        <Icon name="note-sticky" size="small" />
        <Span visibility="sr-only">Member notes: </Span>
        {book.notes}
      </Span>
    </Flex>
  );
}

function Shelf({ books }: { books: Book[] }) {
  return (
    <Columns isMobile isMultiline>
      {books.map(book => (
        <Column
          key={book.slug}
          sizeMobile="half"
          sizeTablet="one-third"
          sizeDesktop="one-fifth"
        >
          <Link to={`/books/${book.slug}`}>
            <Cover book={book} decorative />
            <Span display="block" textSize="7" textColor="grey" mt="2">
              Read {book.read}
            </Span>
            <Strong display="block">{book.title}</Strong>
          </Link>
          <Paragraph textSize="7" mb="1">
            {book.author}
          </Paragraph>
          {book === LOVED && (
            <Tag color="warning" isLight isRounded mb="1">
              <Icon name="trophy" size="small" />
              <span>Most loved</span>
            </Tag>
          )}
          <Thought book={book} />
        </Column>
      ))}
    </Columns>
  );
}

function Rows({ books }: { books: Book[] }) {
  return (
    <>
      {books.map(book => (
        <Box key={book.slug} mb="3">
          <Flex gap="4" alignItems="center">
            <Cover book={book} decorative width="3.5rem" />
            <Flex flexDirection="column" flexGrow="1" gap="1">
              <Span textSize="7" textColor="grey">
                Read {book.read} · {book.genre}
              </Span>
              <Link to={`/books/${book.slug}`}>
                <Strong>{book.title}</Strong>
              </Link>
              <Span textSize="7">{book.author}</Span>
              <Thought book={book} />
            </Flex>
          </Flex>
        </Box>
      ))}
    </>
  );
}

/** The shelf in two charts: what kinds of book it holds, and how each pick went down. */
function InNumbers() {
  // The theme's palette colors, then a lighter shade of each, which reads on
  // a light page and a dark one, where the chart's own second round is dark.
  const genres = GENRES.map(genre => ({
    name: genre,
    value: PAST.filter(book => book.genre === genre).length,
  }))
    .filter(genre => genre.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((genre, index) => ({
      ...genre,
      color:
        index < TONES.length
          ? TONES[index]
          : `${TONES[index % TONES.length]}-70`,
    }));
  const ratings = [...PAST].reverse().map(book => ({
    month: (book.read ?? '').replace(/^(\w{3})\w* 20(\d\d)$/, '$1 ’$2'),
    rating: book.rating ?? 0,
  }));
  return (
    <Columns isDesktop mt="5">
      <Column sizeDesktop="5">
        <ChartPanel
          icon="shapes"
          title="What we read"
          note="The last fifteen picks, by genre"
          fullHeight
          mb="0"
        >
          <PieChart
            label="Past picks by genre"
            data={genres}
            isDonut
            centerLabel={String(PAST.length)}
            hasLegend
            height={260}
          />
        </ChartPanel>
      </Column>
      <Column>
        <ChartPanel
          icon="star"
          title="How each pick went down"
          note="The club’s rating of each month’s book, out of 5"
          fullHeight
          mb="0"
        >
          <LineChart
            label="The club’s rating of each month’s book"
            data={ratings}
            dataKey="month"
            series={[{ name: 'rating', label: 'Rating', color: 'warning' }]}
            yAxisProps={{ domain: [3, 5] }}
            height={260}
          />
        </ChartPanel>
      </Column>
    </Columns>
  );
}

export function Books() {
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState(SORTS[0]);
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);

  const words = query.trim().toLowerCase();
  const found = sorted(
    PAST.filter(
      book =>
        (!words ||
          book.title.toLowerCase().includes(words) ||
          book.author.toLowerCase().includes(words)) &&
        (!year || book.read?.endsWith(year)) &&
        (!genre || book.genre === genre)
    ),
    sort
  );
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  // A filter can leave fewer pages than the one that was open.
  const at = Math.min(page, pages);
  const shown = found.slice((at - 1) * PER_PAGE, at * PER_PAGE);
  // Every change to what's listed starts again from the first page.
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };
  const clear = () => {
    setQuery('');
    setYear('');
    setGenre('');
    setPage(1);
  };
  const filters = [
    words && { label: `“${query.trim()}”`, remove: () => filter(setQuery)('') },
    year && { label: year, remove: () => filter(setYear)('') },
    genre && { label: genre, remove: () => filter(setGenre)('') },
  ].filter(Boolean) as { label: string; remove: () => void }[];

  return (
    <>
      <PageHead
        crumb="Past picks"
        title="Past picks"
        text="The books we’ve read together, with what the club thought of each one. We’ve met since 2019, and the last fifteen picks are on this shelf."
        actions={
          <Stats
            minCol={4}
            style={{ minWidth: 'min(20rem, calc(100vw - 3rem))' }}
          >
            <Stat label="books" value={CLUB.booksRead} />
            <Stat label="pages" value={27410} />
            <Stat
              label="average rating"
              value={4.1}
              format={{ minimumFractionDigits: 1 }}
            />
          </Stats>
        }
      />
      <Band>
        <Field grouped="multiline">
          <Input
            type="search"
            aria-label="Search titles and authors"
            placeholder="Search titles and authors"
            iconLeftName="magnifying-glass"
            value={query}
            onChange={event => filter(setQuery)(event.target.value)}
            isExpanded
          />
          <Select
            aria-label="Year"
            value={year}
            onChange={event => filter(setYear)(event.target.value)}
          >
            <option value="">All years</option>
            {YEARS.map(option => (
              <option key={option}>{option}</option>
            ))}
          </Select>
          <Select
            aria-label="Genre"
            value={genre}
            onChange={event => filter(setGenre)(event.target.value)}
          >
            <option value="">All genres</option>
            {GENRES.map(option => (
              <option key={option}>{option}</option>
            ))}
          </Select>
          <Select
            aria-label="Sort by"
            value={sort}
            onChange={event => filter(setSort)(event.target.value)}
          >
            {SORTS.map(option => (
              <option key={option}>{option}</option>
            ))}
          </Select>
          <SegmentedControl
            aria-label="View"
            value={view}
            onChange={setView}
            hasAddons
          >
            <SegmentedControl.Segment value="grid" aria-label="As a grid">
              <Icon name="grip" />
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="list" aria-label="As a list">
              <Icon name="list" />
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Field>
        {filters.length > 0 && (
          <Flex alignItems="center" gap="3" flexWrap="wrap" mb="4">
            <Span textSize="7" textColor="grey">
              Filters:
            </Span>
            {filters.map(({ label, remove }) => (
              <Tags key={label} hasAddons mb="0">
                <Tag color="primary" isLight>
                  {label}
                </Tag>
                <Tag
                  isDelete
                  aria-label={`Remove ${label}`}
                  onDelete={remove}
                />
              </Tags>
            ))}
            <Button color="ghost" size="small" onClick={clear}>
              Clear all
            </Button>
          </Flex>
        )}
        {found.length === 0 ? (
          <Box>
            <EmptyState
              icon={<Icon name="book-open" />}
              title="No books match those filters"
              titleAs="h2"
              description="We haven’t read one like that yet. Try another year or genre, or nominate one for us."
            >
              <Buttons isCentered>
                <Button onClick={clear}>
                  <Icon name="filter-circle-xmark" />
                  <span>Clear filters</span>
                </Button>
                <Button
                  as="a"
                  href={`mailto:${CLUB.email}?subject=${encodeURIComponent('A book for the club')}`}
                  color="primary"
                >
                  <Icon name="plus" />
                  <span>Nominate a book</span>
                </Button>
              </Buttons>
            </EmptyState>
          </Box>
        ) : (
          <>
            <Paragraph textSize="7" textColor="grey" mb="4" role="status">
              Showing {(at - 1) * PER_PAGE + 1} to{' '}
              {(at - 1) * PER_PAGE + shown.length} of {found.length} books.
              Sorted by: {sort.toLowerCase()}.
            </Paragraph>
            {view === 'grid' ? <Shelf books={shown} /> : <Rows books={shown} />}
            {pages > 1 && (
              <Pagination
                aria-label="Pages of books"
                align="centered"
                size="small"
                mt="5"
                total={pages}
                current={at}
                onPageChange={setPage}
              />
            )}
          </>
        )}
        <InNumbers />
      </Band>
    </>
  );
}
