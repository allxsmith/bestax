import { Link } from 'react-router';
import {
  Box,
  Column,
  Columns,
  Flex,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import type { Article } from '../data/content.ts';
import { fullMonthDay } from '../data/dates.ts';
import { NewsArt } from './NewsArt.tsx';

/** A news category's Tag, in the color its articles take. */
export function CategoryTag({ article }: { article: Article }) {
  return article.tone === 'grey' ? (
    <Tag>{article.category}</Tag>
  ) : (
    <PaleTag color={article.tone}>{article.category}</PaleTag>
  );
}

/**
 * A news article as a card: its drawing, then its
 * category, its date, its title as a link and a line of summary. `big` is
 * the newest article's, with the drawing beside the words from a tablet up.
 */
export function NewsCard({
  article,
  big,
  level = 'h3',
}: {
  article: Article;
  big?: boolean;
  level?: 'h2' | 'h3';
}) {
  const art = <NewsArt scene={article.scene} still={!big} isTall={big} />;
  const words = (
    <Box shadow="shadowless" radius="radiusless" mb="0" p="5">
      <Flex alignItems="center" gap="2" mb="2">
        <CategoryTag article={article} />
        <Span textSize="7" textColor="grey">
          {fullMonthDay(article.date)}
        </Span>
      </Flex>
      <Title as={level} textSize={big ? '4' : '5'} mb="2">
        <Link to={`/news/${article.slug}`}>{article.title}</Link>
      </Title>
      <Paragraph textSize={big ? undefined : '7'}>{article.summary}</Paragraph>
    </Box>
  );
  return (
    <Box role="article" p="0" mb="0" overflow="clipped" fullHeight>
      {big ? (
        <Columns gap="0" mb="0">
          <Column sizeTablet="two-fifths">{art}</Column>
          <Column>{words}</Column>
        </Columns>
      ) : (
        <>
          {art}
          {words}
        </>
      )}
    </Box>
  );
}
