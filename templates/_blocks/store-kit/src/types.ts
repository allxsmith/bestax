/**
 * What a store sells, as the store blocks read it. Every amount is in the
 * currency's smallest unit (cents), a whole number.
 */

/** A color a product comes in: its name and how to paint its chip. */
export interface ProductColor {
  name: string;
  /** Any CSS color, such as `#b5654a`. */
  color: string;
}

/**
 * One way to buy a product, as a picker offers it: a color, a size, a build.
 */
export interface Variant {
  /** What is kept and sent, such as `m` or `walnut`. */
  value: string;
  /** What the buyer reads, such as `M` or `Walnut`. */
  label: string;
  /** Any CSS color, for a variant shown as a swatch. */
  color?: string;
  /** The product's price in this variant, for one that sets it, such as a size of sofa. */
  price?: number;
  /** What this variant adds to the price, such as a dearer fabric. */
  extra?: number;
  /** How many are left. `0` is sold out, and left out there are plenty. */
  stock?: number;
}

/** A product, as a card or a search result shows it. */
export interface Product {
  id: string;
  name: string;
  /** Where its own page is. */
  href?: string;
  price: number;
  /** The price before a sale, which the card strikes through. */
  was?: number;
  colors?: ProductColor[];
  /** The average of its reviews, out of five. */
  rating?: number;
  /** How many reviews that average is of. */
  reviews?: number;
}
