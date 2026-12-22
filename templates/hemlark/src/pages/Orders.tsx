import { useState } from 'react';
import { Form, Link } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Menu,
  Paragraph,
  Section,
  Span,
  Stack,
  Strong,
  Tabs,
  Tag,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { OrderProgress, type Order } from '../blocks/checkout';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { linePicture } from '../composites/Pictures';
import { SoftTag } from '../composites/SoftTag';
import { dayWords } from '../data/store';
import { orderState } from '../orders';
import { ordersOf } from '../stores';

const askAbout = (order: Order, topic: string) =>
  `/help?order=${order.id}&topic=${topic}#write`;

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <Block mb="0">
      <Span display="block" textSize="7" textColor="grey">
        {label}
      </Span>
      <Strong>{children}</Strong>
    </Block>
  );
}

/** An order in the list, whose first button says how far along it is. */
function OrderCard({ order }: { order: Order }) {
  const state = orderState(order);
  const [open, setOpen] = useState(false);
  const inMotion = !state.delivered || order.data?.repair !== undefined;
  return (
    <Box role="article" mb="0" aria-label={`Order ${order.id}`}>
      <Flex alignItems="center" flexWrap="wrap" columnGap="5" rowGap="2" mb="4">
        <Fact label="Order">{order.id}</Fact>
        <Fact label="Placed">
          {dayWords(new Date(order.placedAt), { year: true })}
        </Fact>
        <Fact label="Total">
          {formatMoney(order.totals.total, { cents: 'always' })}
        </Fact>
        <SoftTag color={state.color} isRounded ml="auto">
          <Icon name={state.icon} size="small" />
          {state.label}
        </SoftTag>
      </Flex>
      <Flex alignItems="center" flexWrap="wrap" gap="4">
        <Flex className="order-pictures" flexWrap="wrap" gap="2">
          {order.lines.map(line => (
            <Block key={line.id} mb="0">
              {linePicture(line)}
            </Block>
          ))}
        </Flex>
        <Paragraph flexGrow="1">{state.note}</Paragraph>
        <Buttons mb="0">
          {inMotion && (
            <Button
              size="small"
              color="primary"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {order.data?.repair ? 'Repair details' : 'Track'}
            </Button>
          )}
          {state.delivered && !order.data?.repair && (
            <Button
              as={Link}
              to={askAbout(order, 'Repairs')}
              size="small"
              color="primary"
            >
              Request a repair
            </Button>
          )}
          {state.returnable && (
            <Button as={Link} to={askAbout(order, 'Returns')} size="small">
              Return items
            </Button>
          )}
          <Button as={Link} to={`/order/${order.id}`} size="small">
            View order
          </Button>
        </Buttons>
      </Flex>
      {open && (
        <Block mt="4" mb="0">
          <OrderProgress steps={state.steps} current={state.current} />
        </Block>
      )}
    </Box>
  );
}

/** The account's orders, those on the way and those back for a repair. */
export function Orders() {
  const user = useSession()?.user;
  if (!user) return null;
  const all = ordersOf(user.email);
  const lists = [
    { label: 'All', orders: all },
    {
      label: 'On the way',
      orders: all.filter(order => !orderState(order).delivered),
    },
    { label: 'Repairs', orders: all.filter(order => order.data?.repair) },
  ];
  return (
    <Section>
      <Container>
        <Columns gap="6">
          <Column sizeTablet="one-third" sizeDesktop="3">
            <Flex alignItems="center" gap="3" mb="5">
              <Avatar
                name={user.name}
                color="primary"
                size="48x48"
                aria-hidden="true"
              />
              <Block mb="0">
                <Strong display="block">Hi, {user.name.split(' ')[0]}</Strong>
                <Span textSize="7" textColor="grey">
                  {user.email}
                </Span>
              </Block>
            </Flex>
            <Menu aria-label="Account">
              <Menu.List>
                <Menu.Item
                  as={Link}
                  to="/account/orders"
                  active
                  icon={<Icon name="box" />}
                >
                  Orders
                </Menu.Item>
                <Menu.Item as={Link} to="/saved" icon={<Icon name="heart" />}>
                  Saved
                </Menu.Item>
                <Menu.Item
                  as={Link}
                  to="/help#repairs"
                  icon={<Icon name="scissors" />}
                >
                  Repairs
                </Menu.Item>
                <Menu.Item
                  as={Link}
                  to="/account/security"
                  icon={<Icon name="shield-halved" />}
                >
                  Sign-in and security
                </Menu.Item>
              </Menu.List>
            </Menu>
            <Form method="post" action="/sign-out">
              <Button type="submit" size="small" mt="4">
                <Icon name="right-from-bracket" />
                <span>Sign out</span>
              </Button>
            </Form>
          </Column>
          <Column>
            <DisplayTitle as="h1" textSize="2" mb="4">
              Orders
            </DisplayTitle>
            <Tabs>
              <Tabs.List aria-label="Which orders">
                {lists.map(({ label, orders }, index) => (
                  <Tabs.Tab key={label} index={index}>
                    {label}
                    <Tag isRounded ml="2">
                      {orders.length}
                    </Tag>
                  </Tabs.Tab>
                ))}
              </Tabs.List>
              <Tabs.Content>
                {lists.map(({ label, orders }, index) => (
                  <Tabs.Content.Item key={label} index={index}>
                    {orders.length > 0 ? (
                      <Stack gap="4">
                        {orders.map(order => (
                          <OrderCard key={order.id} order={order} />
                        ))}
                      </Stack>
                    ) : (
                      <Box>
                        <EmptyState
                          icon={<Icon name="box-open" size="large" />}
                          color="primary"
                          title="Nothing here yet"
                          titleAs="h2"
                          description="Orders placed with this account’s email show up here."
                        >
                          <Button as={Link} to="/shop/new" color="primary">
                            Shop new in
                          </Button>
                        </EmptyState>
                      </Box>
                    )}
                  </Tabs.Content.Item>
                ))}
              </Tabs.Content>
            </Tabs>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
