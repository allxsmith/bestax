// The addresses an account keeps, in this browser. A store with a backend
// keeps them with the account instead.
import { EMPTY_ADDRESS, type Address } from './blocks/checkout';
import { SEED_ORDERS } from './data/orders';
import { createKept } from './list';

export interface SavedAddress {
  id: string;
  /** What the shopper calls it, such as "Home". */
  name: string;
  address: Address;
}

/** Each account's addresses, by its email. The first one is the default. */
type Book = Record<string, SavedAddress[]>;

const DEMO = SEED_ORDERS[0];
const START: Book = {
  [DEMO.email]: [
    { id: 'home', name: 'Home', address: DEMO.address },
    {
      id: 'studio',
      name: 'Studio',
      address: {
        ...DEMO.address,
        street: '7 Kiln Yard',
        phone: '(555) 014-2291',
      },
    },
  ],
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** One saved address from storage, its missing parts left empty for the form to ask for. */
const readOne = (held: unknown): SavedAddress[] => {
  const one = held as Partial<SavedAddress> | null;
  if (typeof one?.id !== 'string' || typeof one.address !== 'object') return [];
  const from = one.address as Partial<Record<keyof Address, unknown>> | null;
  return [
    {
      id: one.id,
      name: text(one.name) || 'Address',
      address: Object.fromEntries(
        Object.keys(EMPTY_ADDRESS).map(key => [
          key,
          text(from?.[key as keyof Address]),
        ])
      ) as unknown as Address,
    },
  ];
};

export const addressBook = createKept<Book>('hemlark-addresses', held =>
  typeof held === 'object' && held !== null && !Array.isArray(held)
    ? Object.fromEntries(
        Object.entries(held).map(([email, list]) => [
          email,
          Array.isArray(list) ? list.flatMap(readOne) : [],
        ])
      )
    : START
);

export const addressesOf = (book: Book, email: string) =>
  book[email.toLowerCase()] ?? [];

const change = (
  email: string,
  next: (list: SavedAddress[]) => SavedAddress[]
) => {
  const book = addressBook.get();
  addressBook.set({
    ...book,
    [email.toLowerCase()]: next(addressesOf(book, email)),
  });
};

/** Keeps an address, new or changed. The default goes first. */
export const saveAddress = (
  email: string,
  saved: SavedAddress,
  isDefault: boolean
) =>
  change(email, list => {
    if (isDefault) return [saved, ...list.filter(each => each.id !== saved.id)];
    return list.some(each => each.id === saved.id)
      ? list.map(each => (each.id === saved.id ? saved : each))
      : [...list, saved];
  });

export const removeAddress = (email: string, id: string) =>
  change(email, list => list.filter(each => each.id !== id));
