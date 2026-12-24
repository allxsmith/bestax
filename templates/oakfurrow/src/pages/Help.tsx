import { useMemo, useState } from 'react';
import {
  Link,
  useLocation,
  useSearchParams,
  type Location,
} from 'react-router';
import {
  Block,
  Box,
  Cell,
  Container,
  Grid,
  Input,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { Marked, searchEntries } from '../blocks/site-search';
import { ANSWERS, TOPICS } from '../data/help';

/** The help center: a search over every answer, and the topics. */
export function Help() {
  // In the address too, so Back from an answer comes back to its results. The
  // address changes a moment after the typing, so the field keeps its own copy.
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation() as Location<{ typed?: true } | null>;
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [visit, setVisit] = useState(key);
  if (visit !== key) {
    setVisit(key);
    // Another visit, such as the header's Help link, brings its own search.
    if (!state?.typed) setQuery(params.get('q') ?? '');
  }
  const typed = query.trim();
  const hits = useMemo(
    () => (typed ? searchEntries(ANSWERS, typed) : []),
    [typed]
  );
  return (
    <>
      <Section>
        <Container textAlign="centered">
          <Title as="h1" textSize="1" textSizeMobile="2" textWeight="bold">
            How can we help?
          </Title>
          <Block mx="auto" style={{ maxWidth: '36rem' }}>
            <Input
              type="search"
              aria-label="Search the help center"
              placeholder="Try passkey or tax"
              size="medium"
              iconLeftName="magnifying-glass"
              autoComplete="off"
              value={query}
              onChange={({ target: { value } }) => {
                setQuery(value);
                setParams(value ? { q: value } : {}, {
                  replace: true,
                  preventScrollReset: true,
                  state: { typed: true },
                });
              }}
            />
          </Block>
          <Paragraph role="status" textSize="7">
            {typed &&
              (hits.length
                ? `${hits.length} ${hits.length === 1 ? 'answer' : 'answers'}`
                : `Nothing about "${typed}". Try another word, or pick a topic.`)}
          </Paragraph>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container>
          {hits.length > 0 ? (
            <Box>
              {hits.map(({ entry, text }) => (
                <Block key={entry.to} mb="5">
                  <Title as="h2" textSize="5" mb="1">
                    <Link to={entry.to}>
                      <Marked text={entry.title} query={typed} />
                    </Link>
                  </Title>
                  <Paragraph textSize="7">{entry.group}</Paragraph>
                  {text && (
                    <Paragraph>
                      <Marked text={text} query={typed} />
                    </Paragraph>
                  )}
                </Block>
              ))}
            </Box>
          ) : (
            <Grid
              isFixed
              fixedCols={1}
              fixedColsTablet={2}
              fixedColsDesktop={3}
              gap={5}
            >
              {TOPICS.map(({ slug, icon, title, text, questions }) => (
                <Cell key={slug}>
                  <Box fullHeight>
                    <IconTile name={icon} />
                    <Title as="h2" textSize="5" mt="4" mb="1">
                      <Link to={`/help/${slug}`}>{title}</Link>
                    </Title>
                    <Paragraph>{text}</Paragraph>
                    <Paragraph mt="3" textSize="7">
                      {questions.length} answers
                    </Paragraph>
                  </Box>
                </Cell>
              ))}
            </Grid>
          )}
        </Container>
      </Section>
    </>
  );
}
