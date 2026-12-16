import {
  Block,
  Container,
  Icon,
  IconText,
  Level,
  Link,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { PRACTICE } from '../content';
import { hoursOn } from '../schedule';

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
            <IconText>
              <Icon name="clock" />
              <span>
                {today
                  ? `Open today, ${formatTime(today.open)} to ${formatTime(today.close)}`
                  : 'Closed today'}
              </span>
            </IconText>
          </Level.Left>
          <Level.Right>
            <Level.Item>
              <IconText>
                <Icon name="location-dot" />
                <span>{PRACTICE.address}</span>
              </IconText>
            </Level.Item>
            <Level.Item>
              <Link href={PRACTICE.phoneHref} textColor="white">
                <IconText>
                  <Icon name="phone" />
                  <span>{PRACTICE.phone}</span>
                </IconText>
              </Link>
            </Level.Item>
          </Level.Right>
        </Level>
      </Container>
    </Block>
  );
}
