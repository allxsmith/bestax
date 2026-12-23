import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Buttons,
  Button,
  Card,
  Cell,
  Column,
  Columns,
  Container,
  Grid,
  Hero,
  Icon,
  Link,
  Paragraph,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { ArticleLink } from '../composites/ArticleLink';
import { BookingLookup } from '../composites/BookingLookup';
import { ContactCards } from '../composites/ContactCards';
import { FlightLookup } from '../composites/FlightLookup';
import { SearchForm } from '../composites/SearchForm';
import { useTitle } from '../composites/useTitle';
import { POPULAR, SITE, TOPICS, TRIES, articlesIn } from '../content';
import { JetDawn } from '../scenes/jet-dawn';

/** The front page: the search, the two things people check, then the topics. */
export function Home() {
  useTitle();
  return (
    <>
      {/* A dawn sky in both schemes, so its words are dark in both. */}
      <Hero
        size="medium"
        relative
        overflow="clipped"
        bgColor="primary"
        backgroundColorShade="80"
      >
        <Block overlay mb="0" visibilityMobile="hidden">
          <JetDawn fit="cover" />
        </Block>
        <Hero.Body relative>
          <Container>
            <Columns isCentered>
              <Column sizeDesktop="7" textAlign="centered">
                <Title
                  as="h1"
                  textSize="1"
                  textSizeMobile="2"
                  textColor="black"
                  mb="3"
                >
                  How can we help?
                </Title>
                <SubTitle as="p" textSize="5" textColor="black">
                  {SITE.line}
                </SubTitle>
                <SearchForm />
                <Buttons isCentered mt="4">
                  {TRIES.map(words => (
                    <Button
                      key={words}
                      as={RouterLink}
                      to={`/search?q=${words}`}
                      size="small"
                      isRounded
                    >
                      {words}
                    </Button>
                  ))}
                </Buttons>
              </Column>
            </Columns>
            {/* A phone has no room for words over the airliner. */}
            <Block
              mt="6"
              mb="0"
              radius="large"
              overflow="hidden"
              visibilityTablet="hidden"
            >
              {/* Closer in, with the plane and the sun both whole. */}
              <JetDawn style={{ width: '160%', marginLeft: '-60%' }} />
            </Block>
          </Container>
        </Hero.Body>
      </Hero>

      <Section>
        <Container>
          <Columns>
            <Column>
              <FlightLookup />
            </Column>
            <Column>
              <BookingLookup />
            </Column>
          </Columns>

          <Title as="h2" textSize="3" mt="6">
            Browse by topic
          </Title>
          <Grid
            isFixed
            fixedCols={1}
            fixedColsTablet={2}
            fixedColsDesktop={3}
            gap={5}
          >
            {TOPICS.map(topic => {
              const count = articlesIn(topic.id).length;
              return (
                <Cell key={topic.id}>
                  <Card fullHeight>
                    <Card.Content>
                      <IconTile name={topic.icon} />
                      <Title as="h3" textSize="5" mt="4" mb="2">
                        <Link
                          as={RouterLink}
                          to={`/topics/${topic.id}`}
                          textColor="inherit"
                        >
                          {topic.title}
                        </Link>
                      </Title>
                      <Paragraph mb="2">{topic.text}</Paragraph>
                      <Paragraph textSize="7">
                        <Icon name="file-lines" size="small" /> {count}{' '}
                        {count === 1 ? 'answer' : 'answers'}
                      </Paragraph>
                    </Card.Content>
                  </Card>
                </Cell>
              );
            })}
          </Grid>

          <Title as="h2" textSize="3" mt="6">
            Popular answers
          </Title>
          <Columns gap="6">
            {[0, 1].map(side => (
              <Column key={side}>
                {POPULAR.filter((_, at) => at % 2 === side).map(article => (
                  <ArticleLink key={article.slug} article={article} />
                ))}
              </Column>
            ))}
          </Columns>

          <Box bgColor="scheme-main-bis" shadow="shadowless" mt="6" p="6">
            <Title as="h2" textSize="4" mb="3">
              Still need help?
            </Title>
            <SubTitle as="p" textSize="6">
              A person on our team will help, in English, Spanish or French.
            </SubTitle>
            <ContactCards />
          </Box>
        </Container>
      </Section>
    </>
  );
}
