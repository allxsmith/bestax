/**
 * The parts of a checkout page, each drawn from `useCheckout`: the demo
 * notice, the numbered sections, the summary of what is wrong, the button
 * and the order's sums. A page puts them in the order it wants, with
 * sections of its own between them.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Collapse,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  ListItem,
  Media,
  Paragraph,
  RadioCard,
  Radios,
  Select,
  Span,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../pale-tones';
import { OrderSummary, type SummaryPromo } from '../cart';
import { formatMoney, type CartLine, type MoneyOptions } from '../store-kit';
import { TestCardField } from '../test-card-field';
import { OrderLines, orderSummaryRows } from './order';
import { EMPTY_ADDRESS, type AddressKey } from './types';
import type { Checkout } from './useCheckout';

interface PartProps {
  /** What `useCheckout` returned. */
  checkout: Checkout;
}

/** What a field shows for its problem, over the hint it has without one. */
function field(checkout: Checkout, name: string, hint?: string) {
  const problem = checkout.problem(name)?.message;
  return {
    id: checkout.fieldId(name),
    message: problem ?? hint,
    messageColor: problem ? ('danger' as const) : undefined,
    color: problem ? ('danger' as const) : undefined,
    'aria-invalid': problem ? true : undefined,
  };
}

/** Says the store is a demo, before anything is typed. */
export function CheckoutDemoNotice({
  store,
  children,
}: {
  /** The store's name. */
  store: string;
  /** In place of the line under the heading. */
  children?: ReactNode;
}) {
  return (
    <Box
      hasShadow={false}
      bgColor="warning"
      backgroundColorShade="soft"
      p="4"
      mb="5"
    >
      <Media>
        <Media.Left>
          <Icon name="flask" textColor="warning" colorShade="bold" />
        </Media.Left>
        <Media.Content>
          <Paragraph
            textColor="warning"
            colorShade="bold"
            textWeight="semibold"
          >
            Demo, no real orders
          </Paragraph>
          <Paragraph>
            {children ??
              `${store} is invented. Nothing you type here leaves your browser, and only test card numbers work.`}
          </Paragraph>
        </Media.Content>
      </Media>
    </Box>
  );
}

const COUNTS = ['', 'One thing needs', 'Two things need', 'Three things need'];

/**
 * What stopped the order, each line a link to the field it's about. It
 * takes the focus when a try finds something, so it's read out, and shows
 * nothing while nothing is wrong.
 */
export function CheckoutProblems({ checkout }: PartProps) {
  const { problems, tries, fieldId } = checkout;
  const boxRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (tries) boxRef.current?.focus();
  }, [tries]);
  if (problems.length === 0) return null;
  return (
    <div
      ref={boxRef}
      role="group"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="checkout-problems"
    >
      <Box
        hasShadow={false}
        bgColor="danger"
        backgroundColorShade="soft"
        p="5"
        mb="5"
      >
        <Media>
          <Media.Left>
            <Icon
              name="triangle-exclamation"
              textColor="danger"
              colorShade="on-scheme"
            />
          </Media.Left>
          <Media.Content>
            <Title as="h2" id={titleId} textSize="6" mb="2">
              {COUNTS[problems.length] ?? `${problems.length} things need`} a
              look
            </Title>
            <UnorderedList className="checkout-problem-list">
              {problems.map((problem, at) => {
                const { field: about, message } = problem;
                return (
                  <ListItem key={`${about ?? ''}${at}`}>
                    {about ? (
                      <a
                        href={`#${fieldId(about)}`}
                        onClick={event => {
                          // Focus rather than follow: the address may be a
                          // hash router's.
                          event.preventDefault();
                          document.getElementById(fieldId(about))?.focus();
                        }}
                      >
                        {message}
                      </a>
                    ) : (
                      message
                    )}
                  </ListItem>
                );
              })}
            </UnorderedList>
          </Media.Content>
        </Media>
      </Box>
    </div>
  );
}

