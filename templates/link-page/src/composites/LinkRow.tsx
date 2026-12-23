import { Link as RouterLink } from 'react-router';
import { Box, Flex, Icon, Link, Span } from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';

/** One of the page's links: a whole row to press, with a line under its name. */
export function LinkRow({
  to,
  icon,
  title,
  line,
  isPrimary,
}: {
  to: string;
  icon: string;
  title: string;
  line: string;
  /** The one link that matters most, filled with the look's color. */
  isPrimary?: boolean;
}) {
  return (
    <Link
      as={RouterLink}
      to={to}
      className="link-row"
      display="block"
      textColor="inherit"
      mb="3"
    >
      <Box
        p="3"
        bgColor={isPrimary ? 'primary' : undefined}
        textColor={isPrimary ? 'white' : undefined}
      >
        <Flex alignItems="center" gap="4">
          <IconTile name={icon} />
          <Span flexGrow="1">
            <Span display="block" textWeight="semibold">
              {title}
            </Span>
            <Span display="block" textSize="7">
              {line}
            </Span>
          </Span>
          <Icon name="chevron-right" size="small" mr="2" />
        </Flex>
      </Box>
    </Link>
  );
}
