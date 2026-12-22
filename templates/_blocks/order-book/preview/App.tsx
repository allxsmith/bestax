import { useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { OrderBook, type BookLevel } from './blocks/order-book';

// The block on its own: the book of an invented coin, Brightmoth, with
// made-up levels written out here.
const sizes = (list: number[], start: number, step: number): BookLevel[] => {
  let total = 0;
  return list.map((size, k) => {
    total += size;
    return { price: start + step * k, size, total };
  });
};
const bids = sizes(
  [4.194, 2.704, 1.007, 1.976, 1.176, 2.295, 2.716],
  4.561,
  -0.001
);
const asks = sizes(
  [1.407, 0.543, 0.434, 0.456, 2.063, 1.267, 3.73],
  4.563,
  0.001
).reverse();

export default function App() {
  const [picked, setPicked] = useState('');
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="half" sizeDesktop="one-third">
            <OrderBook
              note="Refreshed every few seconds"
              asks={asks}
              bids={bids}
              last="4.562"
              spread="0.002"
              formatPrice={price => price.toFixed(3)}
              onPick={
                new URLSearchParams(window.location.search).has('plain')
                  ? undefined
                  : (level, side) =>
                      setPicked(
                        `Picked the ${side} at ${level.price.toFixed(3)}`
                      )
              }
            />
            <Paragraph mt="3" role="status">
              {picked}
            </Paragraph>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
