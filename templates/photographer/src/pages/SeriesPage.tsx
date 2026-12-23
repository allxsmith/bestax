import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Content,
  DescriptionList,
  Icon,
  Link,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PhotoHero } from '../composites/PhotoHero';
import { PhotoLink } from '../composites/PhotoLink';
import { PhotoWall } from '../composites/PhotoWall';
import { useTitle } from '../composites/useTitle';
import { Over } from '../composites/Words';
import { SERIES, photosIn, seriesAt, seriesLine } from '../content';
import { NotFound } from './NotFound';

/** One series: its story, how it was made, its photographs, and the next one. */
export function SeriesPage() {
  const { slug } = useParams();
  const series = seriesAt(slug);
  useTitle(series ? series.name : 'Page not found');
  if (!series) return <NotFound />;
  const next = SERIES[(SERIES.indexOf(series) + 1) % SERIES.length];
  return (
    <>
      <PhotoHero drawing={series.cover} label={`The cover of ${series.name}`}>
        <Link as={RouterLink} to="/work" textColor="white">
          <Icon name="arrow-left" size="small" /> All work
        </Link>
        <Title
          as="h1"
          textSize="1"
          textSizeMobile="2"
          fontFamily="secondary"
          textWeight="medium"
          textColor="white"
          mt="4"
          mb="2"
        >
          {series.name}
        </Title>
        <Paragraph textColor="white">{seriesLine(series.slug)}</Paragraph>
      </PhotoHero>
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              <Paragraph textSize="4" fontFamily="secondary" mb="5">
                {series.lead}
              </Paragraph>
              <Content size="medium">
                {series.story.map(words => (
                  <p key={words}>{words}</p>
                ))}
              </Content>
            </Column>
            <Column>
              <Box>
                <DescriptionList hasDividers mb="4">
                  {series.facts.map(({ label, value }) => (
                    <DescriptionList.Item
                      key={label}
                      label={label}
                      value={value}
                    />
                  ))}
                </DescriptionList>
                <Button
                  as={RouterLink}
                  to="/prints"
                  color="primary"
                  isFullwidth
                >
                  <Icon name="image" />
                  <span>See the prints</span>
                </Button>
              </Box>
            </Column>
          </Columns>
          <Block mt="6">
            <PhotoWall
              key={series.slug}
              photos={photosIn(series.slug)}
              label={series.name}
              isWide={photosIn(series.slug).length % 3 === 0}
            />
          </Block>
          <PhotoLink
            to={`/work/${next.slug}`}
            drawing={next.cover}
            shape="strip"
          >
            <Over onPhoto>Next series</Over>
            <Title
              as="h2"
              textSize="4"
              fontFamily="secondary"
              textWeight="medium"
              textColor="white"
              mb="0"
            >
              {next.name} <Icon name="arrow-right" size="small" ml="2" />
            </Title>
          </PhotoLink>
        </Container>
      </Section>
    </>
  );
}
