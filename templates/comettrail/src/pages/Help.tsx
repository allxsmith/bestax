import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile, SoftTag } from '../blocks/marketing-kit';
import { SearchButton } from '../blocks/site-search';
import { ARTICLES, TOPICS, helpPath, type HelpTopic } from '../data/help';

/** The help center: a search, and every page by topic. */
export function Help() {
  return (
    <>
      <Band tone="soft" aria-labelledby="help-title">
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="7" textAlign="centered">
            <SoftTag icon="life-ring" isRounded>
              Help center
            </SoftTag>
            <Title
              as="h1"
              id="help-title"
              textSize="1"
              textSizeMobile="2"
              mt="3"
              mb="5"
            >
              How can we help?
            </Title>
            <SearchButton label="Search help" size="medium" isFullwidth />
            <Paragraph mt="3">
              {ARTICLES.length} short pages, all about this demo.
            </Paragraph>
          </Column>
        </Columns>
      </Band>
      <Band aria-label="Topics">
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={3}
          gap={5}
        >
          {TOPICS.map(topic => (
            <Cell key={topic.id}>
              <Topic topic={topic} />
            </Cell>
          ))}
          <Cell>
            <Box
              bgColor="primary"
              backgroundColorShade="soft"
              hasShadow={false}
              style={{ height: '100%' }}
            >
              <Title as="h2" textSize="5" mb="2">
                Something looks wrong?
              </Title>
              <Paragraph mb="4">
                Freeze the card, sign out everywhere else, then look through
                your orders.
              </Paragraph>
              <Button as={Link} to="/security#wrong">
                What to do first
              </Button>
            </Box>
          </Cell>
        </Grid>
      </Band>
    </>
  );
}

function Topic({ topic }: { topic: HelpTopic }) {
  const { id, icon, title, text, articles } = topic;
  return (
    <Box
      id={id}
      style={{ height: '100%', scrollMarginTop: '1rem' }}
      role="group"
      aria-labelledby={`${id}-title`}
    >
      <Flex gap="4" alignItems="flex-start" mb="4">
        <IconTile name={icon} />
        <Block mb="0">
          <Title as="h2" id={`${id}-title`} textSize="5" mb="1">
            {title}
          </Title>
          <Paragraph textSize="7">{text}</Paragraph>
        </Block>
      </Flex>
      <ul>
        {articles.map(article => (
          <li key={article.slug}>
            <Link to={helpPath(article)}>
              <Flex
                justifyContent="space-between"
                alignItems="center"
                gap="3"
                py="2"
              >
                <Span>{article.title}</Span>
                <Icon name="chevron-right" size="small" />
              </Flex>
            </Link>
          </li>
        ))}
      </ul>
    </Box>
  );
}
