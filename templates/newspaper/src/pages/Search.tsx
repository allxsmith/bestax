import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  EmptyState,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { Art } from '../composites/Art';
import { useTitle } from '../composites/hooks';
import { Marked } from '../composites/Marked';
import { Kicker } from '../composites/Story';
import { OPINION, SECTIONS, daysAgo, ranIn, sectionOf } from '../data/paper';
import { pathOf, search, type Story } from '../data/stories';

const WHEN = [
  { id: '', text: 'Any time' },
  { id: '0', text: 'Today' },
  { id: '6', text: 'This week' },
  { id: '30', text: 'The last 30 days' },
];
const OFTEN = ['Bridge', 'Ferry', 'Library', 'Bus', 'Fair'];

/** The line under a result: the one the words are in, if the dek lacks them. */
function lineFor(story: Story, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text: string) =>
    words.some(word => text.toLowerCase().includes(word));
  if (has(story.dek) || has(story.title)) return story.dek;
  return (
    story.body.flatMap(text => text.split(/(?<=[.?!])\s+/)).find(has) ??
    story.dek
  );
}

/** The search, whose words and filters are in the address. */
export function Search() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const section = params.get('section') ?? '';
  const within = params.get('when') ?? '';
  const order = params.get('order') ?? '';
  const fieldRef = useRef<HTMLInputElement>(null);
  const words = query.trim();
  useTitle(words ? `${words} - search` : 'Search');

  const set = (key: string, value: string) =>
    setParams(
      before => {
        const next = new URLSearchParams(before);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true, flushSync: true }
    );

  const found = search(words).filter(
    story =>
      (!section || story.section === section) &&
      (!within || daysAgo(story.posted) <= Number(within))
  );
  const results = order === 'oldest' ? [...found].reverse() : found;
  const hasFilters = Boolean(section || within);

  return (
    <div className="page-width page-body">
      <Title as="h1" visibility="sr-only">
        Search
      </Title>
      <form
        role="search"
        className="search-field"
        onSubmit={event => event.preventDefault()}
      >
        <Icon name="magnifying-glass" />
        <Input
          ref={fieldRef}
          type="search"
          aria-label="Search the Bell"
          placeholder="What are you after?"
          value={query}
          onChange={event => set('q', event.target.value)}
        />
        {query && (
          <IconButton
            icon={<Icon name="xmark" />}
            aria-label="Clear the search"
            className="bare-button"
            onClick={() => {
              set('q', '');
              fieldRef.current?.focus();
            }}
          />
        )}
      </form>
      {words ? (
        <>
          <div className="search-tools">
            <Select
              aria-label="Section"
              value={section}
              onChange={event => set('section', event.target.value)}
            >
              <option value="">Every section</option>
              {[...SECTIONS, OPINION].map(each => (
                <option key={each.id} value={each.id}>
                  {each.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="When"
              value={within}
              onChange={event => set('when', event.target.value)}
            >
              {WHEN.map(each => (
                <option key={each.id} value={each.id}>
                  {each.text}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Order"
              value={order}
              onChange={event => set('order', event.target.value)}
            >
              <option value="">Newest first</option>
              <option value="oldest">Oldest first</option>
            </Select>
            <Paragraph role="status" className="is-quiet">
              {results.length === 1 ? '1 story' : `${results.length} stories`}
            </Paragraph>
          </div>
          {results.length ? (
            <div className="story-list results">
              {results.map(story => (
                <article key={story.slug} className="story-row">
                  <div>
                    <Kicker>
                      {ranIn(sectionOf(story.section).name, story.posted)}
                    </Kicker>
                    <Title as="h2" className="hd is-30" mb="0">
                      <Link to={pathOf(story)} className="card-link">
                        <Marked text={story.title} query={words} />
                      </Link>
                    </Title>
                    <Paragraph className="dek">
                      <Marked text={lineFor(story, words)} query={words} />
                    </Paragraph>
                  </div>
                  <Art art={story.art} className="is-row" />
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              titleAs="h2"
              title={`Nothing about “${words}”`}
              description={
                hasFilters
                  ? 'Not in that section or that time, anyway.'
                  : 'Try a shorter word, or one of these.'
              }
              py="6"
            >
              {hasFilters ? (
                <Link
                  to={`/search?q=${encodeURIComponent(words)}`}
                  replace
                  className="plain-link"
                >
                  Search the whole paper
                </Link>
              ) : (
                <Often />
              )}
            </EmptyState>
          )}
        </>
      ) : (
        <div className="search-start">
          <Paragraph className="is-quiet">People often look for</Paragraph>
          <Often />
        </div>
      )}
    </div>
  );
}

function Often() {
  return (
    <ul className="beat">
      {OFTEN.map(word => (
        <li key={word}>
          <Link to={`/search?q=${word.toLowerCase()}`}>{word}</Link>
        </li>
      ))}
    </ul>
  );
}
