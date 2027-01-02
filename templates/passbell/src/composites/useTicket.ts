// One place's order: its bill, when it'll be ready, and the orders with what
// isn't sent yet among them, so the dial can show where it would go.
import { useState } from 'react';
import {
  billOf,
  isPlace,
  offerFor,
  tabAt,
  useLunch,
  type Order,
} from '../lunch';

/** An order that isn't sent has no number. */
export const UNSENT = -1;

/** With an `id`, that bill, even once it's paid and somebody else sits there. */
export function useTicket(place: string, id?: string) {
  const room = useLunch();
  const tab =
    (id && room.tabs.find(each => each.id === id)) || tabAt(room, place);
  const bill = billOf(tab, room.orders, room.taken);
  const sent = room.orders.filter(order => tab.id && order.tab === tab.id);
  const open = sent.filter(({ servedAt }) => servedAt === undefined);
  const offer = offerFor(tab.draft, room.orders, room.now);
  const unsent: Order | undefined = offer && {
    no: UNSENT,
    tab: tab.id,
    name: tab.name,
    sentAt: room.now,
    told: offer.due,
    due: offer.due,
    lines: tab.draft,
    jobs: offer.jobs,
  };
  /** The one a screen shows: what's being rung up, or else the last sent. */
  const shown = unsent ?? open.at(-1);
  return {
    room,
    tab,
    bill,
    sent,
    offer,
    shown,
    orders: unsent ? [...room.orders, unsent] : room.orders,
  };
}
export type TicketState = ReturnType<typeof useTicket>;

/**
 * The bill a page opened with: its id, empty for a table with none, or nothing
 * when there's no such place. Paying the last of it closes it, and the page
 * that took the money still has to say so.
 */
export function useOpenedBill(place: string) {
  const room = useLunch();
  const [id] = useState(() =>
    isPlace(room, place) ? tabAt(room, place).id : undefined
  );
  return id !== undefined &&
    (room.tabs.some(tab => tab.id === id) || isPlace(room, place))
    ? id
    : undefined;
}
