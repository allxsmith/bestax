import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { PostCard, PostList } from '../blocks/post-list';
import { LeadStory } from '../composites/LeadStory';
import { Letter } from '../composites/Letter';
import { MostRead } from '../composites/MostRead';
import { SectionTitle } from '../composites/SectionTitle';
import { toPost } from '../composites/StoryArt';
import { latest, storiesIn, storyOf } from '../content';

/**
 * The front page: the lead story big with two beside it, the latest, the
 * week's fiction beside the most read, and the Sunday letter.
 */
export function Home() {
  const lead = storyOf('the-last-lighthouse-keepers')!;
  const also = [
    storyOf('the-city-after-midnight')!,
    storyOf('learning-the-sky-again')!,
  ];
  const shown = new Set([lead, ...also].map(story => story.slug));
  const fiction = storiesIn('fiction');
  const news = latest()
    .filter(story => !shown.has(story.slug) && story.section !== 'fiction')
    .slice(0, 3);
  return (
    <Section>
      <Container>
        <Columns isDesktop gap="6">
          <Column size="8">
            <LeadStory story={lead} />
          </Column>
          <Column>
            <Paragraph
              textSize="7"
              textWeight="semibold"
              textTransform="uppercase"
              textColor="grey"
              mb="3"
            >
              Also this week
            </Paragraph>
            {also.map(story => (
              <Section key={story.slug} p="0" pb="5">
                <PostCard
                  post={toPost(story)}
                  family="secondary"
                  headingLevel="h2"
                />
              </Section>
            ))}
          </Column>
        </Columns>

        <Section px="0" pb="0" aria-labelledby="latest">
          <SectionTitle
            id="latest"
            link={{ label: 'All essays', to: '/sections/essays' }}
          >
            Latest
          </SectionTitle>
          <PostList
            posts={news.map(story => toPost(story))}
            family="secondary"
          />
        </Section>

        <Section px="0" pb="0">
          <Columns isDesktop gap="6">
            <Column size="8">
              <Section p="0" aria-labelledby="fiction">
                <SectionTitle
                  id="fiction"
                  link={{ label: 'All fiction', to: '/sections/fiction' }}
                >
                  Fiction
                </SectionTitle>
                <Columns>
                  {fiction.slice(0, 2).map(story => (
                    <Column key={story.slug} sizeTablet="half">
                      <PostCard post={toPost(story)} family="secondary" />
                    </Column>
                  ))}
                </Columns>
              </Section>
            </Column>
            <Column>
              <SectionTitle id="most-read">Most read</SectionTitle>
              <MostRead />
            </Column>
          </Columns>
        </Section>

        <Section px="0" pb="0">
          <Letter />
        </Section>
      </Container>
    </Section>
  );
}
