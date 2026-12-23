import { Link, useParams } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
} from '@allxsmith/bestax-bulma';
import { OrderSummary } from '../blocks/cart';
import {
  OrderFacts,
  OrderLines,
  OrderProgress,
  OrderThanks,
  orderFacts,
  orderSummaryRows,
} from '../blocks/checkout';
import { Band } from '../blocks/marketing-kit';
import { formatMoney } from '../blocks/store-kit';
import { LinePicture } from '../composites/Pictures';
import { shortDay } from '../delivery';
import { orders } from '../store';
import { NotFound } from './NotFound';

/** A placed order: what is coming, when, and what happens next. */
export function Confirmed() {
  const { id = '' } = useParams();
  const order = orders.order(id);
  if (!order) return <NotFound />;
  const delivery = order.data?.delivery;
  const facts = orderFacts(order).filter(fact => fact.title !== 'Shipping');
  if (delivery)
    facts.splice(1, 0, {
      icon: 'truck',
      title: 'White-glove delivery',
      lines: [delivery, 'Two people, to the room you want it in'],
    });
  return (
    <Band tone="muted">
      <OrderThanks order={order} />
      <Block my="6">
        <OrderProgress
          current={1}
          steps={[
            { label: 'Ordered', when: shortDay(new Date(order.placedAt)) },
            { label: 'Being made', when: 'Now' },
            { label: 'We call you', when: 'A few days before' },
            {
              label: 'Delivered',
              when: delivery?.split(',').slice(0, 2).join(','),
            },
          ]}
        />
      </Block>
      <Columns isDesktop gap="5">
        <Column>
          <OrderSummary
            title="What we're making"
            lines={
              <OrderLines
                lines={order.lines}
                picture={line => <LinePicture line={line} />}
              />
            }
            rows={orderSummaryRows(order.totals, undefined, 'Tax')}
            total={formatMoney(order.totals.total, { cents: 'always' })}
          />
        </Column>
        <Column>
          <OrderFacts facts={facts} />
          <Buttons mt="5">
            <Button as={Link} to="/" color="primary">
              Back to the sofa
            </Button>
            <Button as={Link} to="/delivery">
              How delivery works
            </Button>
          </Buttons>
        </Column>
      </Columns>
    </Band>
  );
}
