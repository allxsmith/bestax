import { Link as RouterLink } from 'react-router';
import { Block, Link, Paragraph, Strong, Title } from '@allxsmith/bestax-bulma';
import { Kicker } from '../blocks/article';
import { sectionOf, writerOf, type Story } from '../content';
import { StoryArt } from './StoryArt';

/**
 * The front page's lead: the story's art wide, then its title a size above
 * every other on the page. The post-list block's cards are one size, and
 * its featured post puts the words beside the art, so the lead is built
 * here.
 */
export function LeadStory({ story }: { story: Story }) {
  return (
    <article>
      <Block
        relative
        aspectRatio="16by9"
        radius="large"
        overflow="hidden"
        mb="4"
      >
        <Block overlay>
          <StoryArt story={story} />
        </Block>
      </Block>
      <Kicker>{sectionOf(story.section)?.label}</Kicker>
      <Title
        as="h1"
        textSize="1"
        textSizeMobile="3"
        textWeight="semibold"
        fontFamily="secondary"
        mb="3"
      >
        <Link as={RouterLink} to={`/stories/${story.slug}`} textColor="inherit">
          {story.title}
        </Link>
      </Title>
      <Paragraph textSize="5" fontFamily="secondary" mb="3">
        {story.dek}
      </Paragraph>
      <Paragraph textSize="7" textColor="grey">
        <Strong textWeight="medium">By {writerOf(story.writer)?.name}</Strong>
        {' · '}
        {story.length}
      </Paragraph>
    </article>
  );
}
