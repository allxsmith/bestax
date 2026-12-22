import { useState } from 'react';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Modal,
  Paragraph,
  Section,
  Table,
  Title,
} from '@allxsmith/bestax-bulma';
import { Price } from './blocks/store-kit';
import {
  OptionCards,
  SizePicker,
  SwatchPicker,
  focusPicker,
  type OptionCard,
  type Variant,
} from './blocks/variant-picker';
import { Shell } from './Pictures';

// An invented outfitter's rain shell. Every name and price is made up.
const COLORS: Variant[] = [
  { value: 'kelp', label: 'Kelp', color: '#4f6b4a' },
  { value: 'ember', label: 'Ember', color: '#c2552d' },
  { value: 'squall', label: 'Squall', color: '#2f3f5c' },
  { value: 'chalk', label: 'Chalk', color: '#e9e2d3' },
];

const SIZES: Variant[] = [
  { value: 'xs', label: 'XS', stock: 2 },
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
  { value: 'xl', label: 'XL' },
  { value: 'xxl', label: 'XXL', stock: 0 },
];

const LININGS: OptionCard[] = [
  {
    value: 'shell',
    label: 'Shell only',
    description: 'Packs into its hood',
    price: 14800,
    media: <Icon name="cloud-rain" textColor="grey" />,
  },
  {
    value: 'fleece',
    label: 'Fleece lined',
    description: 'For a cold platform',
    price: 17800,
    media: <Icon name="mitten" textColor="grey" />,
  },
  {
    value: 'down',
    label: 'Down lined',
    description: 'Zips out in spring',
    price: 21800,
    media: <Icon name="snowflake" textColor="grey" />,
  },
  {
    value: 'wool',
    label: 'Wool lined',
    description: 'Back in March',
    price: 19800,
    stock: 0,
    media: <Icon name="temperature-low" textColor="grey" />,
  },
];

const CUFFS: OptionCard[] = [
  { value: 'snap', label: 'Snap', color: '#8a8f98' },
  { value: 'brass', label: 'Brass', color: '#b8893b', extra: 800 },
  { value: 'black', label: 'Black', color: '#22252b' },
];

const SIZE_ID = 'shell-size';

// The block on its own: a color, a size and two kinds of option to pick,
// then "Add to bag", which asks for a size while none is picked.
export default function App() {
  const [color, setColor] = useState('kelp');
  const [size, setSize] = useState<string>();
  const [lining, setLining] = useState('shell');
  const [cuffs, setCuffs] = useState('snap');
  const [error, setError] = useState<string>();
  const [guide, setGuide] = useState(false);
  const [added, setAdded] = useState<string>();

  const shown = COLORS.find(each => each.value === color)!;
  const price =
    LININGS.find(each => each.value === lining)!.price! +
    (CUFFS.find(each => each.value === cuffs)!.extra ?? 0);

  const add = () => {
    if (!size) {
      setAdded(undefined);
      setError('Pick a size to add this to your bag.');
      focusPicker(SIZE_ID);
      return;
    }
    setAdded(
      `Added: ${shown.label}, ${SIZES.find(each => each.value === size)!.label}`
    );
  };

  return (
    <Section>
      <Container>
        <Columns gap="6">
          <Column sizeTablet="5">
            <Box p="0" shadow="shadowless" overflow="hidden">
              <Shell
                color={shown.color!}
                label={`The Tarn rain shell in ${shown.label}`}
              />
            </Box>
          </Column>
          <Column>
            <Title as="h1" textSize="3" textWeight="bold" mb="2">
              The Tarn rain shell
            </Title>
            <Paragraph mb="5">
              <Price amount={price} size="large" />
            </Paragraph>
            <SwatchPicker options={COLORS} value={color} onChange={setColor} />
            <Block mt="5" mb="0">
              <SizePicker
                id={SIZE_ID}
                options={SIZES}
                value={size}
                onChange={next => {
                  setSize(next);
                  setError(undefined);
                }}
                onSizeGuide={() => setGuide(true)}
                error={error}
              />
            </Block>
            <Block mt="5" mb="0">
              <OptionCards
                label="Lining"
                options={LININGS}
                value={lining}
                onChange={setLining}
              />
            </Block>
            <Block mt="5" mb="0">
              <OptionCards
                label="Cuff snaps"
                options={CUFFS}
                value={cuffs}
                onChange={setCuffs}
                columns={3}
                compact
                showPicked
              />
            </Block>
            <Button
              color="primary"
              size="medium"
              isFullwidth
              mt="5"
              onClick={add}
            >
              <Icon name="bag-shopping" />
              <span>Add to bag</span>
            </Button>
            <Paragraph
              role="status"
              mt="3"
              textColor="success"
              colorShade="on-scheme"
            >
              {added}
            </Paragraph>
          </Column>
        </Columns>
      </Container>
      <Modal
        type="card"
        active={guide}
        onClose={() => setGuide(false)}
        modalCardTitle="Size guide"
      >
        <Table isFullwidth>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Size</Table.Th>
              <Table.Th>Chest, cm</Table.Th>
              <Table.Th>Sleeve, cm</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {SIZES.map((each, at) => (
              <Table.Tr key={each.value}>
                <Table.Th>{each.label}</Table.Th>
                <Table.Td>{96 + at * 6}</Table.Td>
                <Table.Td>{62 + at}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Modal>
    </Section>
  );
}
