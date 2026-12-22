import { useState } from 'react';
import { Container, Paragraph, Section } from '@allxsmith/bestax-bulma';
import { PriceHistory, type PricePoint } from './blocks/price-history';

// The block on its own: the price of an invented coin, Brightmoth, from a
// seed, so every load draws the same candles. `?type=line` draws the line.
function candles(seed: number, count: number, minutes: number): PricePoint[] {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  let price = 4.38;
  return Array.from({ length: count }, (_, k) => {
    const open = price;
    const close = Math.max(0.5, open + (next() - 0.46) * 0.05);
    const high = Math.max(open, close) + next() * 0.02;
    const low = Math.min(open, close) - next() * 0.02;
    price = close;
    const at = 8 * 60 + k * minutes;
    const hour = String(Math.floor(at / 60) % 24).padStart(2, '0');
    const minute = String(at % 60).padStart(2, '0');
    return {
      time: `${hour}:${minute}`,
      open,
      high,
      low,
      close,
      volume: Math.round(200 + next() * 900),
    };
  });
}

const RANGES = [
  { id: '15m', label: '15m', seed: 11, count: 48, minutes: 15 },
  { id: '1h', label: '1h', seed: 23, count: 24, minutes: 60 },
  { id: '4h', label: '4h', seed: 37, count: 30, minutes: 240 },
];

export default function App() {
  const [range, setRange] = useState('15m');
  const chosen = RANGES.find(({ id }) => id === range) ?? RANGES[0];
  const line = new URLSearchParams(window.location.search).get('type');
  return (
    <Section>
      <Container>
        <PriceHistory
          label="Brightmoth price in demo dollars"
          note={`Candles of ${chosen.label}, with volume`}
          type={line === 'line' ? 'line' : 'candles'}
          points={candles(chosen.seed, chosen.count, chosen.minutes)}
          ranges={RANGES}
          range={range}
          onRange={setRange}
          figure
          formatPrice={price => price.toFixed(3)}
          formatVolume={volume => `${volume} BMTH`}
          referenceLines={[{ y: 4.4, label: 'Your limit order' }]}
        >
          <Paragraph textSize="7" textColor="grey" mt="2">
            Invented prices, drawn from a seed.
          </Paragraph>
        </PriceHistory>
      </Container>
    </Section>
  );
}
