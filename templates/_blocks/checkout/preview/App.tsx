import { useEffect, useState } from 'react';
import {
  Block,
  Button,
  Checkbox,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { OrderSummary } from './blocks/cart';
import {
  CheckoutAddress,
  CheckoutContact,
  CheckoutDemoNotice,
  CheckoutForm,
  CheckoutPayment,
  CheckoutProblems,
  CheckoutSection,
  CheckoutShipping,
  CheckoutSubmit,
  CheckoutSummary,
  CheckoutSummaryBar,
  EMPTY_ADDRESS,
  OrderFacts,
  OrderLines,
  OrderProgress,
  OrderThanks,
  amountDue,
  orderFacts,
  orderSummaryRows,
  useCheckout,
  type Address,
  type CheckoutOptions,
  type Order,
} from './blocks/checkout';
import { formatMoney, type CartLine } from './blocks/store-kit';
import { cart, fillCart, orders } from './shop';
import { Tin } from './Tin';

// An account's saved addresses, one of them with a gap.
const SAVED: Record<string, Address> = {
  Home: {
    firstName: 'Wren',
    lastName: 'Adair',
    street: '12 Fuller Lane',
    city: 'Juniper Flats',
    region: 'OR',
    postal: '97488',
    phone: '(555) 014-2290',
  },
  Studio: {
    firstName: 'Wren',
    lastName: 'Adair',
    street: '3 Kiln Row',
    city: 'Juniper Flats',
    region: 'OR',
    postal: '97488',
    phone: '',
  },
};
const ELSEWHERE = 'Somewhere else';

const PROMOS: Record<string, number> = { TEATIME: 10 };
const SPOTS = ['By the front door', 'With a neighbor', 'In the porch'];

// What the address asks the preview to show: `?covered` pays the whole order
// with something else, `?known` has an account's address arrive late,
// `?known=part` one with no phone and a state the form doesn't list,
// `?saved` offers an account's saved addresses, and `?refill` takes
// everything out of the cart and adds it again.
const asked = new URLSearchParams(window.location.search);
if (asked.has('refill')) {
  cart.clear();
  fillCart();
}

const picture = (line: CartLine) => (
  <Tin color={line.data?.color ?? '#7a4a2b'} label={`A tin of ${line.name}`} />
);

function Form({ onPlaced }: { onPlaced: (order: Order) => void }) {
  const [spot, setSpot] = useState('');
  const [wrap, setWrap] = useState(false);
  const [saved, setSaved] = useState(ELSEWHERE);
  const [initial, setInitial] = useState<CheckoutOptions['initial']>();
  useEffect(() => {
    if (!asked.has('known')) return;
    const timer = setTimeout(
      () =>
        setInitial({
          email: 'wren.adair@example.com',
          address: {
            firstName: 'Wren',
            lastName: 'Adair',
            street: '12 Fuller Lane',
            city: 'Juniper Flats',
            region: asked.get('known') === 'part' ? 'Oregon' : 'OR',
            postal: '97488',
            phone: asked.get('known') === 'part' ? undefined : '(555) 014-2290',
          },
        }),
      1500
    );
    return () => clearTimeout(timer);
  }, []);

  const checkout = useCheckout({
    cart,
    shippingOptions: [
      {
        id: 'standard',
        label: 'Standard',
        price: 600,
        freeOver: 6000,
        arrives: 'in three to five days',
      },
      {
        id: 'express',
        label: 'Express',
        price: 1500,
        arrives: 'the next working day',
      },
    ],
    promos: PROMOS,
    tax: ({ subtotal, discount }) => (subtotal - discount) * 0.08,
    extras: wrap
      ? [{ id: 'gift-wrap', label: 'Gift wrap', amount: 500 }]
      : undefined,
    credit: asked.has('covered') ? 100000 : 0,
    initial,
    data: { spot },
    check: () =>
      spot
        ? []
        : [{ field: 'spot', message: 'Pick where the courier leaves it.' }],
    placeOrder: orders.placeOrder,
    onPlaced,
  });
  const spotProblem = checkout.problem('spot')?.message;
  const promo = {
    applied: checkout.totals.promo,
    onApply: (code: string) => {
      if (!(code.toUpperCase() in PROMOS))
        return 'That code is not one of ours. Try TEATIME.';
      cart.setPromo(code.toUpperCase());
    },
    onRemove: () => cart.setPromo(undefined),
  };

  return (
    <>
      <Block visibilityDesktop="hidden">
        <CheckoutSummaryBar
          checkout={checkout}
          picture={picture}
          promo={promo}
        />
      </Block>
      <Columns isDesktop gap="6">
        <Column>
          <CheckoutDemoNotice store="Tinker & Kettle" />
          <CheckoutProblems checkout={checkout} />
          <CheckoutForm checkout={checkout}>
            <CheckoutContact
              checkout={checkout}
              letter="Send me the monthly letter from the tasting room"
            />
            <CheckoutAddress
              checkout={checkout}
              saved={saved === ELSEWHERE ? undefined : saved}
              before={
                asked.has('saved') && (
                  <Select
                    label="Deliver to"
                    value={saved}
                    onChange={event => {
                      const { value } = event.target;
                      setSaved(value);
                      checkout.setAddress(SAVED[value] ?? EMPTY_ADDRESS);
                    }}
                  >
                    {[...Object.keys(SAVED), ELSEWHERE].map(each => (
                      <option key={each}>{each}</option>
                    ))}
                  </Select>
                )
              }
            />
            <CheckoutShipping checkout={checkout} />
            <CheckoutSection n={4} title="Where to leave it">
              <Select
                id="spot"
                label="If nobody is in"
                isFullwidth
                value={spot}
                onChange={event => {
                  setSpot(event.target.value);
                  checkout.clearProblem('spot');
                }}
                message={spotProblem}
                messageColor="danger"
                color={spotProblem ? 'danger' : undefined}
                aria-invalid={spotProblem ? true : undefined}
              >
                <option value="">Pick a spot</option>
                {SPOTS.map(each => (
                  <option key={each}>{each}</option>
                ))}
              </Select>
              <Checkbox
                checked={wrap}
                onChange={event => setWrap(event.target.checked)}
              >
                {' '}
                Gift wrap it, $5
              </Checkbox>
            </CheckoutSection>
            <CheckoutPayment checkout={checkout} n={5} />
            <CheckoutSubmit checkout={checkout} />
          </CheckoutForm>
        </Column>
        <Column sizeDesktop="4" visibilityTouch="hidden">
          <CheckoutSummary
            checkout={checkout}
            picture={picture}
            promo={promo}
          />
        </Column>
      </Columns>
    </>
  );
}

// The block on its own: an invented tea shop's checkout with a section of
// its own, then the confirmation once an order goes through.
export default function App() {
  const [order, setOrder] = useState<Order>();
  return (
    <Section>
      <Container>
        {order ? (
          <>
            <OrderThanks order={order} />
            <OrderProgress
              current={1}
              steps={[
                { label: 'Placed', when: 'Today' },
                { label: 'Packing', when: 'Tomorrow' },
                { label: 'Shipped' },
                { label: 'Delivered' },
              ]}
            />
            <Columns gap="5">
              <Column>
                <OrderSummary
                  title="What is coming"
                  lines={<OrderLines lines={order.lines} picture={picture} />}
                  rows={orderSummaryRows(order.totals, undefined, 'Tax')}
                  total={formatMoney(amountDue(order.totals), {
                    cents: 'always',
                  })}
                />
              </Column>
              <Column>
                <OrderFacts facts={orderFacts(order)} />
              </Column>
            </Columns>
            <Button
              onClick={() => {
                fillCart();
                setOrder(undefined);
              }}
            >
              <span>Start again</span>
              <Icon name="rotate-left" size="small" />
            </Button>
          </>
        ) : (
          <>
            <Title as="h1" textSize="3" mb="5">
              Checkout
            </Title>
            <Form onPlaced={setOrder} />
          </>
        )}
      </Container>
    </Section>
  );
}
