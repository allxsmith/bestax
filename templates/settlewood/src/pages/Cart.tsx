import { Link } from 'react-router';
import {
  Box,
  Button,
  CheckboxCard,
  Column,
  Columns,
  EmptyState,
  Icon,
  Notification,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { CartItems, OrderSummary, cartSummaryRows } from '../blocks/cart';
import { Band, SoftTag } from '../blocks/marketing-kit';
import { cartTotals, formatMoney, useCart } from '../blocks/store-kit';
import { LinePicture } from '../composites/Pictures';
import { TAKE_AWAY } from '../data';
import { cart, hasSofa, setTakeAway } from '../store';

export function Cart() {
  const state = useCart(cart);
  const totals = cartTotals(state, { shipping: 0 });
  if (state.count === 0)
    return (
      <Band>
        <Title as="h1" textSize="2" mb="5">
          Your cart
        </Title>
        <Box>
          <EmptyState icon="couch">
            <EmptyState.Title id="cart-empty">
              Nothing in your cart yet
            </EmptyState.Title>
            <EmptyState.Description>
              Build your sofa: pick a size, a fabric and legs, and it lands
              here. Or feel the fabrics first, free.
            </EmptyState.Description>
            <EmptyState.Actions>
              <Button as={Link} to="/" color="primary">
                Build your sofa
              </Button>
              <Button as={Link} to="/swatches">
                Order free swatches
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Box>
      </Band>
    );
  return (
    <Band>
      <Title as="h1" textSize="2" mb="5">
        Your cart
      </Title>
      <Columns isDesktop gap="6">
        <Column>
          <Box>
            <CartItems
              store={cart}
              focusWhenEmpty="cart-empty"
              picture={line => <LinePicture line={line} />}
              note={line =>
                line.productId === 'sofa' && (
                  <SoftTag icon="hammer">Made to order</SoftTag>
                )
              }
            />
          </Box>
          <Title as="h2" textSize="4" mt="6" mb="3">
            Delivery
          </Title>
          <Notification mb="4">
            <Strong>White glove, free.</Strong> Two people carry it to the room,
            unwrap it, fit the legs and take the packaging.
          </Notification>
          {hasSofa(state.lines) && (
            <CheckboxCard
              color="primary"
              title={`${TAKE_AWAY.name}, ${formatMoney(TAKE_AWAY.price)}`}
              description="We take it away on the same visit, and pass on what can be used again."
              checked={state.lines.some(line => line.id === TAKE_AWAY.id)}
              onChange={event => setTakeAway(event.target.checked)}
            />
          )}
        </Column>
        <Column sizeDesktop="4">
          <OrderSummary
            rows={cartSummaryRows(totals, undefined, {
              shipping: 'White-glove delivery',
            })}
            total={formatMoney(totals.total, { cents: 'always' })}
          >
            <Button
              as={Link}
              to="/checkout"
              color="primary"
              size="medium"
              isFullwidth
              mt="5"
            >
              Checkout
            </Button>
            <Paragraph textSize="7" mt="4">
              <Icon name="moon" size="small" /> 100 nights to decide
            </Paragraph>
            <Paragraph textSize="7">
              <Icon name="flask" size="small" /> A demo store: nothing is
              charged
            </Paragraph>
          </OrderSummary>
        </Column>
      </Columns>
    </Band>
  );
}