/** The form around the sections, in one Box. */
export function CheckoutForm({
  checkout,
  children,
}: PartProps & { children: ReactNode }) {
  return (
    <form
      noValidate
      aria-label="Checkout"
      onSubmit={event => void checkout.submit(event)}
    >
      <Box p="5" className="checkout-form">
        {children}
      </Box>
    </form>
  );
}

/** One numbered section of the form. A template's own sections use it too. */
export function CheckoutSection({
  n,
  title,
  aside,
  done,
  children,
}: {
  n: number;
  title: string;
  /** Beside the title, such as a link to sign in. */
  aside?: ReactNode;
  /** Shows a tick in place of the number. */
  done?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="checkout-section" aria-labelledby={id}>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <Flex alignItems="center" gap="3">
          <PaleTag
            isRounded
            size="medium"
            textWeight="semibold"
            color={done ? 'success' : 'primary'}
            aria-hidden="true"
          >
            {done ? <Icon name="check" size="small" /> : n}
          </PaleTag>
          <Title as="h2" id={id} textSize="5" textWeight="semibold" mb="0">
            {title}
            {done ? <Span visibility="sr-only">, done</Span> : null}
          </Title>
        </Flex>
        {aside}
      </Flex>
      {children}
    </section>
  );
}

/** The email the receipt goes to, and the store's letter. */
export function CheckoutContact({
  checkout,
  n = 1,
  title = 'Contact',
  aside,
  letter,
}: PartProps & {
  n?: number;
  title?: string;
  /** Beside the title, such as "Have an account? Sign in". */
  aside?: ReactNode;
  /** The words beside the letter's checkbox. Left out, none is offered. */
  letter?: ReactNode;
}) {
  const { values, set } = checkout;
  return (
    <CheckoutSection n={n} title={title} aside={aside}>
      <Input
        label="Email"
        type="email"
        iconLeftName="envelope"
        autoComplete="email"
        required
        value={values.email}
        onChange={event => set({ email: event.target.value })}
        {...field(checkout, 'email')}
      />
      {letter ? (
        <Block mt="3" mb="0">
          <Checkbox
            checked={values.letter}
            onChange={event => set({ letter: event.target.checked })}
          >
            {' '}
            {letter}
          </Checkbox>
        </Block>
      ) : null}
    </CheckoutSection>
  );
}

/** An address's fields: the delivery one, or the card's when they differ. */
function AddressFields({
  checkout,
  billing = false,
  phoneHint,
}: PartProps & {
  billing?: boolean;
  phoneHint?: string;
}) {
  const address = billing ? checkout.values.billing : checkout.values.address;
  const kind = billing ? 'billing' : 'shipping';
  const props = (key: AddressKey, autoComplete: string, hint?: string) => ({
    autoComplete: `${kind} ${autoComplete}`,
    required: true,
    value: address[key],
    onChange: (event: { target: { value: string } }) =>
      checkout.setAddress({ [key]: event.target.value }, billing),
    ...field(checkout, billing ? `billing-${key}` : key, hint),
  });
  return (
    <Columns isMultiline gap="3">
      <Column sizeTablet="half">
        <Input label="First name" {...props('firstName', 'given-name')} />
      </Column>
      <Column sizeTablet="half">
        <Input label="Last name" {...props('lastName', 'family-name')} />
      </Column>
      <Column size="full">
        <Input
          label="Street address"
          iconLeftName="location-dot"
          {...props('street', 'street-address')}
        />
      </Column>
      <Column sizeTablet="5">
        <Input label="City" {...props('city', 'address-level2')} />
      </Column>
      <Column sizeTablet="4">
        <Select
          label="State"
          isFullwidth
          {...props('region', 'address-level1')}
        >
          <option value="">Pick a state</option>
          {checkout.regions.map(region => (
            <option key={region.value} value={region.value}>
              {region.label}
            </option>
          ))}
        </Select>
      </Column>
      <Column sizeTablet="3">
        <Input
          label="ZIP code"
          inputMode="numeric"
          {...props('postal', 'postal-code')}
        />
      </Column>
      {billing ? null : (
        <Column size="full">
          <Input
            label="Phone, for the courier"
            type="tel"
            iconLeftName="phone"
            {...props('phone', 'tel', phoneHint)}
          />
        </Column>
      )}
    </Columns>
  );
}

