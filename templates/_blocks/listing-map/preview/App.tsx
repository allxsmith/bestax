import { useState } from 'react';
import {
  Buttons,
  Button,
  Container,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { ListingMap, type MapPin } from './blocks/listing-map';

const HOMES: (MapPin & { price: string; detail: string })[] = [
  {
    id: 'tidemark',
    label: '$649k',
    name: '14 Tidemark Lane',
    x: 33,
    y: 55,
    price: '$649,000',
    detail: '3 bd · 2 ba · 1,840 sq ft',
  },
  {
    id: 'kilnworks',
    label: '$489k',
    name: '7 Kilnworks Row',
    x: 44,
    y: 44,
    price: '$489,000',
    detail: '2 bd · 2 ba · 1,210 sq ft',
  },
  {
    id: 'orchard',
    label: '$825k',
    name: '31 Orchard Rise',
    x: 13,
    y: 20,
    price: '$825,000',
    detail: '4 bd · 3 ba · 2,460 sq ft',
  },
  {
    id: 'quay',
    label: '$412k',
    name: '3 Lantern Quay',
    x: 78,
    y: 70,
    price: '$412,000',
    detail: '1 bd · 1 ba · 780 sq ft',
  },
  {
    id: 'ridge-1',
    label: '$559k',
    name: '22 Ridgeview Road',
    x: 84,
    y: 30,
    price: '$559,000',
    detail: '3 bd · 2 ba · 1,520 sq ft',
  },
  {
    id: 'ridge-2',
    label: '$575k',
    name: '24 Ridgeview Road',
    x: 88,
    y: 32,
    price: '$575,000',
    detail: '3 bd · 2 ba · 1,560 sq ft',
  },
  {
    id: 'ridge-3',
    label: '$541k',
    name: '9 Ridgeview Close',
    x: 86,
    y: 27,
    price: '$541,000',
    detail: '3 bd · 1 ba · 1,430 sq ft',
  },
];
// Opened at `#stacked`, three homes in one building, which no zoom parts.
const STACKED = window.location.hash === '#stacked';
const SHOWN = STACKED
  ? HOMES.map(home =>
      home.id.startsWith('ridge') ? { ...home, x: 60, y: 60 } : home
    )
  : HOMES;
const HOODS = [
  { name: 'Orchard Hill', x: 14, y: 9 },
  { name: 'Millrace', x: 45, y: 28 },
  { name: 'Ridgeview', x: 86, y: 14 },
  { name: 'Lantern Quay', x: 80, y: 80 },
];

// The block on its own: a town's homes, one of them picked, and a button
// that picks another from outside the map as a page's list does.
export default function App() {
  const [selected, setSelected] = useState<string | undefined>('tidemark');
  const home = SHOWN.find(each => each.id === selected);
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="4">
          Listing map
        </Title>
        <Buttons>
          <Button onClick={() => setSelected('orchard')}>
            Show 31 Orchard Rise
          </Button>
        </Buttons>
        <ListingMap
          label="Homes for sale in Sablewater"
          pins={SHOWN}
          labels={HOODS}
          selected={selected}
          onSelect={setSelected}
        >
          {home && (
            <Paragraph>
              <Strong display="block" textSize="5">
                {home.price}
              </Strong>
              {home.detail}
              <br />
              {home.name}
              {STACKED && (
                <Button size="small" display="block" mt="2">
                  Save
                </Button>
              )}
            </Paragraph>
          )}
        </ListingMap>
      </Container>
    </Section>
  );
}
