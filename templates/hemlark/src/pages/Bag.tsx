import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  IconText,
  Paragraph,
  Section,
  Stack,
} from '@allxsmith/bestax-bulma';
import {
  CartItems,
  FreeShippingBar,
  OrderSummary,
  cartSummaryRows,
} from '../blocks/cart';
import { useSaved } from '../blocks/saved-items';
import { cartTotals, formatMoney, useCart } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { useFocusAfterRemoval } from '../composites/focus';
import { PieceGrid } from '../composites/PieceGrid';
import { linePicture } from '../composites/Pictures';
import { SoftTag } from '../composites/SoftTag';
import { pieces } from '../data/products';
import {
  FREE_SHIPPING_OVER,
  RETURN_DAYS,
  STANDARD_SHIPPING,
} from '../data/store';
import { giftsIn, isGiftCard, promosFor } from '../gifts';
import { bag, savedPieces } from '../stores';

const IDEAS = [
  'linen-day-dress',
  'market-canvas-tote',
  'wide-leg-twill-trouser',
  'longmere-wool-coat',
  'everyday-heavy-tee',
  'fisherman-beanie',
  'cobble-low-sneaker',
  'fieldwork-overshirt',
];

export function Bag() {
  const cart = useCart(bag);
  const saved = useSaved(savedPieces);
  useFocusAfterRemoval(cart.lines.length, 'bag-title');
  // Gift cards go by email, so they don't count toward free shipping.
  const gifts = giftsIn(cart.lines);
  const onlyCards = cart.lines.every(isGiftCard);
  const totals = cartTotals(cart, {
    shipping: onlyCards ? 0 : STANDARD_SHIPPING,
    freeShippingOver: FREE_SHIPPING_OVER + gifts,
    promos: promosFor(cart.lines),
  });
  const ideas = pieces(
    IDEAS.filter(id => !cart.lines.some(line => line.productId === id))
  ).slice(0, 4);
  return (
    <Section>
      <Container>
        <DisplayTitle id="bag-title" tabIndex={-1} as="h1" textSize="1" mb="4">
          Your bag
        </DisplayTitle>
        {cart.count === 0 ? (
          <Box>
            <EmptyState
              icon={<Icon name="bag-shopping" size="large" />}
              color="primary"
              title="Your bag is empty"
              titleAs="h2"
              description="Have a look at what is new this week, or pick up where you left off with the pieces you saved."
            >
              <Button as={Link} to="/shop/new" color="primary">
                <span>Shop new in</span>
                <Icon name="arrow-right" />
              </Button>
              {saved.count > 0 && (
                <Button as={Link} to="/saved">
                  <Icon name="heart" />
                  <span>Saved pieces ({saved.count})</span>
                </Button>
              )}
            </EmptyState>
          </Box>
        ) : (
          <Columns isDesktop gap="6">
            <Column>
              <Paragraph textColor="grey" mb="4">
                {cart.count === 1 ? '1 item' : `${String(cart.count)} items`},
                ready when you are.
              </Paragraph>
              {!onlyCards && (
                <Block mb="5">
                  <FreeShippingBar
                    subtotal={cart.subtotal - gifts}
                    over={FREE_SHIPPING_OVER}
                  />
                </Block>
              )}
              <CartItems
                store={bag}
                picture={linePicture}
                ariaLabel="In your bag"
                note={line =>
                  !isGiftCard(line) &&
                  line.max !== undefined &&
                  line.max <= 3 ? (
                    <Paragraph mt="1">
                      <SoftTag color="warning">
                        {`Only ${String(line.max)} left in this size`}
                      </SoftTag>
                    </Paragraph>
                  ) : null
                }
              />
            </Column>
            <Column sizeDesktop="4">
              <OrderSummary
                rows={cartSummaryRows(totals)}
                total={formatMoney(totals.total, { cents: 'always' })}
              >
                <Button
                  as={Link}
                  to="/checkout"
                  color="primary"
                  size="medium"
                  isFullwidth
                  mt="4"
                >
                  <span>Checkout</span>
                  <Icon name="lock" />
                </Button>
                <Stack gap="2" mt="4" textSize="7">
                  <IconText iconProps={{ name: 'rotate-left' }}>
                    Free returns for {RETURN_DAYS} days
                  </IconText>
                  <IconText iconProps={{ name: 'flask' }}>
                    A demo store: nothing is charged
                  </IconText>
                </Stack>
              </OrderSummary>
            </Column>
          </Columns>
        )}
        <DisplayTitle as="h2" textSize="2" mt="6" mb="5">
          {cart.count === 0 ? 'Start with these' : 'You might also like'}
        </DisplayTitle>
        <PieceGrid pieces={ideas} />
      </Container>
    </Section>
  );
}
