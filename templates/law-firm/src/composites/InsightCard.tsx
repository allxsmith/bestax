import { Link as RouterLink } from 'react-router';
import {
  Box,
  Flex,
  Link,
  Media,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { areaOf, attorneyOf, type AreaSlug, type Insight } from '../content';
import { Initials } from './Initials';

/** An area's name as a Tag in the firm's gold. */
export function AreaTag({ area }: { area: AreaSlug }) {
  return (
    <Tag backgroundColor="warning" backgroundColorShade="soft">
      <Span textColor="warning" colorShade="bold">
        {areaOf(area).short}
      </Span>
    </Tag>
  );
}

/** Who wrote an article, with their title and how long it takes to read. */
export function Writer({
  insight,
  size = 32,
}: {
  insight: Insight;
  size?: number;
}) {
  const writer = attorneyOf(insight.author);
  if (!writer) return null;
  return (
    <Media display="flex" alignItems="center">
      <Media.Left mr="3">
        <Initials name={writer.name} size={size} />
      </Media.Left>
      <Media.Content textSize="7">
        <Strong display="block">{writer.name}</Strong>
        {writer.title} · {insight.minutes} min read
      </Media.Content>
    </Media>
  );
}

/** An article in the list. The newest is drawn large. */
export function InsightCard({
  insight,
  isLarge,
  headingLevel = 'h3',
}: {
  insight: Insight;
  isLarge?: boolean;
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <Box
      className="is-bordered"
      hasShadow={false}
      fullHeight
      mb="0"
      p={isLarge ? '6' : '5'}
      display="flex"
      flexDirection="column"
    >
      <Flex alignItems="center" flexWrap="wrap" gap="2">
        <AreaTag area={insight.area} />
        <Span textSize="7" textColor="grey">
          {insight.date}
        </Span>
      </Flex>
      <Title as={headingLevel} textSize={isLarge ? '3' : '5'} mt="3" mb="2">
        <Link
          as={RouterLink}
          to={`/insights/${insight.slug}`}
          textColor="inherit"
        >
          {insight.title}
        </Link>
      </Title>
      <Paragraph mb="5" textSize={isLarge ? '5' : undefined}>
        {insight.excerpt}
      </Paragraph>
      <Box p="0" mt="auto" mb="0" hasShadow={false} bgColor="inherit">
        <Writer insight={insight} />
      </Box>
    </Box>
  );
}
