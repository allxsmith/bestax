import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Carousel,
  CarouselItem,
  Column,
  Columns,
  Container,
  Emphasis,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Section,
  Stack,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Eyebrow, IconTile } from '../blocks/marketing-kit';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { Letters } from '../composites/Letters';
import { PieceCard } from '../composites/PieceCard';
import { PieceGrid } from '../composites/PieceGrid';
import { PiecePicture } from '../composites/Pictures';
import { SectionTitle } from '../composites/SectionTitle';
import { findPiece, pieces, type Category } from '../data/products';
import { FREE_SHIPPING_OVER, RETURN_DAYS } from '../data/store';

const PROMISES = [
  {
    icon: 'truck-fast',
    text: `Free shipping over ${formatMoney(FREE_SHIPPING_OVER)}`,
  },
  { icon: 'rotate-left', text: `${String(RETURN_DAYS)}-day returns` },
  { icon: 'scissors', text: 'Repairs for life' },
];

function Picture({
  id,
  color,
  view,
}: {
  id: string;
  color?: string;
  view?: 'detail';
}) {
  const piece = findPiece(id);
  return (
    piece && (
      <Block mb="0" className="framed">
        <PiecePicture piece={piece} color={color} view={view} />
      </Block>
    )
  );
}

function Hero() {
  return (
    <Section>
      <Container>
        <Columns isVCentered gap="6">
          <Column size="5">
            <Eyebrow icon="leaf">The winter edit</Eyebrow>
            <DisplayTitle as="h1" className="is-headline" mt="4" mb="4">
              Clothes made to be <Emphasis>worn in.</Emphasis>
            </DisplayTitle>
            <Paragraph textSize="5" mb="5">
              Heavyweight cotton, undyed wool and washed linen, cut to last and
              mended free for as long as you own them.
            </Paragraph>
            <Buttons>
              <Button as={Link} to="/shop/women" color="primary" size="medium">
                <span>Shop women</span>
                <Icon name="arrow-right" />
              </Button>
              <Button as={Link} to="/shop/men" size="medium">
                Shop men
              </Button>
            </Buttons>
            <Flex flexWrap="wrap" columnGap="4" rowGap="2">
              {PROMISES.map(({ icon, text }) => (
                <IconText
                  key={text}
                  textSize="7"
                  iconProps={{
                    name: icon,
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  }}
                >
                  {text}
                </IconText>
              ))}
            </Flex>
          </Column>
          <Column>
            <Columns isMobile isVCentered gap="4">
              <Column size="7">
                <Picture id="longmere-wool-coat" color="Rust" />
              </Column>
              <Column>
                <Stack gap="4">
                  <Picture id="brackenrib-crew-knit" color="Cream" />
                  <Picture id="wide-leg-twill-trouser" color="Fern" />
                </Stack>
              </Column>
            </Columns>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

const TILES: { category: Category; id: string; color: string }[] = [
  { category: 'Outerwear', id: 'longmere-wool-coat', color: 'Charcoal' },
  { category: 'Knitwear', id: 'brackenrib-crew-knit', color: 'Cream' },
  { category: 'Shirts & tees', id: 'fieldwork-overshirt', color: 'Fern' },
  { category: 'Accessories', id: 'market-canvas-tote', color: 'Oat' },
];

function Categories() {
  return (
    <Section>
      <Container>
        <SectionTitle more={{ label: 'Everything', to: '/shop' }}>
          Shop by category
        </SectionTitle>
        <Columns isMobile isMultiline gap="4">
          {TILES.map(({ category, id, color }) => (
            <Column key={category} sizeMobile="half" sizeTablet="one-quarter">
              <Link to={`/shop?category=${encodeURIComponent(category)}`}>
                <Block mb="0" className="framed">
                  <Picture id={id} color={color} />
                  <Box mb="0" className="category-name">
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      gap="1"
                    >
                      <Strong textSizeMobile="7">{category}</Strong>
                      <Icon
                        name="arrow-right"
                        size="small"
                        textColor="primary"
                        colorShade="on-scheme"
                      />
                    </Flex>
                  </Box>
                </Block>
              </Link>
            </Column>
          ))}
        </Columns>
      </Container>
    </Section>
  );
}

const MENDED = [
  {
    icon: 'scissors',
    title: 'Free repairs, for life',
    text: 'Seams, buttons, tears and worn cuffs, mended in our studio.',
  },
  {
    icon: 'leaf',
    title: 'Natural fibers only',
    text: 'Organic cotton, undyed wool and flax linen. No blends to pick apart.',
  },
  {
    icon: 'box-open',
    title: 'A label in every box',
    text: `Returns within ${String(RETURN_DAYS)} days, and repairs any time, prepaid.`,
  },
];

function Mended() {
  return (
    <Section>
      <Container>
        <Block className="framed mended-card" mb="0">
          <Columns isVCentered gap="0">
            <Column>
              <Picture id="fieldwork-overshirt" color="Clay" view="detail" />
            </Column>
            <Column className="mended-text">
              <Eyebrow icon="scissors">Repairs for life</Eyebrow>
              <DisplayTitle as="h2" textSize="2" mt="4" mb="3">
                Made to be mended
              </DisplayTitle>
              <Paragraph textSize="5" mb="5">
                Wear it hard. When a seam goes or a button walks off, send it
                back and we fix it, free, for as long as you own it.
              </Paragraph>
              <Stack gap="4" mb="5">
                {MENDED.map(({ icon, title, text }) => (
                  <Flex key={title} gap="3" alignItems="flex-start">
                    <IconTile name={icon} />
                    <Block mb="0">
                      <Strong display="block">{title}</Strong>
                      <Paragraph>{text}</Paragraph>
                    </Block>
                  </Flex>
                ))}
              </Stack>
              <Button as={Link} to="/help#repairs">
                <span>How repairs work</span>
                <Icon name="arrow-right" />
              </Button>
            </Column>
          </Columns>
        </Block>
      </Container>
    </Section>
  );
}

const LOVED = [
  'fieldwork-overshirt',
  'everyday-heavy-tee',
  'market-canvas-tote',
  'fisherman-beanie',
  'brackenrib-crew-knit',
  'wide-leg-twill-trouser',
];

export function Home() {
  return (
    <>
      <Hero />
      <Categories />
      <Section>
        <Container>
          <SectionTitle
            text="Fresh from the cutting table, in small runs."
            more={{ label: 'Shop new in', to: '/shop/new' }}
          >
            New this week
          </SectionTitle>
          <PieceGrid
            pieces={pieces([
              'longmere-wool-coat',
              'linen-day-dress',
              'brackenrib-crew-knit',
              'quarry-chore-jacket',
            ])}
          />
        </Container>
      </Section>
      <Mended />
      <Section>
        <Container>
          <SectionTitle text="The pieces people buy a second time.">
            Most loved
          </SectionTitle>
          <Carousel
            ariaLabel="Most loved"
            itemsToShow={2}
            itemsToShowDesktop={4}
            indicatorStyle="dots"
          >
            {pieces(LOVED).map(piece => (
              <CarouselItem key={piece.id}>
                <Block px="2" mb="0">
                  <PieceCard piece={piece} />
                </Block>
              </CarouselItem>
            ))}
          </Carousel>
        </Container>
      </Section>
      <Letters />
    </>
  );
}
