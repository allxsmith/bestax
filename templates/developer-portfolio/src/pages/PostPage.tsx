import { Link as RouterLink, useParams } from 'react-router';
import {
  Breadcrumb,
  Column,
  Columns,
  Container,
  Flex,
  Link,
  Section,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { AuthorBox } from '../blocks/article';
import { NightBand } from '../composites/PageBand';
import { PostBody } from '../composites/PostBody';
import { useTitle } from '../composites/useTitle';
import { SITE, dayLine, postAt } from '../content';
import { NotFound } from './NotFound';

/** One post, with its parts beside it from the desktop up. */
export function PostPage() {
  const { slug } = useParams();
  const post = postAt(slug);
  useTitle(post ? post.title : 'Page not found');
  if (!post) return <NotFound />;
  const parts = post.body.flatMap(piece =>
    'h' in piece ? [{ id: piece.id, label: piece.h }] : []
  );
  return (
    <>
      <NightBand>
        <Columns>
          <Column sizeDesktop="8">
            <Breadcrumb className="on-night" aria-label="Where you are">
              <li>
                <RouterLink to="/writing">Writing</RouterLink>
              </li>
              <li className="is-active">
                <a href="#post" aria-current="page">
                  {post.topic}
                </a>
              </li>
            </Breadcrumb>
            <Title
              as="h1"
              id="post"
              textSize="1"
              textSizeMobile="2"
              textWeight="bold"
              textColor="white"
            >
              {post.title}
            </Title>
            <Flex
              flexWrap="wrap"
              columnGap="4"
              rowGap="1"
              fontFamily="monospace"
              textColor="primary"
              colorShade="90"
            >
              <time dateTime={post.date}>{dayLine(post.date)}</time>
              <span>{post.minutes} min read</span>
            </Flex>
          </Column>
        </Columns>
      </NightBand>
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              <article aria-labelledby="post">
                <PostBody lead={post.lead} body={post.body} />
              </article>
              <AuthorBox
                name={SITE.name}
                more={
                  <Link
                    as={RouterLink}
                    to="/about"
                    textColor="primary"
                    colorShade="on-scheme"
                  >
                    More about me
                  </Link>
                }
              >
                Developer-tools engineer. Maintains changelark and kettlecache.
              </AuthorBox>
            </Column>
            <Column visibilityTouch="hidden">
              <TableOfContents
                key={post.slug}
                isSticky
                items={parts}
                labels={{ title: 'On this page' }}
              />
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
