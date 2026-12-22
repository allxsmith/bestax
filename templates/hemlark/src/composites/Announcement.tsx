import { Link as RouterLink } from 'react-router';
import {
  Container,
  Flex,
  Icon,
  Link,
  Section,
  Span,
} from '@allxsmith/bestax-bulma';
import { formatMoney } from '../blocks/store-kit';
import { FREE_SHIPPING_OVER } from '../data/store';

/** The strip over every page: that the store is a demo, what it promises, and two ways to help. */
export function Announcement() {
  return (
    <Section
      aria-label="Announcements"
      bgColor="primary"
      textColor="white"
      py="2"
    >
      <Container>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          columnGap="5"
          textSize="7"
        >
          <Span displayMobile="none">
            <Icon name="flask" size="small" /> Demo store: no real orders
          </Span>
          <Span>
            <Icon name="truck-fast" size="small" /> Free shipping over{' '}
            {formatMoney(FREE_SHIPPING_OVER)} · Free repairs for life
          </Span>
          <Flex gap="4" displayTouch="none">
            <Link as={RouterLink} to="/help" textColor="inherit">
              Help
            </Link>
            <Link as={RouterLink} to="/account/orders" textColor="inherit">
              Track an order
            </Link>
          </Flex>
        </Flex>
      </Container>
    </Section>
  );
}
