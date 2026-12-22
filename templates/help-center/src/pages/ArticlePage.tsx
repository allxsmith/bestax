import { useParams } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Content,
  Flex,
  Icon,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Feedback, OnThisPage } from '../blocks/doc-parts';
import { ArticleBody } from '../composites/ArticleBody';
import { ArticleLink } from '../composites/ArticleLink';
import { ContactCards } from '../composites/ContactCards';
import { Trail } from '../composites/Trail';
import { useTitle } from '../composites/useTitle';
import { articleOf, articlesIn, topicOf } from '../content';
import { NotFound } from './NotFound';

/** One answer: the short of it first, then the rest. */
export function ArticlePage() {
  const article = articleOf(useParams().slug);
  useTitle(article ? article.title : 'Page not found');
  if (!article) return <NotFound />;
  const topic = topicOf(article.topic);
  const related = articlesIn(article.topic)
    .filter(other => other !== article)
    .slice(0, 4);
  return (
    <Section>
      <Container>
        <Trail
          pages={
            topic ? [{ to: `/topics/${topic.id}`, label: topic.title }] : []
          }
          here={article.title}
        />
        <Columns isDesktop gap="6">
          <Column>
            <article className="help-article">
              <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
                {article.title}
              </Title>
              <Flex gap="4" flexWrap="wrap" textSize="7" mb="5">
                <Span>
                  <Icon name="calendar-days" size="small" /> Updated{' '}
                  {article.updated}
                </Span>
                <Span>
                  <Icon name="clock" size="small" /> {article.minutes} min read
                </Span>
              </Flex>
              <Box
                bgColor="primary"
                backgroundColorShade="soft"
                shadow="shadowless"
              >
                <Strong display="block" mb="2">
                  <Icon name="bolt" /> In short
                </Strong>
                <Content>
                  <ul>
                    {article.short.map(line => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </Content>
              </Box>
              <ArticleBody article={article} />
              <Block mt="6">
                <Feedback
                  key={article.slug}
                  question="Did this answer your question?"
                />
              </Block>
              {related.length > 0 && (
                <>
                  <Title as="h2" textSize="5" mt="6">
                    Related
                  </Title>
                  {related.map(other => (
                    <ArticleLink key={other.slug} article={other} />
                  ))}
                </>
              )}
            </article>
          </Column>
          <Column sizeDesktop="4" display="flex" flexDirection="column">
            {/* As tall as the article, so its contents stay in view. */}
            <Block visibilityTouch="hidden" flexGrow="1">
              <OnThisPage
                key={article.slug}
                items={article.parts.map(({ id, title }) => ({
                  id,
                  label: title,
                }))}
              >
                <ContactCards stacked />
              </OnThisPage>
            </Block>
            <Block visibilityDesktop="hidden">
              <ContactCards stacked />
            </Block>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
