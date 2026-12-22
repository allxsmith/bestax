import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Icon,
  Link,
  Section,
  TableOfContents,
} from '@allxsmith/bestax-bulma';
import { Article, ArticleTags, AuthorBox, PullQuote } from '../blocks/article';
import { PostList } from '../blocks/post-list';
import { SectionTitle } from '../composites/SectionTitle';
import { StoryArt, toPost } from '../composites/StoryArt';
import { StoryChart } from '../composites/StoryChart';
import { useTitle } from '../composites/useTitle';
import {
  headingId,
  latest,
  sectionOf,
  storyOf,
  writerOf,
  type Story,
} from '../content';
import { NotFound } from './NotFound';

/** Three more to read: the section's others first, then the newest. */
const readNext = (story: Story) =>
  [
    ...latest().filter(other => other.section === story.section),
    ...latest().filter(other => other.section !== story.section),
  ]
    .filter(other => other !== story)
    .slice(0, 3);

/**
 * A story's art over its words. A scene brings its own shape, and a line on
 * a tint has none, so it gets a box to fill, about as wide as the words.
 */
function Cover({ story }: { story: Story }) {
  if (!('quote' in story.art)) return <StoryArt story={story} />;
  return (
    <Columns isCentered>
      <Column sizeDesktop="8">
        <Block
          relative
          aspectRatio="2by1"
          radius="large"
          overflow="hidden"
          mb="0"
        >
          <Block overlay>
            <StoryArt story={story} />
          </Block>
        </Block>
      </Column>
    </Columns>
  );
}

/** Listen, copy the link and save. Saving lasts as long as the page. */
function Actions({ story }: { story: Story }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const copy = () => {
    void navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };
  return (
    <Buttons mb="0">
      {story.audio && (
        <Button as={RouterLink} to="/sections/audio" size="small" isRounded>
          <Icon name="headphones" />
          <span>Listen</span>
        </Button>
      )}
      <Button size="small" isRounded onClick={copy}>
        <Icon name={copied ? 'check' : 'link'} />
        <span role="status">{copied ? 'Link copied' : 'Copy link'}</span>
      </Button>
      <Button
        size="small"
        isRounded
        aria-pressed={saved}
        onClick={() => setSaved(!saved)}
      >
        <Icon name="bookmark" variant={saved ? 'solid' : 'regular'} />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </Button>
    </Buttons>
  );
}

/**
 * A story: its head and art, the words with a contents rail beside them on
 * the desktop, its topics, its writer, and three more to read.
 */
export function StoryPage() {
  const { slug = '' } = useParams();
  const story = storyOf(slug);
  useTitle(story?.title);
  if (!story) return <NotFound />;
  const writer = writerOf(story.writer)!;
  const section = sectionOf(story.section)!;
  const headings = story.body.flatMap(part => ('h' in part ? [part.h] : []));
  return (
    <>
      <Section>
        <Container>
          <Article
            // A story's page is a new article, so the contents rail starts over.
            key={story.slug}
            family="secondary"
            size="medium"
            dropCap
            kicker={
              <Link
                as={RouterLink}
                to={`/sections/${section.id}`}
                textColor="inherit"
              >
                {section.label}
              </Link>
            }
            meta={story.longRead ? 'Long read' : undefined}
            title={story.title}
            dek={story.dek}
            byline={{
              name: writer.name,
              line: `${story.dateLabel} · ${story.length}`,
              avatar: (
                <Avatar name={writer.name} size="48x48" color="primary" />
              ),
            }}
            actions={<Actions story={story} />}
            cover={<Cover story={story} />}
            caption={story.caption}
            rail={
              headings.length > 2 ? (
                <TableOfContents
                  isSticky
                  labels={{ title: 'In this story' }}
                  items={headings.map(heading => ({
                    id: headingId(heading),
                    label: heading,
                  }))}
                />
              ) : undefined
            }
            footer={
              <>
                <ArticleTags tags={story.topics} />
                <AuthorBox
                  name={writer.name}
                  avatar={
                    <Avatar name={writer.name} size="64x64" color="primary" />
                  }
                  more={
                    <Link
                      as={RouterLink}
                      to={`/writers/${writer.id}`}
                      textWeight="medium"
                      textColor="primary"
                      colorShade="on-scheme"
                    >
                      More from {writer.name.split(' ')[0]}{' '}
                      <Icon name="arrow-right" size="small" />
                    </Link>
                  }
                >
                  {writer.short}
                </AuthorBox>
              </>
            }
          >
            {story.body.map((part, index) =>
              'p' in part ? (
                <p key={index}>{part.p}</p>
              ) : 'h' in part ? (
                <h2 key={index} id={headingId(part.h)}>
                  {part.h}
                </h2>
              ) : 'quote' in part ? (
                <PullQuote key={index} cite={part.cite}>
                  {part.quote}
                </PullQuote>
              ) : (
                <StoryChart key={index} name={part.chart} />
              )
            )}
          </Article>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis" aria-labelledby="read-next">
        <Container>
          <SectionTitle id="read-next">Read next</SectionTitle>
          <PostList
            posts={readNext(story).map(other => toPost(other))}
            family="secondary"
            headingLevel="h3"
          />
        </Container>
      </Section>
    </>
  );
}
