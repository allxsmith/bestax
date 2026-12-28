import { useEffect, useState, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Collapse,
  Column,
  Columns,
  Container,
  Content,
  Flex,
  Icon,
  IconText,
  ListItem,
  Paragraph,
  Section,
  Span,
  Stack,
  Strong,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { lookAt } from '../alerts';
import { MediaGallery, type MediaItem } from '../blocks/media-gallery';
import { RatingLine } from '../blocks/reviews';
import { SaveToggle, useSaved } from '../blocks/saved-items';
import { Price, formatMoney, useCart } from '../blocks/store-kit';
import { Crumbs } from '../composites/Crumbs';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn } from '../composites/focus';
import { LookedAt } from '../composites/LookedAt';
import { PieceGrid } from '../composites/PieceGrid';
import { PieceReviews } from '../composites/PieceReviews';
import { PiecePicker, usePick } from '../composites/PiecePicker';
import { PiecePicture } from '../composites/Pictures';
import { SizeGuide } from '../composites/SizeGuide';
import { StockAlert } from '../composites/StockAlert';
import { findPiece, pieces, ratings, type Piece } from '../data/products';
import { sizeChart } from '../data/sizes';
import {
  FREE_SHIPPING_OVER,
  RETURN_DAYS,
  STANDARD_SHIPPING,
  standardArrival,
} from '../data/store';
import { giftsIn } from '../gifts';
import { useShopping } from '../shopping';
import { bag, savedPieces } from '../stores';
import { NotFound } from './NotFound';

const PICKER = 'size';
const TITLE = 'piece-title';

function Fold({
  title,
  icon,
  open,
  children,
}: {
  title: string;
  icon: string;
  open?: boolean;
  children: ReactNode;
}) {
  const [isOpen, setOpen] = useState(open ?? false);
  return (
    <Collapse
      open={isOpen}
      onOpenChange={setOpen}
      trigger={
        <Flex justifyContent="space-between" alignItems="center" py="3" gap="3">
          <IconText
            iconProps={{
              name: icon,
              textColor: 'primary',
              colorShade: 'on-scheme',
            }}
            textWeight="semibold"
          >
            {title}
          </IconText>
          <Icon
            name={isOpen ? 'chevron-up' : 'chevron-down'}
            textColor="grey"
          />
        </Flex>
      }
    >
      <Block pb="4">{children}</Block>
    </Collapse>
  );
}

function Fact({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: string;
}) {
  return (
    <Flex gap="3" alignItems="flex-start">
      <Icon name={icon} textColor="primary" colorShade="on-scheme" />
      <Block mb="0">
        <Strong display="block">{title}</Strong>
        <Span textSize="7" textColor="grey">
          {children}
        </Span>
      </Block>
    </Flex>
  );
}

