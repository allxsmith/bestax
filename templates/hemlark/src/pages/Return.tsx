import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Message,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  Select,
  Stack,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  nextId,
  paidFor,
  returnable,
  returns,
  splitRefund,
  type Return,
  type ReturnLine,
} from '../aftercare';
import { api } from '../api';
import { OrderSummary } from '../blocks/cart';
import {
  CheckoutSection,
  OrderProgress,
  amountDue,
  type Order,
} from '../blocks/checkout';
import { formatMoney, type CartLine } from '../blocks/store-kit';
import { Crumbs } from '../composites/Crumbs';
import { DisplayTitle } from '../composites/DisplayTitle';
import { useFocusAfterSwap } from '../composites/focus';
import { OrderMissing } from '../composites/OrderMissing';
import { linePicture } from '../composites/Pictures';
import { PostLabel } from '../composites/PostLabel';
import { soft } from '../composites/soft';
import { RETURN_DAYS } from '../data/store';
import { useSay } from '../composites/useSay';
import { findPiece } from '../data/products';
import { useKept } from '../list';
import { orderState } from '../orders';
import { findOrder, holdStock, lineId, useStock } from '../stores';

const TITLE = 'return-title';

const WHY = [
  'Too small',
  'Too big',
  'Not my color',
  'Not what I expected',
  'It has a fault',
  'Changed my mind',
];

const money = (amount: number) => formatMoney(amount, { cents: 'always' });

function Trail({ order, here }: { order: Order; here: string }) {
  return (
    <Crumbs
      items={[
        { label: 'Orders', to: '/account/orders' },
        { label: order.id, to: `/order/${order.id}` },
        { label: here, to: `/order/${order.id}/return` },
      ]}
    />
  );
}

/** One piece of the order: whether it goes back, why, and what comes instead. */
function ReturnPiece({
  line,
  value,
  held,
  onChange,
}: {
  line: CartLine;
  value?: ReturnLine;
  /** How many of a line the order's other swaps take. */
  held: (swap: string) => number;
  onChange: (next?: ReturnLine) => void;
}) {
  const stock = useStock();
  const piece = findPiece(line.productId);
  const swaps = (piece?.colors ?? []).flatMap(({ name }) =>
    (piece?.sizes ?? [])
      .filter(
        size =>
          piece !== undefined &&
          stock(piece, name, size) - held(lineId(piece.id, name, size)) >=
            line.quantity &&
          lineId(piece.id, name, size) !== line.id
      )
      .map(size => ({ id: lineId(line.productId, name, size), name, size }))
  );
  return (
    <Box shadow="shadowless" className="return-piece" mb="0">
      <Checkbox
        checked={value !== undefined}
        onChange={event =>
          onChange(
            event.target.checked ? { line: line.id, why: WHY[0] } : undefined
          )
        }
      >
        {' '}
        <Strong>{line.name}</Strong>, {line.details?.join(', ')},{' '}
        {money(line.price * line.quantity)}
        {line.quantity > 1 && ` for ${String(line.quantity)}`}
      </Checkbox>
      <Flex gap="4" mt="3">
        <Block mb="0" className="return-picture">
          {linePicture(line)}
        </Block>
        {value && (
          <Block mb="0" flexGrow="1">
            <Columns gap="3" mb="0">
              <Column>
                <Select
                  label="Why?"
                  isFullwidth
                  value={value.why}
                  onChange={event =>
                    onChange({ ...value, why: event.target.value })
                  }
                >
                  {WHY.map(each => (
                    <option key={each}>{each}</option>
                  ))}
                </Select>
              </Column>
              <Column>
                <Select
                  label="Swap it for"
                  isFullwidth
                  value={value.swap ?? ''}
                  onChange={event =>
                    onChange({
                      ...value,
                      swap: event.target.value || undefined,
                    })
                  }
                >
                  <option value="">Nothing, refund me</option>
                  {swaps.map(({ id, name, size }) => (
                    <option key={id} value={id}>
                      {name} · {size}, in stock
                    </option>
                  ))}
                </Select>
              </Column>
            </Columns>
            {value.swap && (
              <Paragraph textColor="success" colorShade="on-scheme" mt="2">
                <Icon name="arrows-rotate" size="small" /> We hold it for you
                while yours travels back.
              </Paragraph>
            )}
          </Block>
        )}
      </Flex>
    </Box>
  );
}

