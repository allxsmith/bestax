/**
 * An order once it's placed: its lines, its facts, how far along it is, and
 * the thanks over them. A confirmation page puts them together, and an
 * account's order page can use the same ones.
 */
import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Flex,
  Icon,
  Paragraph,
  Span,
  Steps,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { cartSummaryRows, type SummaryRow } from '../cart';
import { formatMoney, type CartLine, type MoneyOptions } from '../store-kit';
import type { Order, OrderTotals } from './types';

/** An order's sums as the rows of the cart block's `OrderSummary`. */
export function orderSummaryRows(
  totals: OrderTotals,
  money?: MoneyOptions,
  taxLabel = 'Estimated tax'
): SummaryRow[] {
  const always: MoneyOptions = { ...money, cents: 'always' };
  const rows = cartSummaryRows(totals, money, {
    tax: taxLabel,
    taxValue: totals.tax === undefined ? null : formatMoney(totals.tax, always),
  });
  // With the shipping, before the tax, which is the last row when there is one.
  if (totals.extras)
    rows.splice(
      rows.length - (totals.tax === undefined ? 0 : 1),
      0,
      ...totals.extras.map(({ label, amount }) => ({
        label,
        value: formatMoney(amount, always),
      }))
    );
  if (totals.credit)
    rows.push({
      label: 'Already covered',
      value: `-${formatMoney(totals.credit, always)}`,
      tone: 'success',
    });
  return rows;
}

/** What was bought: each line's picture, what was picked, how many, and its price. */
export function OrderLines({
  lines,
  picture,
  money,
  ariaLabel = 'In this order',
}: {
  lines: CartLine[];
  /** Draws a line's picture, from what the line holds. */
  picture?: (line: CartLine) => ReactNode;
  money?: MoneyOptions;
  ariaLabel?: string;
}) {
  return (
    <ul className="checkout-lines" aria-label={ariaLabel}>
      {lines.map(line => (
        <li key={line.id}>
          <Flex alignItems="center" gap="3">
            {picture ? (
              <Block mb="0" className="checkout-line-picture">
                {picture(line)}
              </Block>
            ) : null}
            <Block mb="0" className="checkout-line-what">
              <Paragraph textSize="7" textWeight="medium">
                <Strong>{line.name}</Strong>
                {line.quantity > 1 ? ` × ${line.quantity}` : ''}
              </Paragraph>
              {line.details?.map(detail => (
                <Paragraph key={detail} textSize="7" textColor="grey">
                  {detail}
                </Paragraph>
              ))}
            </Block>
            <Span textSize="7" className="checkout-amount">
              <Strong>
                {formatMoney(line.price * line.quantity, {
                  ...money,
                  cents: 'always',
                })}
              </Strong>
            </Span>
          </Flex>
        </li>
      ))}
    </ul>
  );
}

/** One thing to know about an order: where it goes, how, and how it was paid. */
export interface OrderFact {
  icon: string;
  title: string;
  lines: ReactNode[];
}

/** Where an order goes, how, and what paid for it. Add to them, or write your own. */
export function orderFacts(order: Order, money?: MoneyOptions): OrderFact[] {
  const { address, shipping, totals, payment } = order;
  const facts: OrderFact[] = [
    {
      icon: 'location-dot',
      title: 'Delivering to',
      lines: [
        `${address.firstName} ${address.lastName}`,
        address.street,
        `${address.city}, ${address.region} ${address.postal}`,
      ],
    },
  ];
  if (shipping) {
    const price = totals.shipping
      ? formatMoney(totals.shipping, money)
      : 'free';
    facts.push({
      icon: 'truck-fast',
      title: 'Shipping',
      lines: [
        `${shipping.label}, ${price}`,
        ...(shipping.arrives ? [`Arrives ${shipping.arrives}`] : []),
      ],
    });
  }
  facts.push({
    icon: 'credit-card',
    title: 'Paid with',
    lines: [
      payment.lastFour
        ? `Test card ending ${payment.lastFour}`
        : 'No card needed',
      'Nothing was charged',
    ],
  });
  return facts;
}

export function OrderFacts({ facts }: { facts: OrderFact[] }) {
  return (
    <ul className="checkout-facts">
      {facts.map(fact => (
        <li key={fact.title}>
          <Flex gap="3">
            <Icon name={fact.icon} textColor="primary" colorShade="on-scheme" />
            <div>
              <Strong>{fact.title}</Strong>
              {fact.lines.map((line, at) => (
                <Paragraph key={at}>{line}</Paragraph>
              ))}
            </div>
          </Flex>
        </li>
      ))}
    </ul>
  );
}

/** How far along an order is, a step each with when it was, or will be. */
export function OrderProgress({
  steps,
  current,
}: {
  steps: { label: string; when?: string }[];
  /** The step it's at, from 0. */
  current: number;
}) {
  return (
    <Box p="5" mb="5">
      <Steps
        color="primary"
        showStepNumbers
        mobileMode="compact"
        value={current}
        items={steps.map(step => ({
          label: (
            <>
              {step.label}
              {step.when ? (
                <Span
                  display="block"
                  textSize="7"
                  textWeight="normal"
                  textColor="grey"
                >
                  {step.when}
                </Span>
              ) : null}
            </>
          ),
        }))}
      />
    </Box>
  );
}

/** The top of a confirmation: the thanks, the order's number and where the receipt went. */
export function OrderThanks({
  order,
  title = `Thank you, ${order.address.firstName}`,
  children,
  centered = true,
}: {
  order: Order;
  title?: ReactNode;
  /** In place of the line that gives the number and the receipt's address. */
  children?: ReactNode;
  centered?: boolean;
}) {
  return (
    <Block mb="6" textAlign={centered ? 'centered' : undefined}>
      <Tag color="success" isLight size="large" mb="4" aria-hidden="true">
        <Icon name="check" />
      </Tag>
      <Title as="h1" textSize="2" mb="3">
        {title}
      </Title>
      <Paragraph textSize="5" mb="4">
        {children ?? (
          <>
            Order <Strong>{order.id}</Strong> is in. A receipt is on its way to{' '}
            {order.email}.
          </>
        )}
      </Paragraph>
      <Tag
        color="info"
        isLight
        isRounded
        size="medium"
        className="checkout-demo"
      >
        <Icon name="compass" variant="regular" size="small" />
        <span>A demo: the receipt is in the page viewer's inbox</span>
      </Tag>
    </Block>
  );
}
