import {
  Block,
  Container,
  IconText,
  Level,
  Link,
} from '@allxsmith/bestax-bulma';
import { PRACTICE } from '../content';
import { clockTime, hoursOn } from '../schedule';

/** A strip over the navbar from a tablet up: today's hours, the address and the phone. */
export function TopBar() {
  const today = hoursOn(new Date());
  return (
    <Block
      bgColor="primary"
      textColor="white"
      px="5"
      py="2"
      mb="0"
      visibilityMobile="hidden"
    >
      <Container>
        <Level isMobile>
          <Level.Left>
            <IconText
              iconProps={{ name: 'clock' }}
              display="inline-flex"
              flexWrap="nowrap"
            >
              {today
                ? `Open today, ${clockTime(today.open)} to ${clockTime(today.close)}`
                : 'Closed today'}
            </IconText>
          </Level.Left>
          <Level.Right>
            <Level.Item>
              <IconText
                iconProps={{ name: 'location-dot' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                {PRACTICE.address}
              </IconText>
            </Level.Item>
            <Level.Item>
              <Link href={PRACTICE.phoneHref} textColor="white">
                <IconText
                  iconProps={{ name: 'phone' }}
                  display="inline-flex"
                  flexWrap="nowrap"
                >
                  {PRACTICE.phone}
                </IconText>
              </Link>
            </Level.Item>
          </Level.Right>
        </Level>
      </Container>
    </Block>
  );
}
