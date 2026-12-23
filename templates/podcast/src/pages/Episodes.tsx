import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Block,
  Column,
  Columns,
  Container,
  Divider,
  EmptyState,
  Icon,
  Input,
  Pagination,
  Paragraph,
  Section,
  SegmentedControl,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { EpisodeRow } from '../composites/EpisodeRow';
import { EPISODES, SEASONS } from '../content';

const PER_PAGE = 5;

type Sort = 'newest' | 'oldest' | 'most-heard';

/**
 * The search's own field. The address follows it a moment behind, so the
 * field holds what is typed, and takes the address's query when that changes
 * some other way, such as the browser's Back.
 */
function SearchField({
  query,
  onQuery,
}: {
  query: string;
  onQuery: (query: string) => void;
}) {
  const [typed, setTyped] = useState(query);
  const [sent, setSent] = useState(query);
  const [seen, setSeen] = useState(query);
  if (query !== seen) {
    setSeen(query);
    if (query !== sent) {
      setTyped(query);
      setSent(query);
    }
  }
  return (
    <Input
      type="search"
      aria-label="Search episodes, guests and songs"
      placeholder="Search episodes, guests and songs"
      iconLeftName="magnifying-glass"
      value={typed}
      onChange={event => {
        setTyped(event.target.value);
        setSent(event.target.value);
        onQuery(event.target.value);
      }}
    />
  );
}

/**
 * Every episode, a page at a time. The search, the season, the order and
 * the page all live in the address, so a list can be linked to.
 */
export function Episodes() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const season = params.get('season') ?? 'all';
  const sort = (params.get('sort') ?? 'newest') as Sort;
  const page = Math.max(1, Number(params.get('page')) || 1);

  // Changing what is listed goes back to the first page.
  const set = (key: string, value: string, rest = '') => {
    const next = new URLSearchParams(params);
    if (value && value !== rest) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    // A new page of the list starts at its top. Anything else keeps the page
    // where it is, under the field being typed in.
    setParams(next, {
      replace: key === 'q',
      preventScrollReset: key !== 'page',
    });
  };

  const words = query.trim().toLowerCase();
  const listed = EPISODES.filter(
    episode => season === 'all' || String(episode.season) === season
  )
    .filter(
      episode =>
        !words ||
        [
          episode.title,
          episode.guest,
          episode.song,
          episode.text,
          ...episode.tags,
        ]
          .join(' ')
          .toLowerCase()
          .includes(words)
    )
    .sort((a, b) =>
      sort === 'most-heard'
        ? b.listens - a.listens
        : sort === 'oldest'
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date)
    );
  const pages = Math.max(1, Math.ceil(listed.length / PER_PAGE));
  const current = Math.min(page, pages);
  const shown = listed.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Title as="h1" textSize="2">
            Episodes
          </Title>
          <Paragraph textSize="5" mb="5">
            {EPISODES.length} episodes over {SEASONS.length} seasons. Start
            anywhere: each one is a song, start to finish.
          </Paragraph>
          <Columns>
            <Column>
              <SearchField query={query} onQuery={next => set('q', next)} />
            </Column>
            <Column isNarrow>
              <Select
                aria-label="Sort"
                isFullwidth
                value={sort}
                onChange={event => set('sort', event.target.value, 'newest')}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="most-heard">Most heard</option>
              </Select>
            </Column>
          </Columns>
          <SegmentedControl
            aria-label="Season"
            color="primary"
            size="small"
            value={season}
            onChange={value => set('season', value, 'all')}
          >
            <SegmentedControl.Segment value="all">
              All seasons
            </SegmentedControl.Segment>
            {SEASONS.map(number => (
              <SegmentedControl.Segment key={number} value={String(number)}>
                Season {number}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Container>
      </Section>
      <Section>
        <Container>
          <Paragraph role="status" textSize="7" textColor="grey" mb="5">
            {listed.length} {listed.length === 1 ? 'episode' : 'episodes'}
            {words ? ` for “${query.trim()}”` : ''}
            {season === 'all' ? '' : ` in season ${season}`}
          </Paragraph>
          {shown.length ? (
            shown.map((episode, index) => (
              <Block key={episode.n} mb="0">
                {index > 0 && <Divider my="5" />}
                <EpisodeRow episode={episode} headingLevel="h2" />
              </Block>
            ))
          ) : (
            <EmptyState
              icon={<Icon name="magnifying-glass" />}
              title="No episodes match"
              description="Try a guest’s name, a song or a kind of music, or look in another season."
            />
          )}
          {pages > 1 && (
            <Pagination
              aria-label="Pages"
              align="centered"
              mt="6"
              total={pages}
              current={current}
              onPageChange={next => set('page', String(next), '1')}
            />
          )}
        </Container>
      </Section>
    </>
  );
}
