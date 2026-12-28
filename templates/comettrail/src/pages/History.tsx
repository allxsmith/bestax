import { useState } from 'react';
import { useLoaderData } from 'react-router';
import {
  Block,
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Select,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { PageHeader, StatusTag } from '../blocks/fintech-kit';
import { saveFile } from '../blocks/file-save';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { COINS } from '../data/coins';
import { dateBack, writeDate } from '../data/days';
import { historyCsv, historyOf, type Entry } from '../data/history';
import { DDLR } from '../data/moves';

export async function historyLoader() {
  const { state, cashback } = await exchangeApi.card();
  return { state, cashback };
}

const KINDS = [
  ['all', 'Everything'],
  ['trade', 'Trades'],
  ['in', 'Deposits'],
  ['out', 'Withdrawals'],
  ['cashback', 'Cashback'],
];
const SPANS = [
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['all', 'All dates'],
];

/** Everything that moved in the account, narrowed and saved to a file. */
export function History() {
  const { state, cashback } = useLoaderData<typeof historyLoader>();
  const [kind, setKind] = useState('all');
  const [symbol, setSymbol] = useState('all');
  const [span, setSpan] = useState('30');
  const every = historyOf(state, cashback);
  const since = span === 'all' ? '' : dateBack(Number(span) - 1);
  const entries = every.filter(
    entry =>
      (kind === 'all' || entry.kind === kind) &&
      (symbol === 'all' || entry.symbol === symbol) &&
      entry.when >= since
  );
  const filters = [
    { label: 'What', value: kind, onPick: setKind, options: KINDS },
    {
      label: 'Coin',
      value: symbol,
      onPick: setSymbol,
      options: [
        ['all', 'Every coin'],
        ...COINS.map(coin => [coin.symbol, coin.name]),
        [DDLR, 'Demo dollars'],
      ],
    },
    { label: 'When', value: span, onPick: setSpan, options: SPANS },
  ];
  return (
    <>
      <PageHeader
        title="History"
        description="Trades, deposits, withdrawals and cashback, the newest first."
        actions={
          <Button
            disabled={!entries.length}
            onClick={() =>
              saveFile(
                `comettrail-history-${dateBack(0)}.csv`,
                historyCsv(entries),
                'text/csv'
              )
            }
          >
            <Icon name="download" />
            <Span>Save as a CSV file</Span>
          </Button>
        }
      />
      <Box p="4">
        <Flex flexWrap="wrap" gap="3">
          {filters.map(({ label, value, onPick, options }) => (
            <Block
              key={label}
              mb="0"
              flexGrow="1"
              style={{ flexBasis: '9rem' }}
            >
              <Select
                aria-label={label}
                isFullwidth
                value={value}
                onChange={event => onPick(event.target.value)}
              >
                {options.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
            </Block>
          ))}
        </Flex>
      </Box>
      <SectionBox
        icon="clock-rotate-left"
        title="What moved"
        note={
          <Span role="status">
            {entries.length} of {every.length}
          </Span>
        }
        flush
        pb="4"
      >
        {entries.length ? (
          <Table isResponsive isFullwidth aria-label="History" mb="0">
            <Thead>
              <Tr>
                <Th scope="col" displayMobile="none">
                  Day
                </Th>
                <Th scope="col">What</Th>
                <Th scope="col" displayMobile="none">
                  Detail
                </Th>
                <Th scope="col" textAlign="right">
                  Amount
                </Th>
                <Th scope="col" displayMobile="none">
                  Status
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {entries.map(entry => (
                <Row key={`${entry.kind}-${entry.id}`} {...entry} />
              ))}
            </Tbody>
          </Table>
        ) : (
          <Paragraph px="5" pb="4">
            Nothing like that here. Try another coin, or a longer time.
          </Paragraph>
        )}
      </SectionBox>
    </>
  );
}

function Row({ icon, what, detail, amount, isIn, status, when }: Entry) {
  const tag = (
    <StatusTag color={status === 'On its way' ? 'info' : undefined}>
      {status}
    </StatusTag>
  );
  return (
    <Tr>
      <Td displayMobile="none" style={{ whiteSpace: 'nowrap' }}>
        {writeDate(when)}
      </Td>
      <Th scope="row">
        <Icon name={icon} size="small" textColor="grey" /> {what}
        {/* What the columns a phone has no room for say. */}
        <Block mb="0" displayTablet="none" textWeight="normal">
          <Paragraph textSize="7" style={{ overflowWrap: 'anywhere' }}>
            {writeDate(when)}. {detail}
          </Paragraph>
          <Block mt="1">{tag}</Block>
        </Block>
      </Th>
      <Td displayMobile="none" style={{ overflowWrap: 'anywhere' }}>
        {detail}
      </Td>
      <Td
        textAlign="right"
        textWeight="semibold"
        style={{ whiteSpace: 'nowrap' }}
      >
        <Span
          textColor={isIn ? 'success' : undefined}
          colorShade={isIn ? 'on-scheme' : undefined}
        >
          {amount}
        </Span>
      </Td>
      <Td displayMobile="none">{tag}</Td>
    </Tr>
  );
}
