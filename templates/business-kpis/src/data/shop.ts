// The invented shop the dashboard watches: its stores, the channels it sells
// through and what it sells. kpis.ts turns these into figures.

export interface Store {
  id: string;
  /** Its share of the shop's visits. */
  share: number;
}

export const STORES: Store[] = [
  { id: 'Lisbon', share: 0.46 },
  { id: 'Toronto', share: 0.33 },
  { id: 'Osaka', share: 0.21 },
];

export interface Channel {
  id: string;
  /** Seeds its figures, so each channel has its own. */
  seed: number;
  /** Visits an hour, on average. */
  visits: number;
  /** The share of visits that end in an order, in percent. */
  conversion: number;
  /** What an order comes to, in dollars. */
  order: number;
}

export const CHANNELS: Channel[] = [
  { id: 'Website', seed: 3, visits: 2050, conversion: 2.9, order: 47.6 },
  { id: 'App', seed: 7, visits: 1080, conversion: 4.1, order: 43.2 },
  { id: 'Marketplace', seed: 13, visits: 690, conversion: 2.6, order: 41.5 },
  { id: 'Phone orders', seed: 19, visits: 60, conversion: 11, order: 58.9 },
];

export interface Currency {
  id: string;
  /** How many of it a dollar buys. The rates are made up. */
  rate: number;
}

export const CURRENCIES: Currency[] = [
  { id: 'USD', rate: 1 },
  { id: 'EUR', rate: 0.9 },
  { id: 'CAD', rate: 1.35 },
];

export interface Product {
  name: string;
  /** The share of orders with one in. */
  share: number;
  /** Dollars. */
  price: number;
  /** How many were in stock when the page opened, and how many a full shelf holds. */
  stock: number;
  shelf: number;
}

export const PRODUCTS: Product[] = [
  { name: 'Linen shirt', share: 0.21, price: 39, stock: 64, shelf: 900 },
  { name: 'Canvas tote', share: 0.17, price: 18, stock: 720, shelf: 1200 },
  { name: 'Wool socks', share: 0.15, price: 12, stock: 410, shelf: 1500 },
  { name: 'Rain jacket', share: 0.09, price: 98, stock: 86, shelf: 300 },
  { name: 'Enamel mug', share: 0.08, price: 14, stock: 530, shelf: 800 },
  { name: 'Desk lamp', share: 0.05, price: 62, stock: 41, shelf: 240 },
];

/** The email that brought more visitors, for a while. */
export const EMAIL = {
  label: 'Winter sale email',
  /** Minutes before the page opened. */
  minutesAgo: 130,
  /** How many more visits it brought at first, as a share, and the minutes two thirds of that lasted. */
  lift: 0.55,
  lasted: 70,
};

/** The card payments that started to fail. */
export const TROUBLE = {
  /** Minutes before the page opened. */
  minutesAgo: 6,
  /** What it added to the share of payments that fail, in percent. */
  share: 1.1,
};
