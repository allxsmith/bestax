import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { TOPICS, idOf, topicOf } from '../data/help';

export function topicLoader({ params }: LoaderFunctionArgs) {
  const topic = topicOf(params.topic);
  if (!topic) throw data("That topic isn't here.", { status: 404 });
  return { slug: topic.slug };
}

/** A topic's questions, all open, so a link and a print show every answer. */
export function HelpTopic() {
  const topic = topicOf(useLoaderData<typeof topicLoader>().slug)!;
  return (
    <Section>
      <Container>
        <Breadcrumb separator="arrow" size="small" mb="5">
          <li>
            <Link to="/help">Help</Link>
          </li>
          <li className="is-active">
            <a aria-current="page">{topic.title}</a>
          </li>
        </Breadcrumb>
        <Columns gap="6">
          <Column sizeDesktop="3" displayTouch="none">
            <TableOfContents
              key={topic.slug}
              isSticky
              offset={80}
              items={topic.questions.map(({ question }) => ({
                id: idOf(question),
                label: question,
              }))}
            />
          </Column>
          <Column sizeDesktop="6">
            <Title as="h1" textSize="2" mb="2">
              {topic.title}
            </Title>
            <Paragraph textSize="5" mb="6">
              {topic.text}
            </Paragraph>
            {topic.questions.map(({ question, answer }) => (
              <Block key={question} mb="6">
                <Title
                  as="h2"
                  id={idOf(question)}
                  textSize="4"
                  mb="2"
                  style={{ scrollMarginTop: '5rem' }}
                >
                  {question}
                </Title>
                <Paragraph>{answer}</Paragraph>
              </Block>
            ))}
          </Column>
          <Column sizeDesktop="3">
            <Box>
              <Title as="h2" textSize="6" mb="3">
                Other topics
              </Title>
              {TOPICS.filter(({ slug }) => slug !== topic.slug).map(
                ({ slug, title }) => (
                  <Block key={slug} mb="3">
                    <Link to={`/help/${slug}`}>{title}</Link>
                  </Block>
                )
              )}
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