function ProductView({ piece }: { piece: Piece }) {
  const [params, setParams] = useSearchParams();
  const color =
    piece.colors.find(each => each.name === params.get('color'))?.name ??
    piece.colors[0].name;
  const pick = usePick(piece, PICKER, color);
  const { add } = useShopping();
  const saved = useSaved(savedPieces);
  const { subtotal, lines } = useCart(bag);
  const [guide, setGuide] = useState(false);
  const chart = sizeChart(piece);
  const pairings = pieces(piece.with);
  const worn = pairings[0];

  useEffect(() => lookAt(piece.id), [piece.id]);

  const addToBag = () => {
    const size = pick.check();
    if (size !== undefined) add(piece, color, size);
  };
  const pictures: MediaItem[] = [
    {
      alt: `${piece.name} in ${color}`,
      picture: <PiecePicture piece={piece} color={color} />,
    },
    {
      alt: `${piece.name}, up close`,
      picture: <PiecePicture piece={piece} color={color} view="detail" />,
    },
    {
      alt: 'The cloth, up close',
      picture: <PiecePicture piece={piece} color={color} view="cloth" />,
    },
    {
      alt: `Wear it with the ${worn.name}`,
      caption: `The ${worn.name}, which it is often worn with`,
      picture: <PiecePicture piece={worn} />,
    },
  ];
  const free = subtotal - giftsIn(lines) + piece.price >= FREE_SHIPPING_OVER;

  return (
    <>
      <Section>
        <Container>
          <Crumbs
            items={[
              { label: 'Home', to: '/' },
              {
                label: piece.category,
                to: `/shop?category=${encodeURIComponent(piece.category)}`,
              },
              { label: piece.name, to: `/products/${piece.id}` },
            ]}
          />
          <Columns gap="6">
            <Column>
              <Block className="stays-in-view" mb="0">
                <MediaGallery
                  thumbs="side"
                  ariaLabel={`Pictures of the ${piece.name}`}
                  items={pictures}
                  badge={
                    piece.isBestseller ? (
                      <PaleTag color="primary" isRounded>
                        Bestseller
                      </PaleTag>
                    ) : piece.isNew ? (
                      <PaleTag color="success" isRounded>
                        New
                      </PaleTag>
                    ) : undefined
                  }
                />
              </Block>
            </Column>
            <Column>
              <Paragraph textSize="7" textColor="grey">
                {piece.category} · {piece.fit}
              </Paragraph>
              <DisplayTitle
                as="h1"
                id={TITLE}
                tabIndex={-1}
                textSize="1"
                mt="1"
                mb="3"
              >
                {piece.name}
              </DisplayTitle>
              <Flex
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap="3"
                mb="4"
              >
                <Span textSize="4">
                  <Price amount={piece.price} was={piece.was} />
                </Span>
                <RatingLine
                  value={piece.rating}
                  count={ratings(piece)}
                  href="#reviews"
                />
              </Flex>
              <Paragraph mb="5">{piece.text}</Paragraph>
              <PiecePicker
                piece={piece}
                pickerId={PICKER}
                color={color}
                onColorChange={next =>
                  setParams(
                    { color: next },
                    { replace: true, preventScrollReset: true }
                  )
                }
                pick={pick}
                onSizeGuide={chart ? () => setGuide(true) : undefined}
              />
              <Flex gap="2" mb="5">
                <Button
                  color="primary"
                  size="medium"
                  flexGrow="1"
                  disabled={pick.soldOut}
                  onClick={addToBag}
                >
                  <Icon name="bag-shopping" />
                  <span>
                    {pick.soldOut
                      ? `Sold out in ${color}`
                      : `Add to bag · ${formatMoney(piece.price)}`}
                  </span>
                </Button>
                <SaveToggle
                  size="medium"
                  isRounded={false}
                  name={piece.name}
                  saved={saved.has(piece.id)}
                  onToggle={() => saved.toggle(piece.id)}
                />
              </Flex>
              <StockAlert
                key={color}
                piece={piece}
                color={color}
                onPick={(next, size) => {
                  setParams(
                    { color: next },
                    { replace: true, preventScrollReset: true }
                  );
                  pick.pick(size);
                  focusOn(TITLE);
                }}
              />
              <Box shadow="shadowless" bgColor="scheme-main-bis">
                <Stack gap="4">
                  <Fact
                    icon="truck-fast"
                    title={`Order today, arrives ${standardArrival(new Date())}`}
                  >
                    {free
                      ? 'Free on this order, with what is in your bag.'
                      : `Free over ${formatMoney(FREE_SHIPPING_OVER)}, or ${formatMoney(STANDARD_SHIPPING)}.`}
                  </Fact>
                  <Fact
                    icon="rotate-left"
                    title={`Free returns for ${String(RETURN_DAYS)} days`}
                  >
                    A prepaid label comes in the box.
                  </Fact>
                  <Fact icon="scissors" title="Free repairs, for life">
                    Send it back whenever it needs mending.
                  </Fact>
                </Stack>
              </Box>
              <Fold title="Details" icon="list" open>
                <Content>
                  <UnorderedList>
                    {piece.details.map(detail => (
                      <ListItem key={detail}>{detail}</ListItem>
                    ))}
                  </UnorderedList>
                </Content>
              </Fold>
              {chart && (
                <Fold title="Fit and size" icon="ruler">
                  <Paragraph mb="3">
                    {piece.fit}. {chart.tip}
                  </Paragraph>
                  <Button size="small" onClick={() => setGuide(true)}>
                    Open the size guide
                  </Button>
                </Fold>
              )}
              <Fold title="Materials and care" icon="droplet">
                <Paragraph>{piece.care}</Paragraph>
              </Fold>
              <Fold title="Shipping and returns" icon="box-open">
                <Paragraph>
                  Standard shipping takes 3 to 5 business days and is free over{' '}
                  {formatMoney(FREE_SHIPPING_OVER)}. Send anything back within{' '}
                  {RETURN_DAYS} days, sale pieces too, with the label in the
                  box.
                </Paragraph>
              </Fold>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section>
        <Container>
          <DisplayTitle as="h2" textSize="2" mb="5">
            Wear it with
          </DisplayTitle>
          <PieceGrid pieces={pairings} />
        </Container>
      </Section>
      <LookedAt except={piece.id} />
      <Section id="reviews">
        <Container>
          <PieceReviews piece={piece} />
        </Container>
      </Section>
      <Flex
        className="buy-bar"
        alignItems="center"
        gap="3"
        px="4"
        py="3"
        displayTablet="none"
      >
        <Block mb="0" flexGrow="1">
          <Strong display="block" textSize="7">
            {piece.name}
          </Strong>
          <Span textSize="7" textColor="grey">
            {color} · {pick.size ?? 'pick a size'}
          </Span>
        </Block>
        <Button color="primary" disabled={pick.soldOut} onClick={addToBag}>
          <Icon name="bag-shopping" />
          <span>
            {pick.soldOut ? 'Sold out' : `Add · ${formatMoney(piece.price)}`}
          </span>
        </Button>
      </Flex>
      {guide && chart && (
        <SizeGuide
          piece={piece}
          chart={chart}
          size={pick.size}
          onClose={() => setGuide(false)}
        />
      )}
    </>
  );
}

/** One piece: its pictures, its colors and sizes, what to wear it with and what buyers think. */
export function ProductPage() {
  const piece = findPiece(useParams().id);
  // Another piece opens with nothing picked, so its page starts anew.
  return piece ? <ProductView key={piece.id} piece={piece} /> : <NotFound />;
}
