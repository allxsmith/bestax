// How far along an order is, worked out from the day it was placed, as the
// store's own system would say it.
import type { Order } from './blocks/checkout';
import { RETURN_DAYS, dayWords, daysFrom, workingDaysFrom } from './data/store';

/** A place the parcel has been. */
export interface Stop {
  title: string;
  text: string;
  at: Date;
}

/** Where an order's parcel has been by now, the newest first, worked out from the day it was placed. */
export function parcelStops(order: Order, now = new Date()): Stop[] {
  if (order.shipping?.id === 'email') return [];
  const placed = new Date(order.placedAt);
  const express = order.shipping?.id === 'express';
  const shipped = workingDaysFrom(placed, express ? 1 : 2);
  const lands = workingDaysFrom(placed, express ? 2 : 4);
  const hoursOn = (day: Date, hours: number) =>
    new Date(day.getTime() + hours * 60 * 60 * 1000);
  const { city } = order.address;
  return [
    { title: 'Order placed', text: 'Receipt sent to your email', at: placed },
    {
      title: 'Packed',
      text: 'Checked and folded by Ines',
      at: hoursOn(shipped, -4),
    },
    { title: 'On the road', text: 'Left the studio, one parcel', at: shipped },
    { title: 'At the local depot', text: city, at: hoursOn(lands, -11) },
    {
      title: 'Out for delivery',
      text: `With the courier in ${city}`,
      at: hoursOn(lands, -3),
    },
    { title: 'Delivered', text: `To your door in ${city}`, at: lands },
  ]
    .filter(({ at }) => at <= now)
    .reverse();
}

export interface OrderState {
  label: string;
  color: 'info' | 'success' | 'warning';
  icon: string;
  /** Which of `steps` it is at, from 0. */
  current: number;
  steps: { label: string; when?: string }[];
  /** One line on what happens next. */
  note: string;
  delivered: boolean;
  /** Whether it can still go back. */
  returnable: boolean;
  /** The last day it can go back, in words. */
  until?: string;
}

export function orderState(order: Order, now = new Date()): OrderState {
  const placed = new Date(order.placedAt);
  const express = order.shipping?.id === 'express';
  const shipped = workingDaysFrom(placed, express ? 1 : 2);
  const delivered = workingDaysFrom(placed, express ? 2 : 4);
  const until = daysFrom(delivered, RETURN_DAYS);
  const isDelivered = now >= delivered;
  const isShipped = now >= shipped;
  const steps = [
    { label: 'Placed', when: dayWords(placed) },
    {
      label: 'Packing',
      when: isShipped ? dayWords(workingDaysFrom(placed, 1)) : 'Now',
    },
    { label: 'Shipped', when: dayWords(shipped) },
    {
      label: 'Delivered',
      when: isDelivered ? dayWords(delivered) : order.shipping?.arrives,
    },
  ];
  if (order.data?.repair) {
    return {
      label: 'Repair in progress',
      color: 'warning',
      icon: 'scissors',
      current: 1,
      steps: [
        { label: 'Received', when: dayWords(daysFrom(now, -4)) },
        { label: 'Mending', when: 'Now' },
        { label: 'Mailing back', when: 'In about a week' },
      ],
      note: order.data.repair,
      delivered: true,
      returnable: false,
    };
  }
  if (order.shipping?.id === 'email') {
    return {
      label: 'Sent by email',
      color: 'success',
      icon: 'gift',
      current: 1,
      steps: [
        { label: 'Placed', when: dayWords(placed) },
        { label: 'Sent by email', when: 'On the day you chose' },
      ],
      note: 'Gift cards go by email. There is nothing to mail.',
      delivered: true,
      returnable: false,
    };
  }
  if (isDelivered) {
    const returnable = now <= until;
    return {
      label: 'Delivered',
      color: 'success',
      icon: 'circle-check',
      current: 3,
      steps,
      note: `Delivered ${dayWords(delivered)}. ${
        returnable
          ? `Returns open until ${dayWords(until)}.`
          : 'Repairs are free for life.'
      }`,
      delivered: true,
      returnable,
      until: dayWords(until),
    };
  }
  return {
    label: isShipped ? 'On its way' : 'Packing',
    color: 'info',
    icon: isShipped ? 'truck-fast' : 'box',
    current: isShipped ? 2 : 1,
    steps,
    note: order.shipping?.arrives ? `Arrives ${order.shipping.arrives}` : '',
    delivered: false,
    returnable: false,
  };
}
