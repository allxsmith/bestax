import { useLoaderData } from 'react-router';
import {
  Box,
  Paragraph,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { StatusTag, PageHeader, money } from '../blocks/fintech-kit';
import { brokerApi } from '../api';
import { writeShares } from '../data/stocks';

export async function activityLoader() {
  return brokerApi.account();
}

/** Every trade, the newest first. */
export function Activity() {
  const { trades } = useLoaderData<typeof activityLoader>();
  return (
    <>
      <PageHeader
        title="Activity"
        description="Every trade in the demo account."
      />
      <Box p="0">
        {trades.length ? (
          <Table isResponsive isFullwidth aria-label="Trades" mb="0">
            <Thead>
              <Tr>
                <Th scope="col">Day</Th>
                <Th scope="col">Stock</Th>
                <Th scope="col">Side</Th>
                <Th scope="col" textAlign="right">
                  Shares
                </Th>
                <Th scope="col" textAlign="right">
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
                  <Th scope="row">{symbol}</Th>
                  <Td>
                    <StatusTag color={side === 'buy' ? 'success' : 'danger'}>
                      {side === 'buy' ? 'Buy' : 'Sell'}
                    </StatusTag>
                  </Td>
                  <Td textAlign="right">{writeShares(shares)}</Td>
                  <Td textAlign="right">{money(price)}</Td>
                  <Td textAlign="right" textWeight="semibold">
                    {money(shares * price)}
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        ) : (
          <Paragraph p="5">No trades yet.</Paragraph>
        )}
      </Box>
    </>
  );
}
