import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  Strong,
  Timeline,
} from '@allxsmith/bestax-bulma';
import { returnable } from '../aftercare';
import { useSession } from '../blocks/auth-kit';
import { OrderSummary } from '../blocks/cart';
import {
  OrderFacts,
  OrderLines,
  OrderProgress,
  OrderThanks,
  amountDue,
  orderFacts,
  orderReceipt,
  orderSummaryRows,
} from '../blocks/checkout';
import { saveFile } from '../blocks/file-save';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { OrderMissing } from '../composites/OrderMissing';
import { linePicture } from '../composites/Pictures';
import { RETURN_DAYS, SHOP, dayWords } from '../data/store';
import { orderState, parcelStops } from '../orders';
import { bag, buyAgain, findOrder } from '../stores';

/** An order: the thanks just after it was placed, and how far along it is from then on. */
export function OrderPage() {
  const { id = '' } = useParams();
  const { state } = useLocation() as { state: { placed?: boolean } | null };
  const navigate = useNavigate();
  const user = useSession()?.user;
  const order = findOrder(id);
  // The demo shows an order to whoever has its number. A real store asks who
  // is looking first.
  if (!order) return <OrderMissing />;
  const progress = orderState(order);
  const stops = parcelStops(order);
  const hasPieces = returnable(order).length > 0;
  const { giftNote, gift } = order.data ?? {};
  const facts = [
    ...orderFacts(order),
    ...(gift
      ? [
          {
            icon: 'gift',
            title: 'A gift',
            lines: [gift, ...(giftNote ? [`“${giftNote}”`] : [])],
          },
        ]
      : []),
  ];
  const saveReceipt = () =>
    saveFile(
      `hemlark-${order.id}.txt`,
      orderReceipt(order, { store: SHOP.name }).text,
      'text/plain'
    );
  const again = () => {
    buyAgain(order);
    void navigate(bag.getState().lines.length > 0 ? '/bag' : '/shop');
  };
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
            <Buttons mt="4" mb="0">
              <Button size="small" onClick={saveReceipt}>
                <Icon name="file-arrow-down" />
                <span>Receipt</span>
              </Button>
              {hasPieces && (
                <Button size="small" onClick={again}>
                  <Icon name="bag-shopping" />
                  <span>Buy again</span>
                </Button>
              )}
            </Buttons>
          </Block>
        )}
        <OrderProgress steps={progress.steps} current={progress.current} />
        {stops.length > 1 && (
          <Box>
            <DisplayTitle as="h2" textSize="4" mb="4">
              Where it has been
            </DisplayTitle>
            <Timeline titleAs="h3" color="primary">
              {stops.map(stop => (
                <Timeline.Item
                  key={stop.title}
                  title={stop.title}
                  dateTime={stop.at.toISOString()}
                  time={stop.at.toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                >
                  {stop.text}
                </Timeline.Item>
              ))}
            </Timeline>
          </Box>
        )}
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
              <OrderFacts facts={facts} />
            </Box>
            {hasPieces && (
              <Box shadow="shadowless" bgColor="scheme-main-bis">
                <Strong display="block">Something not right?</Strong>
                <Paragraph mb="3">
                  Returns open once it arrives, for {RETURN_DAYS} days. Repairs
                  stay open for good.
                </Paragraph>
                <Buttons mb="0">
                  <Button
                    as={Link}
                    to={`/order/${order.id}/return`}
                    size="small"
                  >
                    <Icon name="rotate-left" />
                    <span>Return or exchange</span>
                  </Button>
                  <Button
                    as={Link}
                    to={`/repairs/book?order=${order.id}`}
                    size="small"
                  >
                    <Icon name="scissors" />
                    <span>Book a repair</span>
                  </Button>
                </Buttons>
              </Box>
            )}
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
