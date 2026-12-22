/**
 * The state of a checkout: what was typed, what it comes to, what is wrong
 * with it, and sending it. The parts in ./form draw it, and a page can read
 * it for anything of its own.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { cartTotals, useCart, type CartStore } from '../store-kit';
import {
  EMPTY_CARD,
  TEST_CARDS,
  checkTestCard,
  lastFour,
  type CardValue,
  type TestCard,
} from '../test-card-field';
import { US_REGIONS, type Region } from './regions';
import {
  EMPTY_ADDRESS,
  amountDue,
  type Address,
  type AddressKey,
  type CheckoutDraft,
  type CheckoutProblem,
  type Order,
  type OrderExtra,
  type OrderTotals,
  type PlaceOrder,
  type PlaceOrderResult,
  type ShippingOption,
} from './types';

/** The numbers a store lists: one that goes through and one that doesn't. */
export const STORE_CARDS: TestCard[] = TEST_CARDS.filter(
  card => card.outcome !== 'check'
).map(card => ({
  ...card,
  label: card.outcome === 'approved' ? 'Goes through' : 'Is declined',
}));

/** What the order is taxed on, for a `tax` worked out from it. */
export interface TaxedSums {
  subtotal: number;
  discount: number;
  shipping: number;
  /** What the `extras` come to, for a store that taxes them. */
  extras: number;
  address: Address;
}

export interface CheckoutOptions {
  cart: CartStore;
  /** The ways to deliver, the usual one first. Left out, the totals have no shipping. */
  shippingOptions?: ShippingOption[];
  /** The promo codes that work, as the cart page gives them to `cartTotals`. */
  promos?: Record<string, number>;
  /** The tax, or how to work it out. Left out, the totals have no tax. */
  tax?: number | ((sums: TaxedSums) => number);
  /**
   * What is paid for beside the goods, such as gift wrap. Each is a row of
   * the sums, before the credit comes off. No promo code takes from them,
   * and they don't count toward free shipping.
   */
  extras?: OrderExtra[];
  /** What something other than the card covers. With nothing left to pay, no card is asked for. */
  credit?: number;
  /**
   * What the store knows already, such as a signed-in buyer's address. It
   * may arrive late: it fills only what the buyer hasn't touched.
   */
  initial?: { email?: string; address?: Partial<Address>; shipping?: string };
  /** The states an address can name, each a code and a label. `US_REGIONS` when left out. */
  regions?: Region[];
  /** The test numbers it takes. `STORE_CARDS` when left out. */
  cards?: TestCard[];
  /** The template's own extras, copied into the draft. */
  data?: Record<string, string>;
  /** The problems in the template's own sections, listed before the payment's. */
  check?: () => CheckoutProblem[];
  /** Takes the order: the mock's (`createMockOrders`), or a request to a server. */
  placeOrder: PlaceOrder;
  /** Called with the placed order, before the cart is emptied. Open the confirmation here. */
  onPlaced?: (order: Order) => void;
}

/** The parts of a checkout, in the order their problems are listed. */
export type CheckoutPart = 'contact' | 'address' | 'own' | 'payment';

const PARTS: CheckoutPart[] = ['contact', 'address', 'own', 'payment'];

export interface CheckoutValues {
  email: string;
  letter: boolean;
  address: Address;
  /** Whether the billing address is the delivery one. */
  sameBilling: boolean;
  billing: Address;
  card: CardValue;
}

type Typed = Partial<
  Omit<CheckoutValues, 'address' | 'billing'> & { shipping: string }
> & { address: Partial<Address>; billing: Partial<Address> };

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);

const MISSING: Record<AddressKey, string> = {
  firstName: 'Enter a first name.',
  lastName: 'Enter a last name.',
  street: 'Enter a street address.',
  city: 'Enter a city.',
  region: 'Pick a state.',
  postal: 'Enter a ZIP code.',
  phone: 'Enter a phone number the courier can call.',
};

/**
 * What is wrong with an address, in the words the form uses, for another
 * form of the store's, such as an account's saved addresses. `billing` asks
 * for no phone, and names the fields and the words after the billing address.
 */
export function addressProblems(
  address: Address,
  {
    regions = US_REGIONS,
    billing = false,
  }: { regions?: Region[]; billing?: boolean } = {}
): CheckoutProblem[] {
  const problems: CheckoutProblem[] = [];
  for (const key of Object.keys(MISSING) as AddressKey[]) {
    if (billing && key === 'phone') continue;
    const text = address[key].trim();
    let message = text ? '' : MISSING[key];
    // One the form doesn't offer, as an account may hold, shows as unpicked.
    if (key === 'region' && !regions.some(({ value }) => value === text))
      message = MISSING.region;
    if (key === 'postal' && text && !/^\d{5}(-\d{4})?$/.test(text))
      message = 'Enter a ZIP code of five digits, such as 97488.';
    if (key === 'phone' && text && text.replace(/\D/g, '').length < 7)
      message = MISSING.phone;
    if (!message) continue;
    problems.push({
      field: billing ? `billing-${key}` : key,
      message: billing
        ? message.replace(/\.$/, ' for the billing address.')
        : message,
    });
  }
  return problems;
}

