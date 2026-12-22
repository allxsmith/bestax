import { Link } from 'react-router';
import {
  Box,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Article } from '../data/content.ts';
import { fullMonthDay } from '../data/dates.ts';
import { NightPanel } from './NightPanel.tsx';

/** A news category's Tag, in the color its articles take. */
export function CategoryTag({ article }: { article: Article }) {
  return article.tone === 'grey' ? (
    <Tag>{article.category}</Tag>
  ) : (
    <Tag color={article.tone} isLight>
      {article.category}
    </Tag>
  );
}

/**
 * A news article as a card: a night panel with the article's icon, then its
 * category, its date, its title as a link and a line of summary. `big` is
 * the newest article's, with the panel beside the words from a tablet up.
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
  const art = (
    <NightPanel py={big ? '6' : '5'} fullHeight={big}>
      <Flex justifyContent="center" alignItems="center" fullHeight={big}>
        <Icon
          name={article.icon}
          size="large"
          textSize="4"
          radius="rounded"
          bgColor="primary"
          backgroundColorShade="25"
          textColor="white"
        />
      </Flex>
    </NightPanel>
  );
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
