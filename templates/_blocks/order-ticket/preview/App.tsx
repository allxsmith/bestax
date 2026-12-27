import { useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Input,
  Section,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import { OrderTicket } from './blocks/order-ticket';

// The block on its own: a ticket for an invented coin, Brightmoth, priced in
// demo dollars. The market's sums are worked out here, as a template's are.
const PRICE = 4.562;
const FEE = 0.001;
const BALANCE = 1240;
const HELD = 310;
const money = (value: number) => `${value.toFixed(2)} DDLR`;

export default function App() {
  const [side, setSide] = useState('buy');
  const [type, setType] = useState('Limit');
  const [limit, setLimit] = useState(String(PRICE));
  const [amount, setAmount] = useState('120');
  const [placed, setPlaced] = useState('');
  const [tried, setTried] = useState(false);

  const price = type === 'Limit' ? Number(limit) || 0 : PRICE;
  const coins = Number(amount) || 0;
  const cost = coins * price;
  const fee = cost * FEE;
  // The most coins the balance buys, or the holding sells.
  const most = side === 'buy' ? BALANCE / (price * (1 + FEE) || 1) : HELD;
  const problem = !(coins > 0)
    ? 'Enter an amount above zero.'
    : coins > most
      ? `The most you can ${side} is ${most.toFixed(2)} BMTH.`
      : '';
  const fill = (share: number) =>
    setAmount(String(Math.floor(most * share * 100) / 100));

  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="half" sizeDesktop="one-third">
            {placed && (
              <PaleNotice color="success" role="status">
                {placed}
              </PaleNotice>
            )}
            <OrderTicket
              label="Trade Brightmoth"
              side={side}
              onSide={next => {
                setSide(next);
                setTried(false);
              }}
              types={['Market', 'Limit']}
              type={type}
              onType={setType}
              amount={amount}
              onAmount={setAmount}
              problem={tried ? problem : ''}
              suffix="BMTH"
              balance={
                side === 'buy'
                  ? `Balance ${BALANCE.toFixed(2)} DDLR`
                  : `Holding ${HELD} BMTH`
              }
              quick={[
                { label: '25%', amount: String(Math.floor(most * 25) / 100) },
                { label: '50%', amount: String(Math.floor(most * 50) / 100) },
                { label: '75%', amount: String(Math.floor(most * 75) / 100) },
                { label: 'Max', amount: String(Math.floor(most * 100) / 100) },
              ]}
              share={most > 0 ? (coins / most) * 100 : 0}
              onShare={share => fill(share / 100)}
              summary={[
                { label: 'Price', value: `${price.toFixed(3)} DDLR` },
                { label: 'Fee, 0.10%', value: money(fee) },
                {
                  label: 'Total',
                  value: money(side === 'buy' ? cost + fee : cost - fee),
                  strong: true,
                },
              ]}
              submit={`${side === 'buy' ? 'Buy' : 'Sell'} ${coins || 0} BMTH`}
              submitColor={side === 'buy' ? 'success' : 'danger'}
              onSubmit={async () => {
                setTried(true);
                setPlaced('');
                if (problem) return;
                await new Promise(done => setTimeout(done, 400));
                // An amount of 13 stands for an order the exchange turns down.
                if (coins === 13) throw new Error('turned down');
                setPlaced(
                  `${side === 'buy' ? 'Bought' : 'Sold'} ${coins} BMTH at ${price.toFixed(3)}.`
                );
                setTried(false);
              }}
              notice="Orders fill against the demo's own book, and the coins are invented."
            >
              {type === 'Limit' && (
                <Input
                  label="Limit price"
                  inputMode="decimal"
                  autoComplete="off"
                  value={limit}
                  onChange={event => setLimit(event.target.value)}
                />
              )}
            </OrderTicket>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
