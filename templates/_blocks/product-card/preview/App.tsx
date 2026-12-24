import { useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import { ProductCard, salePercent } from './blocks/product-card';
import type { Product } from './blocks/store-kit';
import { Potted, type Plant } from './Pictures';

// An invented plant shop. Every name, price and rating is made up.
const GLAZES = {
  moss: { name: 'Moss', color: '#5f7a52' },
  clay: { name: 'Clay', color: '#b8623f' },
  ink: { name: 'Ink', color: '#33415c' },
  oat: { name: 'Oat', color: '#d2c3a5' },
};

type Tone = 'New' | 'Bestseller' | 'Sale' | 'Low stock';

const PLANTS: (Product & { plant: Plant; badge?: Tone })[] = [
  {
    id: 'shade-fern',
    name: 'Shade Fern',
    href: '#shade-fern',
    plant: 'fern',
    price: 3800,
    colors: [GLAZES.moss, GLAZES.clay, GLAZES.oat],
    rating: 4.8,
    reviews: 214,
    badge: 'Bestseller',
  },
  {
    id: 'hallway-snake-plant',
    name: 'Hallway Snake Plant',
    href: '#hallway-snake-plant',
    plant: 'snake',
    price: 4600,
    colors: [GLAZES.ink, GLAZES.oat],
    rating: 4.9,
    reviews: 1088,
    badge: 'New',
  },
  {
    id: 'windowsill-fig',
    name: 'Windowsill Fig',
    href: '#windowsill-fig',
    plant: 'fig',
    price: 7200,
    was: 9600,
    colors: [GLAZES.clay, GLAZES.ink, GLAZES.moss, GLAZES.oat],
    rating: 4.6,
    reviews: 64,
    badge: 'Sale',
  },
  {
    id: 'desk-cactus',
    name: 'Desk Cactus',
    href: '#desk-cactus',
    plant: 'cactus',
    price: 1850,
    rating: 4.4,
    reviews: 73,
    badge: 'Low stock',
  },
];

const TAG_COLORS = {
  New: 'success',
  Bestseller: 'primary',
  Sale: 'danger',
  'Low stock': 'warning',
} as const;

// The block on its own: four across from a desktop, two on a phone. A
// card's heart saves it, and quick add counts what went in the basket.
export default function App() {
  const [saved, setSaved] = useState<string[]>(['windowsill-fig']);
  const [basket, setBasket] = useState(0);
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="3" textWeight="bold" mb="2">
          New in the greenhouse
        </Title>
        <Paragraph role="status" textColor="grey" mb="5">
          {basket === 1 ? '1 plant' : `${basket} plants`} in the basket,{' '}
          {saved.length} saved
        </Paragraph>
        <Columns isMultiline isMobile gap="5">
          {PLANTS.map(({ plant, badge, ...product }) => {
            const glaze = product.colors?.[0] ?? GLAZES.oat;
            return (
              <Column
                key={product.id}
                sizeMobile="half"
                sizeTablet="half"
                sizeDesktop="one-quarter"
              >
                <ProductCard
                  product={product}
                  picture={
                    <Potted
                      plant={plant}
                      pot={glaze.color}
                      glaze={glaze.name}
                    />
                  }
                  badge={
                    badge ? (
                      <PaleTag color={TAG_COLORS[badge]} isRounded>
                        {badge === 'Sale' && product.was
                          ? `Sale -${salePercent(product.price, product.was)}%`
                          : badge}
                      </PaleTag>
                    ) : undefined
                  }
                  saved={saved.includes(product.id)}
                  onSavedChange={on =>
                    setSaved(
                      on
                        ? [...saved, product.id]
                        : saved.filter(each => each !== product.id)
                    )
                  }
                  onQuickAdd={() => setBasket(basket + 1)}
                />
              </Column>
            );
          })}
        </Columns>
      </Container>
    </Section>
  );
}