export function CheckoutAddress({
  checkout,
  n = 2,
  title = 'Delivery address',
  phoneHint = 'Only used if the courier cannot find you.',
  before,
  saved,
  children,
}: PartProps & {
  n?: number;
  title?: string;
  phoneHint?: string;
  /** Over the fields, such as an account's saved addresses to pick from. */
  before?: ReactNode;
  /**
   * The id of the saved address picked, which leaves the fields out. They
   * show anyway once that address has a problem, for the buyer to put right,
   * and stay until another is picked.
   */
  saved?: string;
  /** Under the fields, such as a question about stairs. */
  children?: ReactNode;
}) {
  // Kept, since the first letter typed takes a problem away, and the field
  // would go with it.
  const [needed, setNeeded] = useState<string>();
  const wrong = checkout.problems.some(
    ({ field: about }) => about !== undefined && about in EMPTY_ADDRESS
  );
  const shown = saved === undefined || wrong || needed === saved;
  const next = shown ? saved : undefined;
  if (next !== needed) setNeeded(next);
  return (
    <CheckoutSection n={n} title={title}>
      {before}
      {shown ? (
        <AddressFields checkout={checkout} phoneHint={phoneHint} />
      ) : null}
      {children}
    </CheckoutSection>
  );
}

/** The ways to deliver, as cards with their price and when they land. */
export function CheckoutShipping({
  checkout,
  n = 3,
  title = 'Shipping',
  money,
}: PartProps & { n?: number; title?: string; money?: MoneyOptions }) {
  const { shippingOptions, shipping, totals, set } = checkout;
  const problem = checkout.problem('shipping')?.message;
  const id = checkout.fieldId('shipping');
  return (
    <CheckoutSection n={n} title={title}>
      <div id={id} tabIndex={-1}>
        <Radios
          name={id}
          label={title}
          labelProps={{ className: 'is-sr-only' }}
          value={shipping?.id ?? ''}
          onChange={picked => set({ shipping: picked })}
        >
          <Columns isMultiline gap="3" flexGrow="1">
            {shippingOptions.map(option => {
              const free =
                option.price === 0 ||
                (option.freeOver !== undefined &&
                  totals.subtotal >= option.freeOver);
              const about = [
                option.arrives && `Arrives ${option.arrives}`,
                option.description,
              ]
                .filter(Boolean)
                .join('. ');
              return (
                <Column key={option.id} sizeTablet="half">
                  <RadioCard
                    value={option.id}
                    hasIndicator
                    color="primary"
                    className="checkout-option"
                    title={
                      <Span
                        display="flex"
                        justifyContent="space-between"
                        className="checkout-option-title"
                      >
                        <span>{option.label}</span>{' '}
                        {free ? (
                          <Span textColor="success" colorShade="on-scheme">
                            Free
                          </Span>
                        ) : (
                          <span>{formatMoney(option.price, money)}</span>
                        )}
                      </Span>
                    }
                    description={about || undefined}
                  />
                </Column>
              );
            })}
          </Columns>
        </Radios>
      </div>
      {problem ? (
        <Paragraph
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
          mt="2"
        >
          {problem}
        </Paragraph>
      ) : null}
    </CheckoutSection>
  );
}

