import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  EmptyState,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { DayAndTime, bookable, useDayAndTime } from '../blocks/booking-form';
import {
  CheckoutAddress,
  CheckoutContact,
  CheckoutDemoNotice,
  CheckoutForm,
  CheckoutPayment,
  CheckoutProblems,
  CheckoutSection,
  CheckoutSubmit,
  CheckoutSummary,
  CheckoutSummaryBar,
  useCheckout,
} from '../blocks/checkout';
import { Band } from '../blocks/marketing-kit';
import type { CartLine } from '../blocks/store-kit';
import { LinePicture } from '../composites/Pictures';
import { STORE, regionOf } from '../data';
import {
  deliveryLine,
  firstDay,
  isWeekend,
  lastDay,
  shortDay,
  windowsOn,
} from '../delivery';
import { cart, orders } from '../store';

const DAY = 'delivery-day';
const SHIPPING = [
  { id: 'white-glove', label: 'White-glove delivery', price: 0 },
];
const picture = (line: CartLine) => <LinePicture line={line} />;

/** Contact, address, a delivery day and payment, all on one page. */
export function Checkout() {
  const navigate = useNavigate();
  // The address's ZIP code decides the first day, so it's kept here, where
  // the days are worked out before the checkout that holds the address.
  const [zip, setZip] = useState('');
  const region = regionOf(zip);
  const first = firstDay(region);
  const last = lastDay(region);
  const slots = useDayAndTime({
    openTimes: day =>
      bookable(day, first, last, isWeekend) ? windowsOn(day) : [],
    isClosed: isWeekend,
    first,
    last,
  });
  const checkout = useCheckout({
    cart,
    shippingOptions: SHIPPING,
    tax: ({ subtotal, discount }) => Math.round((subtotal - discount) * 0.08),
    data:
      slots.day && slots.time
        ? { delivery: deliveryLine(slots.day, slots.time) }
        : undefined,
    check: () => {
      if (region && !region.weeks)
        return [
          {
            field: 'postal',
            message: `We quote delivery to ${region.label}. Write to ${STORE.email} and we'll work it out.`,
          },
        ];
      return slots.day && slots.time && slots.recheck()
        ? []
        : [{ field: DAY, message: 'Pick a delivery day and a time.' }];
    },
    placeOrder: orders.placeOrder,
    onPlaced: order => navigate(`/order/${order.id}`),
  });
  const typed = checkout.values.address.postal;
  if (typed !== zip) setZip(typed);

  if (checkout.lines.length === 0 && !checkout.order)
    return (
      <Band>
        {/* A demo reset in another tab empties the cart and refuses the order
            being placed. The fields aren't here, so nor are their problems. */}
        <CheckoutProblems
          checkout={{
            ...checkout,
            problems: checkout.problems.filter(({ field }) => !field),
          }}
        />
        <Box>
          <EmptyState
            icon="couch"
            titleAs="h1"
            title="Nothing to check out yet"
            description="Build your sofa first, and come back here with it in your cart."
          >
            <Button as={Link} to="/" color="primary">
              Build your sofa
            </Button>
          </EmptyState>
        </Box>
      </Band>
    );

  const problem = checkout.problem(DAY)?.message;
  return (
    <Band tone="muted">
      <Title as="h1" textSize="3" mb="5">
        Checkout
      </Title>
      <Block visibilityDesktop="hidden">
        <CheckoutSummaryBar checkout={checkout} picture={picture} />
      </Block>
      <Columns isDesktop gap="6">
        <Column>
          <CheckoutDemoNotice store={STORE.name} />
          <CheckoutProblems checkout={checkout} />
          <CheckoutForm checkout={checkout}>
            <CheckoutContact checkout={checkout} />
            <CheckoutAddress
              checkout={checkout}
              phoneHint="We call a few days before, to confirm the day."
            />
            <CheckoutSection
              n={3}
              title="Delivery day"
              done={Boolean(slots.day && slots.time)}
            >
              <div
                id={DAY}
                role="group"
                tabIndex={-1}
                aria-label="Delivery day and time"
                aria-describedby={problem ? `${DAY}-problem` : undefined}
              >
                <Paragraph mb="4">
                  Weekdays from {shortDay(first)}, once your sofa is made
                  {region ? '' : '. Your ZIP code may move the first day'}. The
                  crew comes within two hours of the time you pick.
                </Paragraph>
                {problem && (
                  <Paragraph
                    id={`${DAY}-problem`}
                    textColor="danger"
                    colorShade="on-scheme"
                    mb="3"
                  >
                    {problem}
                  </Paragraph>
                )}
                {/* The calendar picks its month as it mounts, so a first day
                    that moves with the ZIP code gets a new one. */}
                <DayAndTime
                  key={first.toDateString()}
                  state={{
                    ...slots,
                    pickTime: time => {
                      slots.pickTime(time);
                      checkout.clearProblem(DAY);
                    },
                  }}
                  label="Day of the delivery"
                  timesLabel="Delivery times"
                  pickFirst="That day's delivery times show here."
                />
              </div>
            </CheckoutSection>
            <CheckoutPayment checkout={checkout} n={4} />
            <CheckoutSubmit
              checkout={checkout}
              note="A demo: placing it charges nothing and books nothing."
            />
          </CheckoutForm>
        </Column>
        <Column sizeDesktop="4" visibilityTouch="hidden">
          <CheckoutSummary checkout={checkout} picture={picture} />
        </Column>
      </Columns>
    </Band>
  );
}
