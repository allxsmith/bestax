import { useMemo } from 'react';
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
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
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
  useCheckout,
} from '../blocks/checkout';
import { linePicture } from '../composites/Pictures';
import { SHOP, TAX_RATE, shippingOptions } from '../data/store';
import { bag, ordersOf, placeOrder } from '../stores';

/** The checkout: who, where, how fast and a test card, with the bag beside it. */
export function CheckoutPage() {
  const navigate = useNavigate();
  const user = useSession()?.user;
  const shipping = useMemo(() => shippingOptions(), []);
  // A signed-in shopper starts from the address of their last order.
  const initial = useMemo(() => {
    if (!user) return undefined;
    const [firstName, ...rest] = user.name.split(' ');
    return {
      email: user.email,
      address: ordersOf(user.email)[0]?.address ?? {
        firstName,
        lastName: rest.join(' '),
      },
    };
  }, [user]);
  const checkout = useCheckout({
    cart: bag,
    shippingOptions: shipping,
    tax: ({ subtotal, discount }) => (subtotal - discount) * TAX_RATE,
    initial,
    placeOrder,
    onPlaced: order =>
      void navigate(`/order/${order.id}`, {
        replace: true,
        state: { placed: true },
      }),
  });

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
          <CheckoutSummaryBar checkout={checkout} picture={linePicture} />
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
              <CheckoutAddress checkout={checkout} />
              <CheckoutShipping checkout={checkout} />
              <CheckoutPayment checkout={checkout} />
              <CheckoutSubmit checkout={checkout} />
            </CheckoutForm>
          </Column>
          <Column sizeDesktop="4" visibilityTouch="hidden">
            <Block className="stays-in-view">
              <CheckoutSummary checkout={checkout} picture={linePicture} />
            </Block>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
