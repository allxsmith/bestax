import { useState, type ReactNode } from 'react';
import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import {
  CartDrawer,
  CartItems,
  CartSuggestion,
  FreeShippingBar,
  OrderSummary,
  cartSummaryRows,
  type CartLine,
} from './blocks/cart';
import {
  cartTotals,
  createCartStore,
  formatMoney,
  useCart,
} from './blocks/store-kit';
import { Strainer, Tin } from './Pictures';

// An invented tea shop. Every name, price and code is made up.
const TEAS = [
  {
    id: 'smoke',
    name: 'Harbor Smoke',
    color: '#7a4a2b',
    price: 1800,
    details: ['Black tea', '100 g tin'],
  },
  {
    id: 'meadow',
    name: 'Meadow Green',
    color: '#5c8a55',
    price: 2200,
    details: ['Green tea', '100 g tin'],
    max: 3,
  },
  {
    id: 'dusk',
    name: 'Dusk Chamomile',
    color: '#c79a3a',
    price: 1600,
    details: ['Herbal', '80 g tin'],
  },
];

const STRAINER = { id: 'strainer', name: 'Brass strainer', price: 1400 };

const store = createCartStore('cart-preview-cart');
const FREE_OVER = 6000;
const PROMOS = { TEATIME: 10 };

const picture = (line: CartLine): ReactNode =>
  line.productId === STRAINER.id ? (
    <Strainer />
  ) : (
    <Tin
      color={line.data?.color ?? '#7a4a2b'}
      label={`A tin of ${line.name}`}
    />
  );

// The block on its own: a shelf to add from, the cart page with its lines
// and summary, and the drawer that opens on each add. The cart is kept in
// the browser, so it's still there after a reload.
export default function App() {
  const cart = useCart(store);
  const [open, setOpen] = useState(false);
  const totals = cartTotals(cart, {
    shipping: 600,
    freeShippingOver: FREE_OVER,
    promos: PROMOS,
  });
  const add = (tea: (typeof TEAS)[number]) => {
    store.add({
      id: tea.id,
      productId: tea.id,
      name: tea.name,
      price: tea.price,
      details: tea.details,
      max: tea.max,
      data: { color: tea.color },
    });
    setOpen(true);
  };
  const addStrainer = () =>
    store.add({
      id: STRAINER.id,
      productId: STRAINER.id,
      name: STRAINER.name,
      price: STRAINER.price,
    });
  const hasStrainer = cart.lines.some(line => line.id === STRAINER.id);
  const note = (line: CartLine) =>
    line.max ? (
      <Paragraph mt="1">
        <PaleTag color="warning">Only {line.max} left</PaleTag>
      </Paragraph>
    ) : null;

  return (
    <Section>
      <Container>
        <Title as="h1" textSize="3" textWeight="bold" mb="5">
          Your basket
        </Title>
        <Columns gap="6">
          <Column>
            <Title as="h2" textSize="5" mb="3">
              On the shelf
            </Title>
            <Columns isMobile gap="3" mb="5">
              {TEAS.map(tea => (
                <Column key={tea.id}>
                  <Tin color={tea.color} label={`A tin of ${tea.name}`} />
                  <Paragraph textSize="7" textWeight="medium" mt="2">
                    {tea.name}
                  </Paragraph>
                  <Paragraph textSize="7" textColor="grey" mb="2">
                    {formatMoney(tea.price)}
                  </Paragraph>
                  <Button
                    size="small"
                    isFullwidth
                    aria-label={`Add ${tea.name}`}
                    onClick={() => add(tea)}
                  >
                    <Icon name="plus" size="small" />
                    <span>Add</span>
                  </Button>
                </Column>
              ))}
            </Columns>
            <Title as="h2" textSize="5" mb="4">
              In the basket
            </Title>
            {cart.count ? (
              <>
                <Block mb="5">
                  <FreeShippingBar subtotal={cart.subtotal} over={FREE_OVER} />
                </Block>
                <CartItems
                  store={store}
                  picture={picture}
                  note={note}
                  ariaLabel="In your basket"
                  focusWhenEmpty="basket-empty"
                />
              </>
            ) : (
              <EmptyState>
                <EmptyState.Title id="basket-empty">
                  Nothing in the basket yet
                </EmptyState.Title>
                <EmptyState.Description>
                  Add a tin from the shelf and it shows here.
                </EmptyState.Description>
              </EmptyState>
            )}
          </Column>
          <Column sizeDesktop="4" sizeTablet="5">
            <OrderSummary
              rows={cartSummaryRows(totals)}
              total={formatMoney(totals.total, { cents: 'always' })}
              promo={{
                applied: totals.promo,
                onApply: code => {
                  if (!(code.toUpperCase() in PROMOS))
                    return 'That code is not one of ours. Try TEATIME.';
                  store.setPromo(code.toUpperCase());
                },
                onRemove: () => store.setPromo(undefined),
              }}
            >
              <Button
                color="primary"
                isFullwidth
                mt="4"
                disabled={cart.count === 0}
              >
                <span>Checkout</span>
                <Icon name="lock" size="small" />
              </Button>
              <Paragraph textSize="7" textColor="grey" mt="3">
                A demo: nothing is charged and nothing is sent.
              </Paragraph>
            </OrderSummary>
          </Column>
        </Columns>
      </Container>
      <CartDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="Added to your basket"
        subtotal={cart.subtotal}
        note="Shipping and tax are worked out at checkout."
        viewCart={{
          label: `View basket (${cart.count})`,
          onClick: () => setOpen(false),
        }}
        checkout={{ label: 'Checkout', onClick: () => setOpen(false) }}
      >
        <Block mb="4">
          <FreeShippingBar subtotal={cart.subtotal} over={FREE_OVER} />
        </Block>
        <CartItems
          store={store}
          picture={picture}
          compact
          ariaLabel="In your basket"
        />
        {hasStrainer ? null : (
          <>
            <Paragraph textSize="7" textWeight="semibold" mt="5" mb="2">
              Goes with it
            </Paragraph>
            <CartSuggestion
              picture={<Strainer />}
              name={STRAINER.name}
              price={STRAINER.price}
              onAdd={addStrainer}
            />
          </>
        )}
      </CartDrawer>
    </Section>
  );
}
