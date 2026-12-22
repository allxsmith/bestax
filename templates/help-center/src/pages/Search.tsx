import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  Link,
  Menu,
  Paragraph,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Marked, searchEntries, type SearchHit } from '../blocks/site-search';
import { ContactCards } from '../composites/ContactCards';
import { SearchForm } from '../composites/SearchForm';
import { Trail } from '../composites/Trail';
import { useTitle } from '../composites/useTitle';
import { ENTRIES, TRIES } from '../content';

function Results({
  query,
  hits,
  shown,
  topic,
  onTopic,
}: {
  query: string;
  hits: SearchHit[];
  /** The hits of the picked topic, or all of them. */
  shown: SearchHit[];
  topic: string | null;
  onTopic: (topic: string | null) => void;
}) {
  const topics = [...new Set(hits.map(hit => hit.entry.group))];
  if (!hits.length) {
    return (
      <>
        <EmptyState
          icon={<Icon name="magnifying-glass" />}
          title="Nothing matches yet"
          titleAs="h2"
          description="Try fewer words, or ask us. A person reads every message."
        >
          <EmptyState.Actions>
            {TRIES.map(words => (
              <Button
                key={words}
                as={RouterLink}
                to={`/search?q=${words}`}
                isRounded
              >
                {words}
              </Button>
            ))}
          </EmptyState.Actions>
        </EmptyState>
        <ContactCards />
      </>
    );
  }
  return (
    <Columns isDesktop gap="6">
      <Column sizeDesktop="3">
        {/* The class fills the picked topic in primary, as the sidebar does. */}
        <Menu className="docs-sidebar">
          <Menu.Label>Topic</Menu.Label>
          <Menu.List>
            {[null, ...topics].map(name => (
              <Menu.Item
                key={name ?? 'all'}
                as="button"
                active={topic === name}
                aria-pressed={topic === name}
                onClick={() => onTopic(name)}
              >
                {name ?? 'All topics'} (
                {name
                  ? hits.filter(hit => hit.entry.group === name).length
                  : hits.length}
                )
              </Menu.Item>
            ))}
          </Menu.List>
        </Menu>
      </Column>
      <Column>
        {shown.map(({ entry, text }) => (
          <Block key={entry.to} py="4" mb="0" className="answer-row">
            <Span
              display="block"
              textSize="7"
              textWeight="semibold"
              textColor="primary"
              colorShade="on-scheme"
            >
              {entry.group}
            </Span>
            <Title as="h2" textSize="5" my="1">
              <Link as={RouterLink} to={entry.to}>
                <Marked text={entry.title} query={query} />
              </Link>
            </Title>
            <Paragraph>
              <Marked text={text ?? ''} query={query} />
            </Paragraph>
          </Block>
        ))}
      </Column>
    </Columns>
  );
}

/** The search's page: `/search?q=refund`, so a search can be linked to. */
export function Search() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const hits = searchEntries(ENTRIES, query);
  // A topic is picked for one search, and the next starts with all of them.
  const [picked, setPicked] = useState<{ query: string; topic: string | null }>(
    { query, topic: null }
  );
  const topic = picked.query === query ? picked.topic : null;
  const shown = hits.filter(hit => !topic || hit.entry.group === topic);
  useTitle(query ? `Search: ${query}` : 'Search');
  return (
    <>
      <Section bgColor="scheme-main-bis" py="5">
        <Container>
          <Trail here="Search" />
          <Title as="h1" textSize="3">
            Search help
          </Title>
          <SearchForm initial={query} />
        </Container>
      </Section>
      <Section>
        <Container>
          {/* Always here, so a screen reader hears each new count. */}
          <Paragraph role="status" mb={query ? '4' : undefined}>
            {query &&
              `${shown.length} ${shown.length === 1 ? 'answer' : 'answers'} for “${query}”`}
          </Paragraph>
          {query ? (
            <Results
              query={query}
              hits={hits}
              shown={shown}
              topic={topic}
              onTopic={next => setPicked({ query, topic: next })}
            />
          ) : (
            <>
              <Paragraph mb="4">
                What do you want to know? Try one of these.
              </Paragraph>
              <Buttons>
                {TRIES.map(words => (
                  <Button
                    key={words}
                    as={RouterLink}
                    to={`/search?q=${words}`}
                    isRounded
                  >
                    {words}
                  </Button>
                ))}
              </Buttons>
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
