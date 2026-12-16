import {
  Button,
  Buttons,
  Card,
  Divider,
  Flex,
  Icon,
  ListItem,
  Paragraph,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { PLACE } from '../content';

const GETTING_HERE = [
  [
    'square-parking',
    'Parking',
    'Free on Quayside Row after 6 PM. The harbor lot is $5 for the evening.',
  ],
  ['bus', 'By bus', 'The 14 stops at Harbor Steps, a two-minute walk.'],
  [
    'wheelchair',
    'Step-free',
    'Level entrance on Mill Lane, and an accessible restroom downstairs.',
  ],
] as const;

/** The address, a call and an email, and how to get here. */
export function FindUs() {
  return (
    <Card fullHeight>
      <Card.Content>
        <Flex alignItems="center" gap="3">
          <IconTile name="location-dot" />
          <div>
            <Title as="h3" textSize="4" textWeight="semibold" mb="0">
              Find us
            </Title>
            <Paragraph textColor="grey">
              On the harbor, by the Harbor Steps
            </Paragraph>
          </div>
        </Flex>
        <Paragraph textSize="5" textWeight="semibold" mt="4">
          {PLACE.address}
        </Paragraph>
        <Buttons mt="4">
          <Button as="a" href={PLACE.phoneHref} color="primary">
            <Icon name="phone" />
            <span>Call {PLACE.phone}</span>
          </Button>
          <Button as="a" href={`mailto:${PLACE.email}`}>
            <Icon name="envelope" />
            <span>Email us</span>
          </Button>
        </Buttons>
        <Divider my="4" />
        <UnorderedList>
          {GETTING_HERE.map(([icon, title, text]) => (
            <ListItem key={title} mb="3">
              <Flex gap="3">
                <Icon name={icon} textColor="primary" colorShade="on-scheme" />
                <div>
                  <Strong display="block">{title}</Strong>
                  <span>{text}</span>
                </div>
              </Flex>
            </ListItem>
          ))}
        </UnorderedList>
      </Card.Content>
    </Card>
  );
}
