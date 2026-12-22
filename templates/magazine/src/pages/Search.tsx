import { useState, type FormEvent, type ReactNode } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Container,
  Control,
  EmptyState,
  Field,
  Icon,
  Input,
  Kbd,
  Level,
  Paragraph,
  Section,
  SegmentedControl,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { PostList } from '../blocks/post-list';
import { toPost } from '../composites/StoryArt';
import {
  SECTIONS,
  STORIES,
  sectionOf,
  textOf,
  writerOf,
  type Story,
} from '../content';

type Sort = 'best' | 'newest';

/** The words with every match of the query marked. */
function marked(words: string, query: string): ReactNode {
  const at = words.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return words;
  return (
    <>
      {words.slice(0, at)}
      <mark>{words.slice(at, at + query.length)}</mark>
      {marked(words.slice(at + query.length), query)}
    </>
  );
}

/** The words around the first match in a story's body, cut at spaces. */
function excerpt(story: Story, query: string): string | undefined {
  const words = textOf(story);
  const at = words.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return undefined;
  const from = words.lastIndexOf(' ', Math.max(0, at - 50)) + 1;
  const end = words.indexOf(' ', at + query.length + 70);
  return `${from > 0 ? '…' : ''}${words.slice(from, end < 0 ? undefined : end)}${end < 0 ? '' : '…'}`;
}

interface Hit {
  story: Story;
  /** Where it matched, best first: the title, the line under it, the words. */
  rank: number;
}

function search(query: string): Hit[] {
  const q = query.toLowerCase();
  return STORIES.flatMap(story => {
    const writer = writerOf(story.writer)?.name ?? '';
    const rank = story.title.toLowerCase().includes(q)
      ? 0
      : `${story.dek} ${writer} ${story.topics.join(' ')}`
            .toLowerCase()
            .includes(q)
        ? 1
        : textOf(story).toLowerCase().includes(q)
          ? 2
          : -1;
    return rank < 0 ? [] : [{ story, rank }];
  });
}

/**
 * Search: the query lives in the address (`?q=`), so a search can be
 * linked to. It looks through every story's title, line, writer, topics and
 * words, here in the page: swap `search` for your search API.
 */
export function Search() {
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  return (
    <Section>
      <Container>
        <Title
          as="h1"
          textSize="2"
          textWeight="semibold"
          fontFamily="secondary"
        >
          Search
        </Title>
        {/* The field starts over from the address when the query changes. */}
        <SearchForm
          key={`form-${query}`}
          query={query}
          onSearch={next => setParams(next ? { q: next } : {})}
        />
        {query && <Results key={`results-${query}`} query={query} />}
        <Paragraph textSize="7" textColor="grey" mt="6">
          Tip: press <Kbd>/</Kbd> anywhere to search.
        </Paragraph>
      </Container>
    </Section>
  );
}

function SearchForm({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (query: string) => void;
}) {
  const [value, setValue] = useState(query);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(value.trim());
  };
  return (
    <form role="search" onSubmit={submit}>
      <Field hasAddons>
        <Control isExpanded hasIconsLeft iconLeftName="magnifying-glass">
          <Input
            type="search"
            size="medium"
            aria-label="Search stories"
            placeholder="A word, a writer or a place"
            autoFocus
            value={value}
            onChange={event => setValue(event.target.value)}
          />
        </Control>
        <Control>
          <Button type="submit" color="primary" size="medium">
            Search
          </Button>
        </Control>
      </Field>
    </form>
  );
}

function Results({ query }: { query: string }) {
  const [section, setSection] = useState('all');
  const [sort, setSort] = useState<Sort>('best');
  const hits = search(query);

  if (!hits.length) {
    return (
      <Box bgColor="scheme-main-bis" shadow="shadowless" mt="6" role="status">
        <EmptyState
          icon={<Icon name="magnifying-glass" />}
          title={`No stories match “${query}”`}
          description="Try a shorter word, check the spelling, or start from a section."
        >
          <Buttons isCentered>
            {SECTIONS.map(({ id, label }) => (
              <Button
                key={id}
                as={RouterLink}
                to={`/sections/${id}`}
                isRounded
                size="small"
              >
                {label}
              </Button>
            ))}
          </Buttons>
        </EmptyState>
      </Box>
    );
  }

  const counts = SECTIONS.map(({ id, label }) => ({
    id,
    label,
    count: hits.filter(hit => hit.story.section === id).length,
  })).filter(row => row.count > 0);
  const shown = hits
    .filter(hit => section === 'all' || hit.story.section === section)
    .sort((a, b) =>
      sort === 'best' && a.rank !== b.rank
        ? a.rank - b.rank
        : b.story.date.localeCompare(a.story.date)
    );

  return (
    <>
      <Level mt="5" mb="4">
        <Level.Left>
          <SegmentedControl
            aria-label="Section"
            color="primary"
            size="small"
            value={section}
            onChange={setSection}
          >
            <SegmentedControl.Segment value="all">
              All {hits.length}
            </SegmentedControl.Segment>
            {counts.map(({ id, label, count }) => (
              <SegmentedControl.Segment key={id} value={id}>
                {label} {count}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Level.Left>
        <Level.Right>
          <Select
            aria-label="Sort"
            value={sort}
            onChange={event => setSort(event.target.value as Sort)}
          >
            <option value="best">Best match</option>
            <option value="newest">Newest first</option>
          </Select>
        </Level.Right>
      </Level>
      <Paragraph role="status" textSize="7" textColor="grey" mb="4">
        {shown.length} {shown.length === 1 ? 'story' : 'stories'} for “{query}”
        {section === 'all' ? '' : ` in ${sectionOf(section)?.label}`}
      </Paragraph>
      <PostList
        layout="rows"
        label="Results"
        posts={shown.map(({ story, rank }) => ({
          ...toPost(story, { thumb: true }),
          title: marked(story.title, query),
          dek: marked(
            rank === 2 ? (excerpt(story, query) ?? story.dek) : story.dek,
            query
          ),
        }))}
        family="secondary"
        headingLevel="h2"
      />
    </>
  );
}
