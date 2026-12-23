import { Link as RouterLink } from 'react-router';
import {
  Box,
  Icon,
  IconText,
  Link,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { attorneysIn, type Area } from '../content';

/** A practice area: its icon on the firm's navy, its name as a link, a line and its team. */
export function AreaCard({
  area,
  hasTeam,
}: {
  area: Area;
  /** Adds how many attorneys work in it. */
  hasTeam?: boolean;
}) {
  return (
    <Box
      className="is-bordered"
      hasShadow={false}
      fullHeight
      mb="0"
      p="5"
      display="flex"
      flexDirection="column"
      alignItems="flex-start"
    >
      <Icon
        name={area.icon}
        size="large"
        textSize="4"
        radius="large"
        bgColor="primary"
        backgroundColorShade="15"
        textColor="warning"
      />
      <Title as="h3" textSize="5" mt="4" mb="2">
        {area.title}
      </Title>
      <Paragraph mb="4">{area.text}</Paragraph>
      {hasTeam && (
        <IconText
          display="inline-flex"
          alignItems="center"
          textSize="7"
          textColor="grey"
          mb="4"
          iconProps={{ name: 'user-tie', size: 'small' }}
        >
          {attorneysIn(area.slug).length} attorneys
        </IconText>
      )}
      <Link
        as={RouterLink}
        to={`/practice-areas/${area.slug}`}
        textSize="7"
        textWeight="semibold"
        textColor="primary"
        colorShade="on-scheme"
        mt="auto"
      >
        Learn more
        <Span visibility="sr-only"> about {area.title.toLowerCase()}</Span>{' '}
        <Icon name="arrow-right" size="small" />
      </Link>
    </Box>
  );
}
