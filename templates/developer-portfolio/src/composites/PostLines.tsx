import { Link as RouterLink } from 'react-router';
import { Block, Flex, Link, Span, Tag, Title } from '@allxsmith/bestax-bulma';
import { dayLine, type Post } from '../content';

/** Posts, a line each: the day, the title, then the topic and the minutes. */
export function PostLines({
  posts,
  headingLevel = 'h3',
}: {
  posts: Post[];
  headingLevel?: 'h3' | 'h4';
}) {
  return (
    <div>
      {posts.map(post => (
        <Block key={post.slug} className="post-line" py="4" mb="0">
          <Flex flexWrap="wrap" alignItems="center" columnGap="5" rowGap="1">
            <Span className="post-line-day" textSize="7" fontFamily="monospace">
              <time dateTime={post.date}>{dayLine(post.date)}</time>
            </Span>
            <Title
              as={headingLevel}
              className="post-line-title"
              textSize="5"
              textWeight="semibold"
              mb="0"
            >
              <Link
                as={RouterLink}
                to={`/writing/${post.slug}`}
                textColor="inherit"
              >
                {post.title}
              </Link>
            </Title>
            <Flex alignItems="center" gap="2" textSize="7">
              <Tag>{post.topic}</Tag>
              <span>{post.minutes} min read</span>
            </Flex>
          </Flex>
        </Block>
      ))}
    </div>
  );
}
