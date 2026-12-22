import { Link as RouterLink } from 'react-router';
import { Flex, Link, Span, Title } from '@allxsmith/bestax-bulma';
import { Kicker } from '../blocks/article';
import { mostRead, sectionOf, writerOf } from '../content';

/**
 * The week's five most read stories. Each one's rank is its own big
 * numeral, so the list carries no markers of its own.
 */
export function MostRead() {
  return (
    <Flex as="ul" flexDirection="column" gap="5" aria-labelledby="most-read">
      {mostRead(5).map((story, index) => (
        <li key={story.slug}>
          <Flex gap="4">
            <Span
              textSize="2"
              textWeight="semibold"
              fontFamily="secondary"
              textColor="primary"
              colorShade="on-scheme"
            >
              {index + 1}
            </Span>
            <span>
              <Kicker>{sectionOf(story.section)?.label}</Kicker>
              <Title
                as="h3"
                textSize="5"
                textWeight="semibold"
                fontFamily="secondary"
                mb="1"
              >
                <Link
                  as={RouterLink}
                  to={`/stories/${story.slug}`}
                  textColor="inherit"
                >
                  {story.title}
                </Link>
              </Title>
              <Span textSize="7" textColor="grey">
                {writerOf(story.writer)?.name}
              </Span>
            </span>
          </Flex>
        </li>
      ))}
    </Flex>
  );
}
