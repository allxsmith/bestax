import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  Message,
  RadioCard,
  Radios,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { addressBook, addressesOf } from '../addresses';
import { useSession } from '../blocks/auth-kit';
import {
  CheckoutAddress,
  CheckoutContact,
  CheckoutDemoNotice,
  CheckoutForm,
  CheckoutPayment,
  CheckoutProblems,
  CheckoutShipping,
  CheckoutSubmit,
  CheckoutSummary,
  CheckoutSummaryBar,
  EMPTY_ADDRESS,
  useCheckout,
} from '../blocks/checkout';
import { formatMoney, useCart } from '../blocks/store-kit';
import { GiftOptions, NO_GIFT } from '../composites/GiftOptions';
import { focusOn } from '../composites/focus';
import { linePicture } from '../composites/Pictures';
import {
  FREE_SHIPPING_OVER,
  GIFT_WRAP,
  PROMOS,
  SHOP,
  TAX_RATE,
  shippingOptions,
} from '../data/store';
import {
  asCode,
  cardInUse,
  giftCards,
  giftsIn,
  isGiftCard,
  promosFor,
} from '../gifts';
import { useKept } from '../list';
import { bag, ordersOf, placeOrder } from '../stores';

const ELSEWHERE = 'elsewhere';
const PAYING = 'ways-to-pay';

const BY_EMAIL = [
  { id: 'email', label: 'By email', price: 0, arrives: 'on the day you chose' },
];