/** What an account holds of an address: a key left undefined isn't an answer. */
const given = (address: Partial<Address> = {}): Partial<Address> =>
  Object.fromEntries(
    Object.entries(address).filter(([, text]) => typeof text === 'string')
  );

/** The address without the spaces around what was typed. */
const trimmed = (address: Address): Address => ({
  firstName: address.firstName.trim(),
  lastName: address.lastName.trim(),
  street: address.street.trim(),
  city: address.city.trim(),
  region: address.region,
  postal: address.postal.trim(),
  phone: address.phone.trim(),
});

const CARD_FIELDS = {
  number: 'cardNumber',
  expiry: 'cardExpiry',
  code: 'cardCode',
} as const;

const CARD_IDS: Record<string, string> = {
  cardNumber: 'card-number',
  cardExpiry: 'card-expiry',
  cardCode: 'card-code',
};

const OWN_FIELDS = new Set<string>([
  'email',
  'shipping',
  ...Object.keys(EMPTY_ADDRESS),
  ...Object.keys(EMPTY_ADDRESS).map(key => `billing-${key}`),
  ...Object.keys(CARD_IDS),
]);

/** What one of the block's own fields holds. Undefined for any other field. */
function valueOf(values: CheckoutValues, field = '') {
  if (field === 'email') return values.email;
  if (field in EMPTY_ADDRESS) return values.address[field as AddressKey];
  if (field.startsWith('billing-'))
    return values.billing[field.slice('billing-'.length) as AddressKey];
  const card = (['number', 'expiry', 'code'] as const).find(
    key => CARD_FIELDS[key] === field
  );
  return card && values.card[card];
}

const FAILED: CheckoutProblem = {
  message:
    "The order didn't go through, and nothing was placed. Try again in a moment.",
};

