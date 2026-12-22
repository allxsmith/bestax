// The order a checkout hands the confirmation page, kept for the tab's life
// so a reload keeps it. A real site reads it from its API by the order's id.
import {
  DISCOUNT,
  TIERS,
  WORKSHOPS,
  TEAM_WORKSHOP_DISCOUNT,
  TIER_SEATS,
  WORKSHOP_DISCOUNT,
  WORKSHOP_PRICE,
} from './content';

export interface Order {
  id: string;
  /** How many of each tier, by the tier's id. */
  tickets: Record<string, number>;
  workshops: string[];
  code: string;
  name: string;
  email: string;
  /** Who gets the link where the other attendees add their details. */
  guest?: string;
  /** The card's last four digits: all of a card the demo keeps. */
  card?: string;
}

/** The order the pages show before anyone has checked out. */
export const SAMPLE_ORDER: Order = {
  id: 'GP27-4821',
  tickets: { early: 2, standard: 0, team: 0 },
  workshops: ['accessible-components-from-scratch'],
  code: DISCOUNT.code,
  name: 'Maya Lindgren',
  email: 'maya@larchway.example',
  guest: 'Jonas',
};

export interface Line {
  label: string;
  note: string;
  amount: number;
  /** The price before a ticket's discount on a workshop. */
  was?: number;
}

export function totals(order: Pick<Order, 'tickets' | 'workshops' | 'code'>) {
  const lines: Line[] = [];
  let seats = 0;
  // A ticket takes some off a workshop, and a team ticket takes more.
  let rate = 0;
  for (const tier of TIERS) {
    const count = order.tickets[tier.id] ?? 0;
    if (!count) continue;
    seats += count * (TIER_SEATS[tier.id] ?? 1);
    rate = Math.max(
      rate,
      tier.id === 'team' ? TEAM_WORKSHOP_DISCOUNT : WORKSHOP_DISCOUNT
    );
    lines.push({
      label: `${count} × ${tier.name}`,
      note: 'Thu and Fri, June 17–18',
      amount: count * tier.price,
    });
  }
  const workshopPrice = WORKSHOP_PRICE * (1 - rate);
  for (const id of order.workshops) {
    const workshop = WORKSHOPS.find(w => w.id === id);
    if (!workshop) continue;
    lines.push({
      label: `Workshop: ${workshop.title}`,
      note: rate
        ? `Wed, June 16 · ${Math.round(rate * 100)}% off with a ticket`
        : 'Wed, June 16',
      amount: workshopPrice,
      was: rate ? WORKSHOP_PRICE : undefined,
    });
  }
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const coded = order.code.trim().toUpperCase() === DISCOUNT.code;
  const discount = coded ? Math.round(subtotal * DISCOUNT.rate * 100) / 100 : 0;
  return {
    lines,
    seats,
    workshopPrice,
    subtotal,
    discount,
    total: subtotal - discount,
  };
}

const KEY = 'glasspier-order';

export function saveOrder(order: Order) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    // Storage is blocked: the confirmation shows the sample order.
  }
}

export function loadOrder(): Order {
  try {
    const stored = JSON.parse(
      sessionStorage.getItem(KEY) ?? 'null'
    ) as Order | null;
    if (stored && typeof stored.id === 'string' && stored.tickets)
      return { ...SAMPLE_ORDER, guest: undefined, ...stored };
  } catch {
    // Nothing kept, or not an order.
  }
  return SAMPLE_ORDER;
}
