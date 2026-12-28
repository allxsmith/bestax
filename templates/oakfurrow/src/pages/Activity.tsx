import { useLoaderData } from 'react-router';
import {
  Block,
  Box,
  Paragraph,
  Span,
  Table,
  Tabs,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { StatusTag, PageHeader, money } from '../blocks/fintech-kit';
import { brokerApi, type Side, type Trade } from '../api';
import { WaitingOrders } from '../composites/WaitingOrders';
import { writeShares } from '../data/stocks';

export async function activityLoader() {
  return brokerApi.account();
}

function SideTag({ side }: { side: Side }) {
  return (
    <StatusTag color={side === 'buy' ? 'success' : 'danger'}>
      {side === 'buy' ? 'Buy' : 'Sell'}
    </StatusTag>
  );
}

/** Every trade, the newest first. */
function Trades({ trades }: { trades: Trade[] }) {
  return (
    <Box p="0" overflow="hidden">
      {trades.length ? (
        <Table isResponsive isFullwidth aria-label="Trades" mb="0">
          <Thead>
            <Tr>
              <Th scope="col">Day</Th>
              <Th scope="col">Stock</Th>
              <Th scope="col" displayMobile="none">
                Side
              </Th>
              <Th scope="col" textAlign="right" displayMobile="none">
                Shares
              </Th>
              <Th scope="col" textAlign="right" displayMobile="none">
                Price
              </Th>
              <Th scope="col" textAlign="right">
                Total
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {trades.map(({ id, when, symbol, side, shares, price }) => (
              <Tr key={id}>
                <Td style={{ whiteSpace: 'nowrap' }}>{when}</Td>
                <Th scope="row">
                  {symbol}
                  <Block mt="1" mb="0" displayTablet="none">
                    <SideTag side={side} />
                  </Block>
                </Th>
                <Td displayMobile="none">
                  <SideTag side={side} />
                </Td>
                <Td textAlign="right" displayMobile="none">
                  {writeShares(shares)}
                </Td>
                <Td textAlign="right" displayMobile="none">
                  {money(price)}
                </Td>
                <Td textAlign="right" textWeight="semibold">
                  {money(shares * price)}
                  <Paragraph
                    displayTablet="none"
                    textSize="7"
                    textColor="grey"
                    textWeight="normal"
                  >
                    {writeShares(shares)} at {money(price)}
                  </Paragraph>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      ) : (
        <Paragraph p="5">No trades yet.</Paragraph>
      )}
    </Box>
  );
}

/** The orders that wait for a price, and every trade. */
export function Activity() {
  const { trades, waiting } = useLoaderData<typeof activityLoader>();
  return (
    <>
      <PageHeader
        title="Activity"
        description="Orders waiting for their price, and every trade."
      />
      <Tabs aria-label="Activity">
        <Tabs.List>
          <Tabs.Tab index={0}>
            <Span mr="2">Waiting</Span>
            <Tag isRounded>{waiting.length}</Tag>
          </Tabs.Tab>
          <Tabs.Tab index={1}>
            <Span mr="2">Trades</Span>
            <Tag isRounded>{trades.length}</Tag>
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content style={{ paddingInline: 0 }}>
          <Tabs.Content.Item index={0}>
            <WaitingOrders orders={waiting} />
          </Tabs.Content.Item>
          <Tabs.Content.Item index={1}>
            <Trades trades={trades} />
          </Tabs.Content.Item>
        </Tabs.Content>
      </Tabs>
    </>
  );
}