export function useCheckout({
  cart,
  shippingOptions = [],
  promos,
  tax,
  extras = [],
  credit = 0,
  initial,
  regions = US_REGIONS,
  cards = STORE_CARDS,
  data,
  check: checkOwn,
  placeOrder,
  onPlaced,
}: CheckoutOptions) {
  const id = useId();
  const held = useCart(cart);
  // Only what the buyer changed is kept, so an account that loads late still
  // fills the rest.
  const [typed, setTyped] = useState<Typed>({ address: {}, billing: {} });
  const [found, setProblems] = useState<CheckoutProblem[]>([]);
  // What the fields held when those problems were shown.
  const [checked, setChecked] = useState<CheckoutValues>();
  // Counts the tries that found something, so the summary takes focus on each.
  const [tries, setTries] = useState(0);
  const [sending, setSending] = useState(false);
  const [order, setOrder] = useState<Order>();
  const sendingRef = useRef(false);

  // A state the form doesn't offer, as an account may hold, is one still to
  // pick, which is how the select shows it.
  const offered = (address: Address): Address =>
    regions.some(({ value }) => value === address.region)
      ? address
      : { ...address, region: '' };
  const values: CheckoutValues = {
    email: typed.email ?? initial?.email ?? '',
    letter: typed.letter ?? false,
    address: offered({
      ...EMPTY_ADDRESS,
      ...given(initial?.address),
      ...typed.address,
    }),
    sameBilling: typed.sameBilling ?? true,
    billing: offered({ ...EMPTY_ADDRESS, ...typed.billing }),
    card: typed.card ?? EMPTY_CARD,
  };
  // What the page holds now, for an answer that comes back to it later.
  const valuesRef = useRef(values);
  useEffect(() => {
    valuesRef.current = values;
  });
  const wanted = typed.shipping ?? initial?.shipping;
  const shipping =
    shippingOptions.find(option => option.id === wanted) ?? shippingOptions[0];

  const sums = cartTotals(held, {
    shipping: shipping?.price,
    freeShippingOver: shipping?.freeOver,
    promos,
  });
  const added = extras.map(extra => ({
    ...extra,
    amount: Math.max(Math.round(extra.amount), 0),
  }));
  const beside = added.reduce((sum, { amount }) => sum + amount, 0);
  const taxed =
    typeof tax === 'function'
      ? tax({
          subtotal: sums.subtotal,
          discount: sums.discount,
          shipping: sums.shipping ?? 0,
          extras: beside,
          address: values.address,
        })
      : tax;
  const total = sums.total + beside + Math.round(taxed ?? 0);
  const covered = Math.min(Math.max(Math.round(credit), 0), total);
  const worked: OrderTotals = {
    ...sums,
    ...(added.length ? { extras: added } : {}),
    ...(taxed === undefined ? {} : { tax: Math.round(taxed) }),
    total,
    ...(covered ? { credit: covered } : {}),
  };
  // Once placed, the page shows the order, since the cart is empty by then.
  const lines = order?.lines ?? held.lines;
  const totals = order?.totals ?? worked;
  const due = amountDue(totals);
  // A field that has left the page takes its problem with it, and so does one
  // filled since, as an account that loads late does.
  const problems = found.filter(({ field = '' }) => {
    if (checked && valueOf(values, field) !== valueOf(checked, field))
      return false;
    if (field.startsWith('billing-')) return due > 0 && !values.sameBilling;
    return due > 0 || !(field in CARD_IDS);
  });

  const clearProblems = (...fields: string[]) =>
    setProblems(now =>
      now.some(each => each.field && fields.includes(each.field))
        ? now.filter(each => !each.field || !fields.includes(each.field))
        : now
    );

  const find = (part: CheckoutPart): CheckoutProblem[] => {
    if (part === 'contact')
      return isEmail(values.email.trim())
        ? []
        : [
            {
              field: 'email',
              message: 'Enter an email like name@example.com.',
            },
          ];
    if (part === 'address') return addressProblems(values.address, { regions });
    if (part === 'own') return checkOwn?.() ?? [];
    if (due === 0) return [];
    const wrong = checkTestCard(values.card, cards).problems;
    return [
      ...(['number', 'expiry', 'code'] as const).flatMap(key =>
        wrong[key]
          ? [{ field: CARD_FIELDS[key], message: `${wrong[key]}.` }]
          : []
      ),
      ...(values.sameBilling
        ? []
        : addressProblems(values.billing, { regions, billing: true })),
    ];
  };

  const show = (next: CheckoutProblem[]) => {
    setProblems(next);
    setChecked(valuesRef.current);
    if (next.length) setTries(count => count + 1);
  };

  /** Checks some parts, or all of them, and shows what is wrong. True when nothing is. */
  const check = (...parts: CheckoutPart[]) => {
    const next = (parts.length ? parts : PARTS).flatMap(find);
    show(next);
    return next.length === 0;
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    // A ref, since two quick presses come before the button is drawn busy.
    if (sendingRef.current || order || held.lines.length === 0) return;
    if (!check()) return;
    sendingRef.current = true;
    setSending(true);
    const card = due ? checkTestCard(values.card, cards).card : undefined;
    const { phone: _phone, ...billing } = trimmed(values.billing);
    const draft: CheckoutDraft = {
      email: values.email.trim(),
      letter: values.letter,
      address: trimmed(values.address),
      ...(due && !values.sameBilling ? { billing } : {}),
      ...(shipping ? { shipping } : {}),
      lines: held.lines,
      totals: worked,
      payment: card
        ? { lastFour: lastFour(card.number), outcome: card.outcome }
        : {},
      ...(data ? { data } : {}),
    };
    let result: PlaceOrderResult;
    try {
      result = await placeOrder(draft);
    } catch {
      result = { ok: false, problems: [FAILED] };
    }
    sendingRef.current = false;
    setSending(false);
    if (!result.ok) {
      // A field changed while the order was sending isn't wrong any more, but
      // the buyer still hears why nothing was placed.
      const answered = result.problems.map(each =>
        valueOf(valuesRef.current, each.field) === valueOf(values, each.field)
          ? each
          : { ...each, field: undefined }
      );
      show(answered.length ? answered : [FAILED]);
      return;
    }
    setOrder(result.order);
    onPlaced?.(result.order);
    // Only what was ordered leaves the cart: another tab may have added to it
    // while this one was sending, or taken a line out and added it again.
    for (const line of draft.lines) {
      const now = cart.getState().lines.find(each => each.id === line.id);
      if (now && now.addedAt === line.addedAt)
        cart.setQuantity(line.id, now.quantity - line.quantity);
    }
    cart.setPromo(undefined);
  };

  return {
    values,
    /** Set the email, the letter, the billing tick, the card or the shipping pick. */
    set: (change: Partial<Omit<Typed, 'address' | 'billing'>>) => {
      setTyped(now => ({ ...now, ...change }));
      const { card } = change;
      const fields = Object.keys(change).filter(key => key !== 'card');
      if (card)
        for (const key of ['number', 'expiry', 'code'] as const)
          if (card[key] !== values.card[key]) fields.push(CARD_FIELDS[key]);
      clearProblems(...fields);
    },
    setAddress: (change: Partial<Address>, billing = false) => {
      const which = billing ? 'billing' : 'address';
      setTyped(now => ({ ...now, [which]: { ...now[which], ...change } }));
      clearProblems(
        ...Object.keys(change).map(key => (billing ? `billing-${key}` : key))
      );
    },
    lines,
    totals,
    /** What is left for the card to pay. */
    due,
    shippingOptions,
    shipping,
    regions,
    cards,
    problems,
    /** What a field's problem says. */
    problem: (field: string) => problems.find(each => each.field === field),
    /** Take a problem off a field of the template's own, once it's changed. */
    clearProblem: (field: string) => clearProblems(field),
    /** The DOM id of a field, from the name a problem gives it. */
    fieldId: (field: string) =>
      OWN_FIELDS.has(field) ? `${id}-${CARD_IDS[field] ?? field}` : field,
    tries,
    check,
    submit,
    sending,
    /** The order, once it's placed. The cart is empty then, so look at this first. */
    order,
  };
}

export type Checkout = ReturnType<typeof useCheckout>;
