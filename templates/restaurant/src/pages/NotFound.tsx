import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile } from '../blocks/marketing-kit';
import { EmberBand } from '../composites/EmberBand';
import { PageIntro } from '../composites/PageIntro';

const PLACES = [
  ['/reserve', 'calendar-check', 'Book a table', 'Tables open 30 days ahead'],
  ['/menu', 'utensils', 'The menu', 'Dinner, brunch, drinks and dessert'],
  [
    '/private-dining',
    'champagne-glasses',
    'Private dining',
    'Rooms for 12 to 60 guests',
  ],
  ['/visit', 'location-dot', 'Visit us', 'Hours, parking and directions'],
] as const;

export function NotFound() {
  return (
    <>
      <EmberBand>
        <PageIntro
          icon="circle-question"
          crumb="Not found"
          title="This table has been cleared"
          text="The page you wanted isn't on the menu any more. It may have moved, or the link has a typo."
          actions={
            <>
              <Button as={RouterLink} to="/" color="primary">
                <Icon name="house" />
                <span>Back to the home page</span>
              </Button>
              <Button as={RouterLink} to="/menu" color="white" isOutlined>
                <Icon name="utensils" />
                <span>See the menu</span>
              </Button>
            </>
          }
        />
      </EmberBand>
      <Band tone="muted">
        <Paragraph textAlign="centered" textWeight="semibold" mb="4">
          Or try one of these
        </Paragraph>
        <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={4}>
          {PLACES.map(([to, icon, title, text]) => (
            <Cell key={to}>
              <Box mb="0">
                <Flex alignItems="center" gap="4">
                  <IconTile name={icon} />
                  <span>
                    <Link
                      as={RouterLink}
                      to={to}
                      display="block"
                      textWeight="semibold"
                    >
                      {title}
                    </Link>
                    <Span textColor="grey">{text}</Span>
                  </span>
                  <Icon
                    name="arrow-right"
                    ml="auto"
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                </Flex>
              </Box>
            </Cell>
          ))}
        </Grid>
      </Band>
    </>
  );
}
