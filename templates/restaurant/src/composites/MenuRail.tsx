import { Link } from 'react-router';
import {
  Box,
  Button,
  Flex,
  IconText,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { DietKey, type MenuTab } from '../blocks/menu';
import { MARKS } from '../content';

/** The tasting menu, or the wine pairing beside the drinks, in a soft Box. */
function Feature({ tab }: { tab: MenuTab }) {
  if (tab.value === 'drinks') {
    return (
      <Box shadow="shadowless" bgColor="primary" backgroundColorShade="soft">
        <IconTile name="wine-bottle" />
        <Title as="h3" textSize="4" textWeight="semibold" mt="4" mb="2">
          Let Theo pour
        </Title>
        <Paragraph>
          A glass picked for each course of the tasting menu, for $55 a guest.
        </Paragraph>
        <IconText
          iconProps={{
            name: 'bottle-droplet',
            textColor: 'primary',
            colorShade: 'on-scheme',
          }}
          display="inline-flex"
          flexWrap="nowrap"
          mt="3"
        >
          Bring your own for $25 a bottle.
        </IconText>
      </Box>
    );
  }
  return (
    <Box shadow="shadowless" bgColor="primary" backgroundColorShade="soft">
      <IconTile name="fire-flame-curved" />
      <Title as="h3" textSize="4" textWeight="semibold" mt="4" mb="2">
        Chef's tasting menu
      </Title>
      <Paragraph>
        Seven courses from the hearth, for the whole table, until 8:30 PM.
      </Paragraph>
      <Flex alignItems="baseline" gap="2" mt="4">
        <Title as="p" textSize="3" textWeight="semibold" mb="0">
          $95
        </Title>
        <span>a guest</span>
      </Flex>
      <Paragraph textColor="grey">Wine pairing $55 more</Paragraph>
      <Button as={Link} to="/reserve" color="primary" isFullwidth mt="4">
        <Icon name="calendar-check" />
        <span>Book the tasting menu</span>
      </Button>
    </Box>
  );
}

/** The column beside the menu: its feature, then what the marks mean. */
export function MenuRail({ tab }: { tab: MenuTab }) {
  return (
    <>
      <Feature tab={tab} />
      <DietKey marks={MARKS}>
        <Paragraph>
          The kitchen can adapt most dishes for allergies. Tell us when you
          book, or ask your server.
        </Paragraph>
      </DietKey>
    </>
  );
}