/** The test card, what became of it, and the billing address. */
export function CheckoutPayment({
  checkout,
  n = 4,
  title = 'Payment',
  children,
}: PartProps & {
  n?: number;
  title?: string;
  /** Over the card, such as another way to pay. */
  children?: ReactNode;
}) {
  const { values, set, due, cards, problem } = checkout;
  const card = problem('cardNumber');
  return (
    <CheckoutSection
      n={n}
      title={title}
      aside={
        <PaleTag color="warning" isRounded>
          <Icon name="flask" size="small" />
          <span>Test cards only</span>
        </PaleTag>
      }
    >
      {children}
      {due === 0 ? (
        <Paragraph>
          There is nothing left to pay, so no card is needed.
        </Paragraph>
      ) : (
        <>
          {card?.detail ? (
            <Box
              hasShadow={false}
              bgColor="danger"
              backgroundColorShade="soft"
              p="4"
              mb="4"
            >
              <Media>
                <Media.Left>
                  <Icon
                    name="circle-xmark"
                    textColor="danger"
                    colorShade="on-scheme"
                  />
                </Media.Left>
                <Media.Content>
                  <Strong>{card.message}</Strong>
                  <Paragraph>{card.detail}</Paragraph>
                </Media.Content>
              </Media>
            </Box>
          ) : null}
          <TestCardField
            // The part's fields add `-number` and the rest to it, as `fieldId` does.
            id={checkout.fieldId('cardNumber').replace(/-number$/, '')}
            notice={false}
            cards={cards}
            value={values.card}
            onChange={value => set({ card: value })}
            problems={{
              number: card?.message,
              expiry: problem('cardExpiry')?.message,
              code: problem('cardCode')?.message,
            }}
          />
          <Block mt="4" mb="0">
            <Checkbox
              checked={values.sameBilling}
              onChange={event => set({ sameBilling: event.target.checked })}
            >
              {' '}
              Billing address is the same as delivery
            </Checkbox>
          </Block>
          {values.sameBilling ? null : (
            <Block mt="4" mb="0" role="group" aria-label="Billing address">
              <AddressFields checkout={checkout} billing />
            </Block>
          )}
        </>
      )}
    </CheckoutSection>
  );
}

/** The button that places the order, with what it comes to. */
export function CheckoutSubmit({
  checkout,
  label = 'Place order',
  note = 'A demo: placing it charges nothing and sends nothing.',
  money,
}: PartProps & {
  label?: string;
  note?: ReactNode;
  money?: MoneyOptions;
}) {
  return (
    <div className="checkout-section">
      <Button
        type="submit"
        color="primary"
        size="medium"
        isFullwidth
        isLoading={checkout.sending}
        disabled={checkout.lines.length === 0}
      >
        <Icon name="lock" />
        <span>
          {label} · {formatMoney(checkout.due, { ...money, cents: 'always' })}
        </span>
      </Button>
      <Span visibility="sr-only" role="status">
        {checkout.sending ? 'Placing your order' : ''}
      </Span>
      {note ? (
        <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="3">
          {note}
        </Paragraph>
      ) : null}
    </div>
  );
}

export interface CheckoutSummaryProps extends PartProps {
  title?: string;
  /** Draws a line's picture, from what the line holds. */
  picture?: (line: CartLine) => ReactNode;
  /** The cart block's promo field. */
  promo?: SummaryPromo;
  /** Under the total. */
  children?: ReactNode;
  money?: MoneyOptions;
}

/** What is being bought and what it comes to, beside the form. */
export function CheckoutSummary({
  checkout,
  title = 'Your order',
  picture,
  promo,
  children,
  money,
}: CheckoutSummaryProps) {
  const { lines, totals, due } = checkout;
  return (
    <OrderSummary
      title={title}
      lines={<OrderLines lines={lines} picture={picture} money={money} />}
      rows={orderSummaryRows(totals, money)}
      total={formatMoney(due, { ...money, cents: 'always' })}
      promo={promo}
    >
      {children}
    </OrderSummary>
  );
}

/** The same summary folded behind a line with the total, for a phone. */
export function CheckoutSummaryBar({
  label = 'Order summary',
  ...props
}: CheckoutSummaryProps & { label?: string }) {
  const { checkout, money } = props;
  return (
    <Collapse
      trigger={
        <Flex justifyContent="space-between" alignItems="center" gap="3">
          <Span textColor="primary" colorShade="on-scheme" textWeight="medium">
            <Icon name="bag-shopping" size="small" /> {label}
          </Span>
          <Strong>
            {formatMoney(checkout.due, { ...money, cents: 'always' })}
          </Strong>
        </Flex>
      }
    >
      <CheckoutSummary {...props} />
    </Collapse>
  );
}
