import { Link as RouterLink } from 'react-router';
import { Block, Flex, Link, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { PlayButton } from '../blocks/audio-player';
import type { Episode } from '../content';
import { EpisodeTile } from './EpisodeTile';
import { trackOf } from './track';

/**
 * An episode in a list: its tile, when it came out, its title as a link,
 * who is on it, a line about it from a tablet up, and a play button.
 */
export function EpisodeRow({
  episode,
  headingLevel = 'h3',
}: {
  episode: Episode;
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <Flex as="article" alignItems="center" gap="4">
      <EpisodeTile n={episode.n} />
      <Block mb="0" flexGrow="1">
        <Paragraph textSize="7" textColor="grey" mb="1">
          Season {episode.season} · {episode.dateLabel} · {episode.minutes} min
        </Paragraph>
        <Title as={headingLevel} textSize="5" textWeight="semibold" mb="1">
          <Link
            as={RouterLink}
            to={`/episodes/${episode.n}`}
            textColor="inherit"
          >
            {episode.title}
          </Link>
        </Title>
        <Paragraph
          textSize="7"
          textWeight="medium"
          textColor="primary"
          colorShade="on-scheme"
          mb="1"
        >
          with {episode.guest}
        </Paragraph>
        <Paragraph visibilityMobile="hidden" mb="0">
          {episode.text}
        </Paragraph>
      </Block>
      <PlayButton track={trackOf(episode)} isOutlined />
    </Flex>
  );
}
