import { Link as RouterLink } from 'react-router';
import {
  Box,
  Cell,
  Flex,
  Grid,
  Block,
  Button,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { CONTACT } from '../content';

/** The ways to reach a person, side by side or stacked beside a page. */
export function ContactCards({
  stacked,
  ways = CONTACT,
}: {
  stacked?: boolean;
  ways?: typeof CONTACT;
}) {
  return (
    <Grid
      isFixed
      fixedCols={1}
      fixedColsTablet={stacked ? undefined : 2}
      gap={4}
    >
      {ways.map(way => (
        <Cell key={way.title}>
          <Box fullHeight>
            <Flex gap="4">
              <IconTile name={way.icon} />
              <Block mb="0">
                <Title as="h3" textSize="6" mb="1">
                  {way.title}
                </Title>
                <Paragraph mb="3">{way.text}</Paragraph>
                {way.to ? (
                  <Button as={RouterLink} to={way.to} size="small">
                    {way.action}
                  </Button>
                ) : (
                  <Button as="a" href={way.href} size="small">
                    {way.action}
                  </Button>
                )}
              </Block>
            </Flex>
          </Box>
        </Cell>
      ))}
    </Grid>
  );
}
