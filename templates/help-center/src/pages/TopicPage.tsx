import { Link as RouterLink, useLocation, useParams } from 'react-router';
import {
  Box,
  Block,
  Cell,
  Collapse,
  Collapses,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Link,
  ListItem,
  Section,
  Strong,
  SubTitle,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { DocsSidebar } from '../blocks/docs-sidebar';
import { IconTile } from '../blocks/marketing-kit';
import { ContactCards } from '../composites/ContactCards';
import { Trail } from '../composites/Trail';
import { useTitle } from '../composites/useTitle';
import { TOPICS, answerId, articlesIn, topicOf } from '../content';
import { NotFound } from './NotFound';

const NAV = [
  {
    label: 'Topics',
    items: TOPICS.map(topic => ({
      to: `/topics/${topic.id}`,
      label: topic.title,
    })),
  },
];

/** One topic: its answers in boxes, and the short ones on the page itself. */
export function TopicPage() {
  const topic = topicOf(useParams().topic);
  const { hash } = useLocation();
  useTitle(topic ? topic.title : 'Page not found');
  if (!topic) return <NotFound />;
  const articles = articlesIn(topic.id);
  const shelves = [...new Set(articles.map(article => article.shelf))];
  // The search links to one of them, which is then the one that's open.
  const asked = topic.questions.findIndex(
    ({ question }) => `#${answerId(question)}` === hash
  );
  return (
    <Section>
      <Container>
        <Trail here={topic.title} />
        <Columns isDesktop gap="6">
          <Column sizeDesktop="3" visibilityTouch="hidden">
            <nav aria-label="Topics">
              <DocsSidebar sections={NAV} />
            </nav>
          </Column>
          <Column>
            <Flex gap="4" mb="5">
              <IconTile name={topic.icon} />
              <Block mb="0">
                <Title as="h1" textSize="2" textSizeMobile="3" mb="2">
                  {topic.title}
                </Title>
                <SubTitle as="p" textSize="5">
                  {topic.text}
                </SubTitle>
              </Block>
            </Flex>
            <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={5}>
              {shelves.map(shelf => (
                <Cell key={shelf}>
                  <Box fullHeight>
                    <Title as="h2" textSize="6" mb="3">
                      {shelf}
                    </Title>
                    <UnorderedList>
                      {articles
                        .filter(article => article.shelf === shelf)
                        .map(article => (
                          <ListItem key={article.slug} mb="2">
                            <Link
                              as={RouterLink}
                              to={`/articles/${article.slug}`}
                            >
                              {article.title}
                            </Link>
                          </ListItem>
                        ))}
                    </UnorderedList>
                  </Box>
                </Cell>
              ))}
            </Grid>
            <Title as="h2" textSize="4" mt="6">
              Quick answers
            </Title>
            <Collapses key={topic.id + hash} defaultValue={Math.max(0, asked)}>
              {topic.questions.map(({ question, answer }) => (
                <Collapse
                  key={question}
                  id={answerId(question)}
                  bordered
                  mb="2"
                  trigger={
                    <Flex p="4" alignItems="center" gap="4">
                      <Strong>{question}</Strong>
                      <Icon name="chevron-down" ml="auto" />
                    </Flex>
                  }
                >
                  <Block p="4" pt="0">
                    {answer}
                  </Block>
                </Collapse>
              ))}
            </Collapses>
            <Title as="h2" textSize="4" mt="6">
              Can’t find it?
            </Title>
            <ContactCards />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
