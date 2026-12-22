import { useState } from 'react';
import { useParams } from 'react-router';
import {
  Columns,
  Column,
  Container,
  EmptyState,
  Flex,
  Icon,
  Level,
  Paragraph,
  Section,
  Select,
  Span,
  Strong,
  Tag,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Kicker } from '../blocks/article';
import { PostList } from '../blocks/post-list';
import { toPost } from '../composites/StoryArt';
import { useTitle } from '../composites/useTitle';
import { sectionOf, storiesIn, type SectionId } from '../content';
import { NotFound } from './NotFound';

const PER_PAGE = 4;

type Sort = 'newest' | 'oldest' | 'most-read';

const SORTS: Record<Sort, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  'most-read': 'Most read',
};

/**
 * A section: its head and topics, the editors' pick, then its stories as
 * rows, which the topics filter and the Select sorts, a page at a time.
 */
export function SectionPage() {
  const { section: id = '' } = useParams();
  const section = sectionOf(id);
  useTitle(section?.label);
  // The page's state belongs to one section, so it starts over in the next.
  return section ? (
    <SectionBody key={section.id} id={section.id} />
  ) : (
    <NotFound />
  );
}

function SectionBody({ id }: { id: SectionId }) {
  const section = sectionOf(id)!;
  const all = storiesIn(id);
  const topics = [...new Set(all.flatMap(story => story.topics))];
  const [topic, setTopic] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('newest');
  const [page, setPage] = useState(1);

  // The pick is the section's most read story, and leads the page until a
  // topic narrows the list.
  const pick = [...all].sort((a, b) => b.reads - a.reads)[0];
  const showPick = pick && !topic;
  const listed = all
    .filter(story => !topic || story.topics.includes(topic))
    .filter(story => !showPick || story !== pick)
    .sort((a, b) =>
      sort === 'most-read'
        ? b.reads - a.reads
        : sort === 'oldest'
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date)
    );
  const pages = Math.ceil(listed.length / PER_PAGE);
  const shown = listed.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const count = all.filter(
    story => !topic || story.topics.includes(topic)
  ).length;

  const pickTopic = (next: string | null) => {
    setTopic(next);
    setPage(1);
  };

  return (
    <>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Kicker>Section</Kicker>
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textWeight="semibold"
            fontFamily="secondary"
            isSpaced
          >
            {section.label}
          </Title>
          <Columns>
            <Column sizeTablet="8" sizeDesktop="7">
              <Paragraph textSize="5" fontFamily="secondary">
                {section.intro}
              </Paragraph>
            </Column>
          </Columns>
          <Flex role="group" aria-label="Topics" flexWrap="wrap" gap="2">
            <ToggleButton
              isRounded
              size="small"
              color="primary"
              pressed={topic === null}
              onPressedChange={() => pickTopic(null)}
            >
              All
            </ToggleButton>
            {topics.map(name => (
              <ToggleButton
                key={name}
                isRounded
                size="small"
                color="primary"
                pressed={topic === name}
                onPressedChange={pressed => pickTopic(pressed ? name : null)}
              >
                {name}
              </ToggleButton>
            ))}
          </Flex>
        </Container>
      </Section>
      <Section>
        <Container>
          {showPick && (
            <Paragraph mb="4">
              <Tag
                isRounded
                backgroundColor="warning"
                backgroundColorShade="soft"
              >
                <Icon
                  name="star"
                  size="small"
                  textColor="warning"
                  colorShade="on-scheme"
                />
                <Span textColor="warning" colorShade="on-scheme">
                  Editors’ pick
                </Span>
              </Tag>
            </Paragraph>
          )}
          {showPick && (
            <PostList
              posts={[
                {
                  ...toPost(pick),
                  category: undefined,
                  meta: `${pick.dateLabel.replace(/, \d+$/, '')} · ${pick.length}`,
                },
              ]}
              featured
              family="secondary"
              headingLevel="h2"
            />
          )}
          <Level isMobile mb="4">
            <Level.Left flexShrink="1">
              <Paragraph textSize="7" textColor="grey" role="status">
                <Strong>
                  {count} {count === 1 ? 'piece' : section.noun}
                </Strong>
                {topic ? ` on ${topic.toLowerCase()}` : ''},{' '}
                {SORTS[sort].toLowerCase()}
              </Paragraph>
            </Level.Left>
            <Level.Right>
              <Select
                aria-label="Sort"
                value={sort}
                onChange={event => {
                  setSort(event.target.value as Sort);
                  setPage(1);
                }}
              >
                {Object.entries(SORTS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Level.Right>
          </Level>
          {shown.length ? (
            <PostList
              layout="rows"
              posts={shown.map(story =>
                toPost(story, {
                  thumb: true,
                  category: `${section.label} · ${story.topics[0]}`,
                })
              )}
              family="secondary"
              headingLevel="h2"
              pagination={{
                total: pages,
                current: page,
                onPageChange: setPage,
              }}
            />
          ) : (
            <EmptyState
              icon={<Icon name="feather-pointed" />}
              title="That’s the whole list"
              description="The editors’ pick above is the only piece here so far."
            />
          )}
        </Container>
      </Section>
    </>
  );
}
