import { Link, useLocation, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { OrderSummary } from '../blocks/cart';
import {
  OrderFacts,
  OrderLines,
  OrderProgress,
  OrderThanks,
  amountDue,
  orderFacts,
  orderSummaryRows,
} from '../blocks/checkout';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { linePicture } from '../composites/Pictures';
import { dayWords } from '../data/store';
import { orderState } from '../orders';
import { findOrder } from '../stores';

/** An order: the thanks just after it was placed, and how far along it is from then on. */
export function OrderPage() {
  const { id = '' } = useParams();
  const { state } = useLocation() as { state: { placed?: boolean } | null };
  const user = useSession()?.user;
  const order = findOrder(id);
  // The demo shows an order to whoever has its number. A real store asks who
  // is looking first.
  if (!order) {
    return (
      <Section>
        <Container breakpoint="tablet" isMax>
          <EmptyState
            icon={<Icon name="box-open" size="large" />}
            color="primary"
            title="We can’t find that order"
            titleAs="h1"
            description="Orders in this demo are kept in the browser that placed them. Sign in to see the ones under your account."
          >
            <Button as={Link} to="/account/orders" color="primary">
              See your orders
            </Button>
            <Button as={Link} to="/help#write">
              Ask us
            </Button>
          </EmptyState>
        </Container>
      </Section>
    );
  }
  const progress = orderState(order);
  return (
    <Section>
      <Container breakpoint="desktop" isMax>
        {state?.placed ? (
          <OrderThanks
            order={order}
            title={
              <span className="is-display">
                Thank you, {order.address.firstName}
              </span>
            }
          />
        ) : (
          <Block mb="5">
            <DisplayTitle as="h1" textSize="1" mb="2">
              Order {order.id}
            </DisplayTitle>
            <Paragraph textColor="grey">
              Placed {dayWords(new Date(order.placedAt), { year: true })}.{' '}
              {progress.note}
            </Paragraph>
          </Block>
        )}
        <OrderProgress steps={progress.steps} current={progress.current} />
        <Columns gap="5">
          <Column size="7">
            <OrderSummary
              title={progress.delivered ? 'What you bought' : 'What is coming'}
              lines={<OrderLines lines={order.lines} picture={linePicture} />}
              rows={orderSummaryRows(order.totals, undefined, 'Tax')}
              total={formatMoney(amountDue(order.totals), { cents: 'always' })}
            />
          </Column>
          <Column>
            <Box>
              <OrderFacts facts={orderFacts(order)} />
            </Box>
          </Column>
        </Columns>
        {!user && (
          <Box
            shadow="shadowless"
            bgColor="primary"
            backgroundColorShade="soft"
          >
            <Flex alignItems="center" flexWrap="wrap" gap="4">
              <Block mb="0" flexGrow="1">
                <Strong display="block">Keep track of this order</Strong>
                <Paragraph>
                  Make an account with {order.email} to find it again, or to ask
                  for a repair later.
                </Paragraph>
              </Block>
              <Button as={Link} to="/sign-up" color="primary">
                <Icon name="user-plus" />
                <span>Create an account</span>
              </Button>
            </Flex>
          </Box>
        )}
        <Buttons isCentered mt="5">
          {user && (
            <Button as={Link} to="/account/orders">
              All your orders
            </Button>
          )}
          <Button as={Link} to="/shop">
            <span>Keep shopping</span>
            <Icon name="arrow-right" />
          </Button>
        </Buttons>
      </Container>
    </Section>
  );
}
