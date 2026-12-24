import { useState } from 'react';
import { Link, useLoaderData, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  CopyButton,
  Field,
  Flex,
  Input,
  Paragraph,
  SegmentedControl,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  Callout,
  PageHeader,
  PaymentRow,
  dollars,
  money,
  typedAmount,
  useChange,
} from '../blocks/fintech-kit';
import { useQuote } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { AddressMark } from '../composites/AddressMark';
import { CoinSelect } from '../composites/CoinSelect';
import { useSay } from '../composites/useSay';
import { writeCoins, type Coin } from '../data/coins';
import { writeDate } from '../data/days';
import { historyOf } from '../data/history';
import { ARRIVES, MOST_IN, addressOf, askedCoin } from '../data/moves';

export async function depositLoader() {
  return exchangeApi.account();
}

/** Brings in demo dollars or a coin, both by pretending. */
export function Deposit() {
  const account = useLoaderData<typeof depositLoader>();
  const [asked, ask] = useSearchParams();
  const isCash = asked.get('of') === 'dollars';
  const [said, setSaid] = useState('');
  const lately = historyOf(account, [])
    .filter(({ kind }) => kind === 'in')
    .slice(0, 5);
  const go = (next: Record<string, string>) => {
    setSaid('');
    ask(next, { replace: true, preventScrollReset: true });
  };
  return (
    <>
      <PageHeader
        title="Deposit"
        description="Bring in demo dollars, or a coin."
      />
      <Columns isDesktop>
        <Column sizeDesktop="7">
          <Box p="5">
            <SegmentedControl
              aria-label="What to bring in"
              mb="5"
              value={isCash ? 'dollars' : 'coins'}
              onChange={value => go(value === 'dollars' ? { of: value } : {})}
            >
              <SegmentedControl.Segment value="dollars">
                Demo dollars
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="coins">
                Coins
              </SegmentedControl.Segment>
            </SegmentedControl>
            {isCash ? (
              <CashIn onDone={setSaid} />
            ) : (
              <CoinIn
                symbol={asked.get('coin')}
                onCoin={coin => go({ coin })}
                onDone={setSaid}
              />
            )}
            <Block role="status" mb="0" mt="4">
              {said && <Callout color="success" icon="check" title={said} />}
            </Block>
          </Box>
        </Column>
        <Column>
          <SectionBox
            icon="clock-rotate-left"
            title="Came in lately"
            flush
            pb="4"
          >
            {lately.length ? (
              lately.map(({ id, symbol, detail, amount, when }) => (
                <PaymentRow
                  key={id}
                  icon="arrow-down"
                  title={symbol}
                  detail={`${detail}, ${writeDate(when)}`}
                  amount={amount.replace(` ${symbol}`, '')}
                  tone="success"
                />
              ))
            ) : (
              <Paragraph px="5">Nothing yet.</Paragraph>
            )}
            <Block px="5" pt="3" mb="0">
              <Link to="/app/history">See the whole history</Link>
            </Block>
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}

function CashIn({ onDone }: { onDone: (words: string) => void }) {
  const { busy, error, run } = useChange();
  const { stop, region } = useSay();
  const [text, setText] = useState('500');
  const [checked, setChecked] = useState(false);
  const amount = Math.round(typedAmount(text) * 100) / 100;
  const problem = !(amount > 0)
    ? 'Enter an amount over zero.'
    : amount > MOST_IN
      ? `One deposit brings ${dollars(MOST_IN)} at most.`
      : undefined;
  return (
    <form
      noValidate
      aria-label="Bring in demo dollars"
      onSubmit={async event => {
        event.preventDefault();
        setChecked(true);
        if (problem) stop(problem);
        if (problem || busy) return;
        if (await run(() => exchangeApi.deposit({ symbol: 'DDLR', amount })))
          onDone(`${money(amount)} arrived.`);
      }}
    >
      <Input
        label="Amount, in demo dollars"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        color={checked && problem ? 'danger' : undefined}
        aria-invalid={(checked && Boolean(problem)) || undefined}
        message={checked ? problem : undefined}
        onChange={event => {
          setText(event.target.value);
          onDone('');
        }}
      />
      <Buttons mb="4">
        {['100', '500', '1000', '5000'].map(value => (
          <Button
            key={value}
            type="button"
            size="small"
            onClick={() => {
              setText(value);
              onDone('');
            }}
          >
            {dollars(Number(value))}
          </Button>
        ))}
      </Buttons>
      <Callout
        icon="flask"
        color="warning"
        title="There is no bank behind this"
      >
        So there&apos;s no account or card to give. The amount is all it asks.
      </Callout>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      <Button
        type="submit"
        color="primary"
        isFullwidth
        isLoading={busy}
        style={{ height: 'auto', whiteSpace: 'normal' }}
      >
        Pretend {amount > 0 ? money(amount) : 'it'} arrived
      </Button>
      {region}
    </form>
  );
}

function CoinIn({
  symbol,
  onCoin,
  onDone,
}: {
  symbol: string | null;
  onCoin: (symbol: string) => void;
  onDone: (words: string) => void;
}) {
  const coin = askedCoin(symbol);
  const address = addressOf(coin);
  return (
    <>
      <CoinSelect coin={coin} onCoin={onCoin} />
      <Field label={`Your ${coin.name} address`} labelProps={{ as: 'p' }}>
        <Flex alignItems="center" flexWrap="wrap" gap="4">
          <AddressMark coin={coin} address={address} />
          <Block mb="0" flexGrow="1" style={{ flexBasis: '10rem' }}>
            <Box hasShadow={false} bgColor="scheme-main-bis" p="3" mb="3">
              <Span fontFamily="code" style={{ overflowWrap: 'anywhere' }}>
                {address}
              </Span>
            </Box>
            <CopyButton
              value={address}
              size="small"
              showLabel
              labels={{ copy: 'Copy the address' }}
            />
          </Block>
        </Flex>
      </Field>
      <Callout
        color="warning"
        icon="triangle-exclamation"
        title="Never send anything to it"
      >
        The address is made up, and the pattern beside it can&apos;t be scanned.
        Coins arrive here only with the button below.
      </Callout>
      <Arrive key={coin.symbol} coin={coin} onDone={onDone} />
    </>
  );
}

/** The button that brings a coin in, with what went wrong for that coin. */
function Arrive({
  coin,
  onDone,
}: {
  coin: Coin;
  onDone: (words: string) => void;
}) {
  const { price } = useQuote(coin);
  const { busy, error, run } = useChange();
  const words = `${writeCoins(ARRIVES[coin.symbol])} ${coin.symbol}`;
  return (
    <>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      <Button
        color="primary"
        isFullwidth
        isLoading={busy}
        style={{ height: 'auto', whiteSpace: 'normal' }}
        onClick={async () => {
          onDone('');
          if (
            await run(() => exchangeApi.deposit({ symbol: coin.symbol, price }))
          )
            onDone(`${words} arrived.`);
        }}
      >
        Pretend {words} arrived
      </Button>
      <Paragraph textSize="7" mt="2">
        Worth about <Strong>{money(ARRIVES[coin.symbol] * price)}</Strong> right
        now.
      </Paragraph>
    </>
  );
}
