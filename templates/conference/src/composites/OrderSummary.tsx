import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Divider,
  Flex,
  IconText,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { DISCOUNT, money } from '../content';
import { totals, type Order } from '../order';

const Row = ({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'success';
}) => (
  <Flex
    justifyContent="space-between"
    gap="3"
    mb="2"
    textWeight={strong ? 'semibold' : undefined}
    textSize={strong ? '5' : undefined}
  >
    <dt>{label}</dt>
    <dd>
      <Span textColor={tone} colorShade={tone && 'on-scheme'}>
        {value}
      </Span>
    </dd>
  </Flex>
);

/** What's being bought and what it comes to, with the code's field between. */
export function OrderSummary({
  order,
  children,
}: {
  order: Pick<Order, 'tickets' | 'workshops' | 'code'>;
  /** The discount code's field. */
  children?: ReactNode;
}) {
  const { lines, subtotal, discount, total } = totals(order);
  return (
    <Box className="glasspier-sticky" aria-live="polite">
      <Title as="h2" textSize="5" textWeight="semibold">
        Your order
      </Title>
      {lines.length === 0 && (
        <Paragraph textColor="grey">
          Nothing yet. Add a ticket to start.
        </Paragraph>
      )}
      {lines.map(line => (
        <Flex key={line.label} justifyContent="space-between" gap="3" mb="3">
          <Block mb="0">
            <Strong display="block">{line.label}</Strong>
            <Span textSize="7">{line.note}</Span>
          </Block>
          <Block mb="0" textAlign="right">
            {line.was && (
              <Span display="block" textSize="7" textColor="grey">
                <s>{money(line.was)}</s>
              </Span>
            )}
            <Strong>{money(line.amount)}</Strong>
          </Block>
        </Flex>
      ))}
      {children && (
        <>
          <Divider my="4" />
          {children}
        </>
      )}
      <Divider my="4" />
      <dl>
        <Row label="Subtotal" value={money(subtotal)} />
        {discount > 0 && (
          <Row
            label={DISCOUNT.code}
            value={`−${money(discount)}`}
            tone="success"
          />
        )}
        <Divider my="3" />
        <Row label="Total" value={money(total)} strong />
      </dl>
      <Block mt="5" mb="0" textSize="7">
        <IconText
          flexWrap="nowrap"
          display="flex"
          mb="2"
          gap="1"
          iconProps={{ name: 'envelope-open-text', textColor: 'grey' }}
        >
          Tickets arrive by email straight away
        </IconText>
        <IconText
          flexWrap="nowrap"
          display="flex"
          gap="1"
          iconProps={{ name: 'right-left', textColor: 'grey' }}
        >
          Free name changes until June 10
        </IconText>
      </Block>
    </Box>
  );
}