/** The checkout: who, where, how fast and a test card, with the bag beside it. */
export function CheckoutPage() {
  const navigate = useNavigate();
  const user = useSession()?.user;
  const { lines } = useCart(bag);
  // Gift cards go by email, so a bag of nothing else ships for free, and one
  // among pieces doesn't count toward their free shipping.
  const gifts = giftsIn(lines);
  const promos = promosFor(lines);
  const onlyCards = lines.length > 0 && lines.every(isGiftCard);
  const shipping = useMemo(
    () => (onlyCards ? BY_EMAIL : shippingOptions(FREE_SHIPPING_OVER + gifts)),
    [onlyCards, gifts]
  );
  const saved = addressesOf(useKept(addressBook), user?.email ?? '');
  const [picked, setPicked] = useState(saved[0]?.id ?? ELSEWHERE);
  const [gift, setGift] = useState(NO_GIFT);
  const code = useKept(cardInUse);
  const credit = useKept(giftCards)[code] ?? 0;
  const wraps = gift.isGift && gift.wrap && !onlyCards;
  // A signed-in shopper starts from their default address, or their last order's.
  const initial = useMemo(() => {
    if (!user) return undefined;
    const [firstName, ...rest] = user.name.split(' ');
    return {
      email: user.email,
      address: addressesOf(addressBook.get(), user.email)[0]?.address ??
        ordersOf(user.email)[0]?.address ?? {
          firstName,
          lastName: rest.join(' '),
        },
    };
  }, [user]);
  const checkout = useCheckout({
    cart: bag,
    shippingOptions: shipping,
    promos,
    extras: wraps
      ? [{ id: 'gift-wrap', label: 'Gift wrap', amount: GIFT_WRAP }]
      : undefined,
    credit,
    // A gift card is taxed when it is spent, not when it is bought.
    tax: ({ subtotal, discount, extras }) => {
      const kept = subtotal ? 1 - discount / subtotal : 1;
      return ((subtotal - gifts) * kept + extras) * TAX_RATE;
    },
    data: {
      ...(credit > 0 ? { giftCard: code } : {}),
      ...(gift.isGift
        ? {
            gift: gift.hidePrices ? 'No prices on the slip' : 'Prices shown',
            giftNote: gift.note.trim(),
          }
        : {}),
    },
    initial,
    placeOrder,
    onPlaced: order =>
      void navigate(`/order/${order.id}`, {
        replace: true,
        state: { placed: true },
      }),
  });

  const promo = {
    applied: checkout.totals.promo,
    placeholder: 'Promo or gift card',
    onApply: (typed: string) => {
      const entered = asCode(typed);
      if (entered in PROMOS) {
        if (!(entered in promos))
          return 'A code can’t be used on an order with a gift card in it.';
        bag.setPromo(entered);
        return;
      }
      const left = giftCards.get()[entered];
      if (left === undefined)
        return 'We don’t know that code. In this demo, try WORNIN10 or HEM-7Q4M-DEMO.';
      if (left === 0) return 'That gift card has nothing left on it.';
      cardInUse.set(entered);
    },
    onRemove: () => bag.setPromo(undefined),
  };

  if (checkout.lines.length === 0 && !checkout.order) {
    return (
      <Section>
        <Container breakpoint="tablet" isMax>
          <Box>
            <EmptyState
              icon={<Icon name="bag-shopping" size="large" />}
              color="primary"
              title="There is nothing to check out"
              titleAs="h1"
              description="Put a piece in your bag and come back."
            >
              <Button as={Link} to="/shop" color="primary">
                Shop everything
              </Button>
            </EmptyState>
          </Box>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <Title as="h1" visibility="sr-only">
          Checkout
        </Title>
        <Block visibilityDesktop="hidden">
          <CheckoutSummaryBar
            checkout={checkout}
            picture={linePicture}
            promo={promo}
          />
        </Block>
        <Columns isDesktop gap="6">
          <Column>
            <CheckoutDemoNotice store={SHOP.name} />
            <CheckoutProblems checkout={checkout} />
            <CheckoutForm checkout={checkout}>
              <CheckoutContact
                checkout={checkout}
                aside={
                  user ? undefined : (
                    <Span textSize="7">
                      Have an account?{' '}
                      <Link to="/sign-in?next=/checkout">Sign in</Link>
                    </Span>
                  )
                }
                letter="Send me the monthly letter from the cutting table"
              />
              <CheckoutAddress
                checkout={checkout}
                saved={picked === ELSEWHERE ? undefined : picked}
                before={
                  saved.length > 0 && (
                    <Radios
                      name="saved-address"
                      label="Deliver to"
                      labelProps={{ className: 'is-sr-only' }}
                      value={picked}
                      onChange={id => {
                        setPicked(id);
                        checkout.setAddress(
                          saved.find(each => each.id === id)?.address ??
                            EMPTY_ADDRESS
                        );
                      }}
                    >
                      <Columns isMultiline gap="3" flexGrow="1" mb="3">
                        {saved.map(({ id, name, address }) => (
                          <Column key={id} sizeTablet="half">
                            <RadioCard
                              value={id}
                              hasIndicator
                              color="primary"
                              title={name}
                              description={`${address.street}, ${address.city}`}
                            />
                          </Column>
                        ))}
                        <Column sizeTablet="half">
                          <RadioCard
                            value={ELSEWHERE}
                            hasIndicator
                            color="primary"
                            title="Somewhere else"
                            description="A new address"
                          />
                        </Column>
                      </Columns>
                    </Radios>
                  )
                }
              />
              <CheckoutShipping checkout={checkout} />
              {!onlyCards && (
                <GiftOptions n={4} value={gift} onChange={setGift} />
              )}
              <CheckoutPayment checkout={checkout} n={onlyCards ? 4 : 5}>
                <Block
                  id={PAYING}
                  role="group"
                  aria-label="Ways to pay"
                  tabIndex={-1}
                  mb="0"
                >
                  {credit > 0 && (
                    <Message color="success" mb="4">
                      <Icon name="gift" />{' '}
                      <Strong>Gift card ending {code.slice(-4)}</Strong> covers{' '}
                      {formatMoney(checkout.totals.credit ?? 0, {
                        cents: 'always',
                      })}
                      .{checkout.due > 0 && ' The rest goes on your card.'}{' '}
                      <Button
                        type="button"
                        size="small"
                        aria-label="Remove the gift card"
                        onClick={() => {
                          cardInUse.set('');
                          focusOn(PAYING);
                        }}
                      >
                        Remove
                      </Button>
                    </Message>
                  )}
                </Block>
              </CheckoutPayment>
              <CheckoutSubmit checkout={checkout} />
            </CheckoutForm>
          </Column>
          <Column sizeDesktop="4" visibilityTouch="hidden">
            <Block className="stays-in-view">
              <CheckoutSummary
                checkout={checkout}
                picture={linePicture}
                promo={promo}
              />
            </Block>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
