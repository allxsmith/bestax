import { useState } from 'react';
import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Box,
  Avatar,
  Breadcrumb,
  Content,
  Flex,
  Icon,
  IconButton,
  Link as TextLink,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Article } from '../blocks/article';
import { EventList } from '../blocks/event-list';
import { Band } from '../blocks/marketing-kit';
import { Note } from '../composites/Note';
import { StoryCover } from '../composites/StoryCover';
import {
  AHEAD,
  asItem,
  CATEGORIES,
  NEWS,
  sayDay,
  storyPath,
  type Story,
  bareName,
} from '../content';

export function storyLoader({ params }: LoaderFunctionArgs): Story {
  const story = NEWS.find(({ slug }) => slug === params.slug);
  if (!story) throw new Response('No such story', { status: 404 });
  return story;
}

function Actions() {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    // Emptied first, so a second copy is said again.
    setCopied('');
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied('Link copied');
    } catch {
      setCopied('Copy the link from the address bar');
    }
  };
  return (
    <Flex alignItems="center" gap="1">
      <Span role="status" textSize="7">
        {copied}
      </Span>
      <IconButton
        color="ghost"
        aria-label="Copy the link"
        icon={<Icon name="link" />}
        onClick={copy}
      />
      <IconButton
        color="ghost"
        aria-label="Print"
        icon={<Icon name="print" />}
        onClick={() => window.print()}
      />
    </Flex>
  );
}

export function NewsStory() {
  const story = useLoaderData<typeof storyLoader>();
  const { color } = CATEGORIES[story.category];
  const more = NEWS.filter(({ slug }) => slug !== story.slug).slice(0, 3);
  return (
    <Band>
      <Breadcrumb size="small">
        <li>
          <Link to="/">
            <Icon name="house" size="small" />
            <span>Home</span>
          </Link>
        </li>
        <li>
          <Link to="/news">News</Link>
        </li>
        <li className="is-active">
          <a aria-current="page" href="#main">
            {story.title}
          </a>
        </li>
      </Breadcrumb>
      {/* Keyed, so "Link copied" doesn't follow the reader to the next story. */}
      <Article
        key={story.slug}
        align="start"
        kicker={
          <Tag isRounded backgroundColor={color} backgroundColorShade="soft">
            <Span textColor={color} colorShade="bold">
              {story.category}
            </Span>
          </Tag>
        }
        meta={
          <Span textSize="7" textColor="grey">
            {sayDay(story.date, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Span>
        }
        title={story.title}
        byline={{
          name: story.by,
          line: story.role,
          avatar: (
            <Avatar
              name={bareName(story.by)}
              alt=""
              size="48x48"
              color="primary"
            />
          ),
        }}
        actions={<Actions />}
        cover={
          <Box
            shadow="shadowless"
            p="0"
            mb="0"
            overflow="hidden"
            aspectRatio="3by1"
          >
            <StoryCover story={story} />
          </Box>
        }
        aside={
          <>
            <Box>
              <Title as="h2" textSize="5" mb="4">
                Coming up
              </Title>
              <EventList
                label="Coming up"
                layout="lines"
                level="h3"
                items={AHEAD.slice(0, 4).map(asItem)}
              />
            </Box>
            <Box>
              <Title as="h2" textSize="5" mb="4">
                More news
              </Title>
              <Flex flexDirection="column" gap="2">
                {more.map(other => (
                  <div key={other.slug}>
                    <TextLink as={Link} to={storyPath(other)}>
                      {other.title}
                    </TextLink>
                    <Paragraph textSize="7" textColor="grey">
                      {sayDay(other.date)}, {other.category}
                    </Paragraph>
                  </div>
                ))}
              </Flex>
            </Box>
          </>
        }
      >
        {story.body.map(paragraph => (
          <Paragraph key={paragraph}>{paragraph}</Paragraph>
        ))}
        {story.list && (
          <Content>
            <Title as="h2" textSize="4">
              {story.list.title}
            </Title>
            <ul>
              {story.list.items.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Content>
        )}
        {story.note && (
          <Note icon={story.note.icon} title={story.note.title} tone="danger">
            {story.note.text}
          </Note>
        )}
        {story.end && <Paragraph mt="4">{story.end}</Paragraph>}
      </Article>
    </Band>
  );
}
