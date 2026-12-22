// The shop itself: its name, what shipping costs and when an order lands.
import type { ShippingOption } from '../blocks/checkout';

export const SHOP = {
  name: 'Hemlark',
  email: 'hello@hemlark.example',
  about:
    'Clothes made to be worn in, and mended, not replaced. Hemlark is a demo store: nothing here is for sale.',
};

export const FREE_SHIPPING_OVER = 15000;
export const RETURN_DAYS = 30;
/** What a cloth bag and a ribbon cost. */
export const GIFT_WRAP = 600;
/** The codes that work, each with the percent it takes off. For the demo only. */
export const PROMOS: Record<string, number> = { WORNIN10: 10 };
/** What the demo charges for tax, on the pieces after any discount. */
export const TAX_RATE = 0.08;

const DAY = 24 * 60 * 60 * 1000;

/** A day this many days from `from`. */
export const daysFrom = (from: Date, days: number) =>
  new Date(from.getTime() + days * DAY);

/** A day this many working days on: Saturdays and Sundays don't count. */
export function workingDaysFrom(from: Date, days: number) {
  let day = from;
  let left = days;
  while (left > 0) {
    day = daysFrom(day, 1);
    if (day.getDay() !== 0 && day.getDay() !== 6) left -= 1;
  }
  return day;
}

/** A day in words, such as `Dec 21`, with its weekday or its year on request. */
export function dayWords(
  day: Date,
  { weekday, year }: { weekday?: boolean; year?: boolean } = {}
) {
  return day.toLocaleDateString('en-US', {
    weekday: weekday ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: year ? 'numeric' : undefined,
  });
}

/** When a standard order placed on `from` lands. */
export const standardArrival = (from: Date) =>
  [3, 5]
    .map(days => dayWords(workingDaysFrom(from, days), { weekday: true }))
    .join(' to ');

/** The ways to ship an order placed now. */
export function shippingOptions(from = new Date()): ShippingOption[] {
  return [
    {
      id: 'standard',
      label: 'Standard',
      price: 800,
      freeOver: FREE_SHIPPING_OVER,
      arrives: standardArrival(from),
    },
    {
      id: 'express',
      label: 'Express',
      price: 1500,
      arrives: dayWords(workingDaysFrom(from, 2), { weekday: true }),
    },
  ];
}
