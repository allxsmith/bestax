import {
  Block,
  Button,
  Buttons,
  Card,
  CopyButton,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { PRACTICE } from '../content';

const WAYS: [icon: string, title: string, text: string][] = [
  [
    'square-parking',
    'Parking',
    'Free parking behind the building, with two accessible bays by the door',
  ],
  [
    'bus',
    'By bus',
    'Routes 4 and 12 stop outside the library, a two-minute walk',
  ],
];

/** The address, with a button to copy it, the ways to get here, and how to call or write. */
export function FindingUs() {
  return (
    <Card fullHeight>
      <Card.Content>
        <Title as="h3" textSize="5" textWeight="semibold">
          <IconText
            iconProps={{
              name: 'map-location-dot',
              textColor: 'primary',
              colorShade: 'on-scheme',
            }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            Finding us
          </IconText>
        </Title>
        <Flex gap="3" mb="4" alignItems="flex-start">
          <Icon name="location-dot" textColor="grey" />
          <Block mb="0" flexGrow="1">
            <Strong display="block">Address</Strong>
            <Paragraph>
              {PRACTICE.address}, on the corner of Orchard Lane
            </Paragraph>
          </Block>
          <CopyButton
            value={PRACTICE.address}
            labels={{ copy: 'Copy the address' }}
            showLabel={false}
            size="small"
          />
        </Flex>
        {WAYS.map(([icon, title, text]) => (
          <Flex key={title} gap="3" mb="4" alignItems="flex-start">
            <Icon name={icon} textColor="grey" />
            <div>
              <Strong display="block">{title}</Strong>
              <Paragraph>{text}</Paragraph>
            </div>
          </Flex>
        ))}
        <Buttons mt="5">
          <Button as="a" href={PRACTICE.phoneHref} color="primary">
            <Icon name="phone" />
            <span>Call us</span>
          </Button>
          <Button as="a" href={`mailto:${PRACTICE.email}`}>
            <Icon name="envelope" />
            <span>Email us</span>
          </Button>
        </Buttons>
      </Card.Content>
    </Card>
  );
}
