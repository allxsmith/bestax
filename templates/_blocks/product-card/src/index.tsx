/**
 * A product as a grid shows it: the picture with a badge over one corner and
 * a save toggle over the other, quick add across its foot, then the name,
 * the price (a sale price beside the old one), the colors it comes in and
 * its rating. The picture is whatever the page draws, a scene or an Image.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './product-card.css';
import type { ReactNode } from 'react';
import {
  Block,
  Button,
  ColorSwatch,
  Flex,
  Icon,
  IconButton,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  Price,
  type MoneyOptions,
  type PriceLabels,
  type Product,
} from '../store-kit';

/** What a sale takes off, as a whole percent: 25 for $72 down from $96. */
export const salePercent = (price: number, was: number) =>
  was > price ? Math.round((1 - price / was) * 100) : 0;

/** The words the card writes, for another language. */
export interface ProductCardLabels {
  /** The save toggle's name, from the product's. */
  save?: (name: string) => string;
  /** Quick add's words. */
  quickAdd?: string;
  /** Quick add's name for a screen reader, from the product's. */
  quickAddName?: (name: string) => string;
  /** The name of the row of color chips, from how many there are. */
  colors?: (count: number) => string;
  /** The words that name a sale's two prices for a screen reader. */
  price?: PriceLabels;
  /** The rating, read out, from the average and the number of reviews. */
  rating?: (rating: number, reviews?: number) => string;
}

export interface ProductCardProps {
  /** The product: its name, where its page is, its price, colors and rating. */
  product: Product;
  /** The product's picture, as the page draws it. */
  picture: ReactNode;
  /** Over the picture's top corner, such as a "New" Tag. */
  badge?: ReactNode;
  /** The name of the color the picture shows, whose chip is ringed. */
  color?: string;
  /** Whether the product is saved. Left out with `onSavedChange`, the card has no save toggle. */
  saved?: boolean;
  /** Called with the new state when the save toggle is pressed. */
  onSavedChange?: (saved: boolean) => void;
  /** Called by quick add. Left out, the card has none. */
  onQuickAdd?: () => void;
  /** The heading the name is, for the page's outline. */
  headingAs?: 'h2' | 'h3' | 'h4';
  /** The currency and how to write it. */
  money?: MoneyOptions;
  labels?: ProductCardLabels;
  className?: string;
}

const RATING = (rating: number, reviews?: number) =>
  reviews === undefined
    ? `Rated ${rating} out of 5`
    : `Rated ${rating} out of 5 by ${reviews.toLocaleString('en-US')} reviews`;

export function ProductCard({
  product,
  picture,
  badge,
  color,
  saved,
  onSavedChange,
  onQuickAdd,
  headingAs = 'h3',
  money,
  labels,
  className,
}: ProductCardProps) {
  const { name, href, price, was, colors = [], rating, reviews } = product;
  const shown = color ?? colors[0]?.name;
  return (
    <article className={['product-card', className].filter(Boolean).join(' ')}>
      <Block mb="3" className="product-card-picture">
        {picture}
        {badge ? <Span className="product-card-badge">{badge}</Span> : null}
        {onSavedChange ? (
          <IconButton
            icon={
              <Icon
                name="heart"
                variant={saved ? 'solid' : 'regular'}
                textColor={saved ? 'danger' : undefined}
              />
            }
            size="small"
            isRounded
            className="product-card-save"
            aria-label={(labels?.save ?? (each => `Save ${each}`))(name)}
            aria-pressed={Boolean(saved)}
            onClick={() => onSavedChange(!saved)}
          />
        ) : null}
        {onQuickAdd ? (
          <Button
            type="button"
            color="white"
            size="small"
            className="product-card-quick"
            aria-label={(labels?.quickAddName ?? (each => `Quick add ${each}`))(
              name
            )}
            onClick={onQuickAdd}
          >
            <Icon name="plus" size="small" />
            <span>{labels?.quickAdd ?? 'Quick add'}</span>
          </Button>
        ) : null}
      </Block>
      <Flex
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        columnGap="3"
      >
        <Title
          as={headingAs}
          textSize="6"
          textWeight="medium"
          mb="0"
          className="product-card-name"
        >
          {href ? (
            <a href={href} className="product-card-link">
              {name}
            </a>
          ) : (
            name
          )}
        </Title>
        <Price amount={price} was={was} money={money} labels={labels?.price} />
      </Flex>
      {colors.length > 0 || rating !== undefined ? (
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
          mt="2"
        >
          {colors.length > 0 ? (
            <Flex
              alignItems="center"
              gap="2"
              role="group"
              aria-label={(
                labels?.colors ??
                (count => (count === 1 ? '1 color' : `${count} colors`))
              )(colors.length)}
              className="product-card-colors"
            >
              {colors.map(each => (
                <ColorSwatch
                  key={each.name}
                  color={each.color}
                  label={each.name}
                  title={each.name}
                  isRounded
                  className={
                    each.name === shown
                      ? 'product-card-color is-shown'
                      : 'product-card-color'
                  }
                />
              ))}
            </Flex>
          ) : null}
          {rating !== undefined ? (
            <Span
              textSize="7"
              textColor="grey"
              className="product-card-rating"
              role="img"
              aria-label={(labels?.rating ?? RATING)(rating, reviews)}
            >
              <Icon name="star" size="small" textColor="warning" aria-hidden />
              <span aria-hidden="true">
                {rating}
                {reviews !== undefined ? (
                  <span className="product-card-reviews">
                    {' '}
                    ({reviews.toLocaleString('en-US')})
                  </span>
                ) : null}
              </span>
            </Span>
          ) : null}
        </Flex>
      ) : null}
    </article>
  );
}
