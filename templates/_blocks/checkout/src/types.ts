/**
 * What a checkout holds and what an order is, shared by the form, the
 * confirmation and whatever takes the order: the mock in ./mock, or a server.
 * Every amount is a whole number in the currency's smallest unit.
 */
import type { CartLine } from '../store-kit';
import type { TestOutcome } from '../test-card-field';

export interface Address {
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  /** The state's code, such as `OR`. */
  region: string;
  postal: string;
  phone: string;
}

export type AddressKey = keyof Address;

export const EMPTY_ADDRESS: Address = {
  firstName: '',
  lastName: '',
  street: '',
  city: '',
  region: '',
  postal: '',
  phone: '',
};

/** A way to get the order there. */
export interface ShippingOption {
  id: string;
  label: string;
  price: number;
  /** A subtotal from which this one is free. */
  freeOver?: number;
  /** When it lands, such as "Mon, Dec 21 to Wed, Dec 23". */
  arrives?: string;
  description?: string;
}

/** Something paid for beside the goods, such as gift wrap. */
export interface OrderExtra {
  id: string;
  label: string;
  /** In whole cents. */
  amount: number;
}

export interface OrderTotals {
  count: number;
  subtotal: number;
  /** The promo code in force. */
  promo?: string;
  discount: number;
  /** Absent for a store that names no shipping options. */
  shipping?: number;
  /** What was paid for beside the goods, a row each. */
  extras?: OrderExtra[];
  /** Absent for a store that names no tax. */
  tax?: number;
  total: number;
  /** What something other than the card covers. */
  credit?: number;
}

/** What is left for the card to pay. */
export const amountDue = (totals: OrderTotals) =>
  totals.total - (totals.credit ?? 0);

/** A field of the block's, by the name a problem gives it. */
export type CheckoutField =
  | 'email'
  | AddressKey
  | `billing-${Exclude<AddressKey, 'phone'>}`
  | 'shipping'
  | 'cardNumber'
  | 'cardExpiry'
  | 'cardCode';

export interface CheckoutProblem {
  /**
   * The field it's about: one of the block's by name, or the DOM id of one
   * of the template's own. Left out, it's about the order as a whole.
   */
  field?: CheckoutField | (string & {});
  /** What is wrong and how to put it right, in one line. */
  message: string;
  /** More to say. On `cardNumber` it's shown in a box over the card. */
  detail?: string;
}

/** What `placeOrder` is given. The card's number is never in it. */
export interface CheckoutDraft {
  email: string;
  /** Whether the buyer asked for the store's letter. */
  letter: boolean;
  address: Address;
  /** The billing address, when it isn't the delivery one. */
  billing?: Omit<Address, 'phone'>;
  shipping?: ShippingOption;
  lines: CartLine[];
  totals: OrderTotals;
  /** The test card, when anything was left to pay. */
  payment: { lastFour?: string; outcome?: TestOutcome };
  /** The template's own extras, such as a delivery day. */
  data?: Record<string, string>;
}

export interface Order extends Omit<
  CheckoutDraft,
  'letter' | 'payment' | 'shipping'
> {
  id: string;
  /** An ISO date and time. */
  placedAt: string;
  shipping?: Pick<ShippingOption, 'id' | 'label' | 'arrives'>;
  payment: { lastFour?: string };
}

export type PlaceOrderResult =
  { ok: true; order: Order } | { ok: false; problems: CheckoutProblem[] };

export type PlaceOrder = (draft: CheckoutDraft) => Promise<PlaceOrderResult>;