function StartReturn({ order, until }: { order: Order; until: string }) {
  const [picked, setPicked] = useState<ReturnLine[]>([]);
  const [refundTo, setRefundTo] = useState<Return['refundTo']>(
    amountDue(order.totals) > 0 ? 'card' : 'credit'
  );
  const [send, setSend] = useState<Return['send']>('label');
  const [problem, setProblem] = useState('');
  const [say, said] = useSay();
  const refuse = (why: string) => {
    setProblem(why);
    say(why);
  };
  const stock = useStock();
  const lines = returnable(order);
  const back = picked.flatMap(each => {
    const line = lines.find(({ id }) => id === each.line);
    return line ? [{ ...each, line, paid: paidFor(order, line) }] : [];
  });
  const refunded = back.filter(each => !each.swap);
  const goods = refunded.reduce((sum, each) => sum + each.paid.goods, 0);
  const tax = refunded.reduce((sum, each) => sum + each.paid.tax, 0);

  /** How many of a line the other pieces' swaps take. */
  const held = (swap: string, except: CartLine) =>
    back
      .filter(each => each.swap === swap && each.line.id !== except.id)
      .reduce((sum, each) => sum + each.line.quantity, 0);
  const split = splitRefund(order, goods + tax, refundTo);

  const start = () => {
    if (picked.length === 0) {
      refuse('Pick what is coming back first.');
      return;
    }
    // Another tab may have sold one since it was picked.
    const gone = back.find(({ swap, line }) => {
      const piece = findPiece(line.productId);
      const [, color = '', size = ''] = swap?.split(':') ?? [];
      return (
        swap &&
        (!piece || stock(piece, color, size) < line.quantity + held(swap, line))
      );
    });
    if (gone) {
      refuse(
        `The swap for the ${gone.line.name} has sold out. Pick another one.`
      );
      return;
    }
    const others = returns.get();
    const made: Return = {
      id: nextId('R', 5082, others),
      order: order.id,
      startedAt: new Date().toISOString(),
      lines: picked,
      refund: goods + tax,
      refundTo,
      send,
    };
    for (const { swap, line } of back) if (swap) holdStock(swap, line.quantity);
    returns.set([made, ...others]);
    window.scrollTo(0, 0);
    // The return stands without its email, as it would in a real store.
    void api
      .question({
        to: order.email,
        subject: `Your return ${made.id}`,
        text: `Mail it by ${until}. ${goods + tax > 0 ? `${money(goods + tax)} comes back once we have checked it. ` : ''}This is a demo, so nothing is refunded.`,
        link: `/order/${order.id}/return`,
      })
      .catch(() => undefined);
  };

  return (
    <>
      <Trail order={order} here="Return" />
      <DisplayTitle as="h1" id={TITLE} tabIndex={-1} textSize="1" mb="2">
        Return or exchange
      </DisplayTitle>
      <Paragraph mb="5">
        From order {order.id}. You have until {until}.
      </Paragraph>
      <Columns isDesktop gap="5">
        <Column>
          <Box>
            <CheckoutSection n={1} title="What is coming back?">
              <Stack gap="3">
                {lines.map(line => (
                  <ReturnPiece
                    key={line.id}
                    line={line}
                    value={picked.find(each => each.line === line.id)}
                    held={swap => held(swap, line)}
                    onChange={next => {
                      setProblem('');
                      setPicked(now => [
                        ...now.filter(each => each.line !== line.id),
                        ...(next ? [next] : []),
                      ]);
                    }}
                  />
                ))}
              </Stack>
            </CheckoutSection>
            <CheckoutSection n={2} title="How should we refund you?">
              <Radios
                name="refund-to"
                label="How should we refund you?"
                labelProps={{ className: 'is-sr-only' }}
                value={refundTo}
                onChange={next => setRefundTo(next as Return['refundTo'])}
              >
                <Columns gap="3" flexGrow="1">
                  {/* An order a gift card paid for in full has no card to refund. */}
                  {amountDue(order.totals) > 0 && (
                    <Column>
                      <RadioCard
                        value="card"
                        hasIndicator
                        color="primary"
                        title="Back to your card"
                        description={
                          order.payment.lastFour
                            ? `Test card ending ${order.payment.lastFour}, in 3 to 5 days`
                            : 'The way you paid, in 3 to 5 days'
                        }
                      />
                    </Column>
                  )}
                  <Column>
                    <RadioCard
                      value="credit"
                      hasIndicator
                      color="primary"
                      title="Store credit"
                      description="A gift card, ready as soon as it lands"
                    />
                  </Column>
                </Columns>
              </Radios>
            </CheckoutSection>
            <CheckoutSection n={3} title="How will you send it?">
              <Radios
                name="send-by"
                label="How will you send it?"
                labelProps={{ className: 'is-sr-only' }}
                value={send}
                onChange={next => setSend(next as Return['send'])}
              >
                <Columns gap="3" flexGrow="1">
                  <Column>
                    <RadioCard
                      value="label"
                      hasIndicator
                      color="primary"
                      title="Print a label"
                      description="Prepaid, saved as a file"
                    />
                  </Column>
                  <Column>
                    <RadioCard
                      value="code"
                      hasIndicator
                      color="primary"
                      title="Show a code"
                      description="They print it at the counter"
                    />
                  </Column>
                </Columns>
              </Radios>
            </CheckoutSection>
          </Box>
        </Column>
        <Column sizeDesktop="4">
          <Block className="stays-in-view">
            <OrderSummary
              title="Your return"
              totalLabel="You get back"
              total={money(goods + tax)}
              rows={[
                ...back.map(({ line, swap, paid }) => ({
                  label: swap
                    ? `${line.name}, swapped for ${swap.split(':').slice(1).join(' ')}`
                    : line.name,
                  value: swap ? 'Even' : money(paid.goods),
                })),
                ...(tax ? [{ label: 'Tax', value: money(tax) }] : []),
                { label: 'Return shipping', value: 'Free' },
              ]}
            >
              {refundTo === 'card' && split.credit > 0 && (
                <Paragraph textSize="7" mt="3">
                  {money(split.card)} goes to your card, which is what it paid,
                  and {money(split.credit)} comes back as store credit.
                </Paragraph>
              )}
              {said}
              {problem && (
                <Message color="danger" mt="4">
                  {problem}
                </Message>
              )}
              <Button
                color="primary"
                size="medium"
                isFullwidth
                mt="4"
                onClick={start}
              >
                Start the return
              </Button>
              <Paragraph textSize="7" textColor="grey" mt="3">
                Changed your mind? Cancel any time before you mail it. A demo:
                nothing is refunded.
              </Paragraph>
            </OrderSummary>
          </Block>
        </Column>
      </Columns>
    </>
  );
}

