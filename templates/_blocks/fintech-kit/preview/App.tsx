import { useEffect, useState } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Icon,
  Section,
  Span,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import {
  BrandMark,
  Callout,
  DemoBand,
  DemoNote,
  DemoTag,
  Figure,
  NotReal,
  PageHeader,
  PaymentRow,
  demoStore,
  dollars,
  ending,
  money,
  shortDay,
} from './blocks/fintech-kit';
import { changes } from './Changes';

// The kit on its own, for an invented bank, Pennywhistle. The one piece of
// data is whether its card is frozen, which the store keeps across reloads.
const card = demoStore('fintech-kit-preview', 'card', () => ({
  frozen: false,
}));

function Cards() {
  const [frozen, setFrozen] = useState<boolean | null>(null);
  useEffect(() => {
    void card.read().then(data => setFrozen(data.frozen));
  }, []);
  return (
    <>
      <DemoBand>
        Pennywhistle is invented for a bestax template, and nothing you type
        leaves your browser.
      </DemoBand>
      <Section>
        <Container>
          <Columns>
            <Column sizeDesktop="8">
              <PageHeader
                title="Cards"
                description="Freeze, limit and look after your cards."
                actions={<DemoTag />}
                before={
                  <BrandMark icon="feather" name="Pennywhistle" tag="Bank" />
                }
              />
              <Callout
                color={frozen ? 'info' : 'success'}
                icon={frozen ? 'snowflake' : 'circle-check'}
                title={frozen ? 'This card is frozen' : 'This card is active'}
                role="status"
                action={
                  <Button
                    size="small"
                    disabled={frozen === null}
                    onClick={async () => {
                      const next = await card.update(data => ({
                        frozen: !data.frozen,
                      }));
                      setFrozen(next.frozen);
                    }}
                  >
                    {frozen ? 'Unfreeze' : 'Freeze'}
                  </Button>
                }
              >
                Card {ending('0000000000000001')}. The store keeps this across a
                reload.
              </Callout>
              <Box p="0">
                <Flex gap="6" flexWrap="wrap" p="5">
                  <Figure
                    label="Balance"
                    value={money(1286.4)}
                    note={`due ${shortDay('2027-01-08')}`}
                    size="3"
                  />
                  <Figure label="Limit" value={dollars(7000)} />
                </Flex>
                <Divider my="0" />
                <PaymentRow
                  icon="basket-shopping"
                  title="Marrow & Vine Market"
                  detail="Groceries · Today, 9:41"
                  amount={money(-64.18)}
                />
                <Divider my="0" />
                <PaymentRow
                  icon="building"
                  tone="success"
                  title="Payroll, Calder Street Design"
                  detail="Income · Yesterday"
                  amount={money(2650, { sign: true })}
                  tag={<PaleTag color="success">Paid</PaleTag>}
                />
              </Box>
            </Column>
            <Column sizeDesktop="4">
              <DemoNote
                action={
                  <Button
                    size="small"
                    isOutlined
                    color="warning"
                    onClick={async () => setFrozen((await card.reset()).frozen)}
                  >
                    <Icon name="rotate-left" />
                    <Span>Reset the data</Span>
                  </Button>
                }
              >
                Every account, card and figure is made up in your browser.
              </DemoNote>
            </Column>
          </Columns>
          <NotReal name="Pennywhistle" kind="bank">
            Card forms take only the demo&apos;s test numbers.
          </NotReal>
        </Container>
      </Section>
    </>
  );
}

const routes: RouteObject[] = [
  { path: '/', Component: Cards },
  changes,
  { path: '*', Component: Cards },
];

const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});

export default function App() {
  return <RouterProvider router={router} useTransitions={false} />;
}