function ReturnStarted({
  order,
  made,
  until,
}: {
  order: Order;
  made: Return;
  until: string;
}) {
  const swapped = made.lines.filter(each => each.swap);
  const split = splitRefund(order, made.refund, made.refundTo);
  const cancel = () => {
    for (const each of swapped) {
      const line = order.lines.find(({ id }) => id === each.line);
      if (each.swap && line) holdStock(each.swap, -line.quantity);
    }
    returns.set(returns.get().filter(({ id }) => id !== made.id));
  };
  return (
    <Container breakpoint="tablet" isMax>
      <Trail order={order} here={`Return ${made.id}`} />
      <Block textAlign="centered" mb="5">
        <DisplayTitle as="h1" id={TITLE} tabIndex={-1} textSize="1" mb="3">
          {made.send === 'code' ? 'Your code is ready' : 'Your label is ready'}
        </DisplayTitle>
        <Paragraph>
          Return {made.id}, from order {order.id}. Mail it by {until}.
        </Paragraph>
      </Block>
      <PostLabel
        id={made.id}
        asCode={made.send === 'code'}
        from={`${order.address.firstName} ${order.address.lastName}`}
      />
      <OrderProgress
        current={0}
        steps={[
          { label: 'Mail it', when: `By ${until}` },
          { label: 'We check it', when: '1 to 2 days' },
          ...(swapped.length
            ? [{ label: 'Your swap is sent', when: 'Same day' }]
            : []),
          ...(split.card
            ? [{ label: 'Refunded', when: money(split.card) }]
            : []),
          ...(split.credit
            ? [{ label: 'Store credit', when: money(split.credit) }]
            : []),
        ]}
      />
      <Buttons isCentered>
        <Button as={Link} to={`/order/${order.id}`}>
          Back to the order
        </Button>
        <Button {...soft('danger')} onClick={cancel}>
          Cancel this return
        </Button>
      </Buttons>
    </Container>
  );
}

/** Sends back pieces of an order, for a refund or another size. */
export function ReturnPage() {
  const order = findOrder(useParams().id ?? '');
  const made = useKept(returns).find(each => each.order === order?.id);
  useFocusAfterSwap(made?.id ?? '', TITLE);
  if (!order) return <OrderMissing />;
  const { returnable: open, until = '', delivered } = orderState(order);
  return (
    <Section>
      <Container>
        {made ? (
          <ReturnStarted order={order} made={made} until={until} />
        ) : open ? (
          <StartReturn order={order} until={until} />
        ) : (
          <EmptyState
            icon={<Icon name="rotate-left" size="large" />}
            color="primary"
            title={
              delivered
                ? `The ${String(RETURN_DAYS)} days for this one are over`
                : 'Returns open once it arrives'
            }
            titleAs="h1"
            description={
              delivered
                ? 'We can still mend it, free, for as long as you own it.'
                : `You have ${String(RETURN_DAYS)} days from the day it lands.`
            }
          >
            <Button as={Link} to={`/order/${order.id}`} color="primary">
              Back to the order
            </Button>
            {delivered && (
              <Button as={Link} to={`/repairs/book?order=${order.id}`}>
                Book a repair
              </Button>
            )}
          </EmptyState>
        )}
      </Container>
    </Section>
  );
}
