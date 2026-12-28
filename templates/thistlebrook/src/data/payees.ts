// Who a customer pays, and what's been moved or is on its way: what the mock
// keeps about money beside the card.

export type AccountId = 'checking' | 'savings';

export interface Payee {
  id: string;
  name: string;
  last4: string;
}

export interface Biller {
  id: string;
  name: string;
  icon: string;
  last4: string;
  /** The bill that's next, or the one just paid. */
  amount: number;
  due: string;
  /** Pays the whole bill from checking on the day it's due. */
  autopay: boolean;
}

export interface Move {
  id: string;
  from: AccountId;
  kind: 'account' | 'payee' | 'biller';
  /** The account, payee or biller it goes to. */
  to: string;
  amount: number;
  date: string;
  every: 'once' | 'month';
  note: string;
}

/** What the mock keeps about moving money, beside the card. */
export interface MoneyState {
  payees: Payee[];
  billers: Biller[];
  moves: Move[];
}

export const seedMoney = (): MoneyState => ({
  payees: [
    { id: 'imani', name: 'Imani Castellanos', last4: '0011' },
    { id: 'teodor', name: 'Teodor Achterberg', last4: '0012' },
    { id: 'priya', name: 'Priya Venkataraman', last4: '0013' },
  ],
  billers: [
    {
      id: 'rent',
      name: 'Brannock Row Homes',
      icon: 'house',
      last4: '0021',
      amount: 1450,
      due: '2026-12-18',
      autopay: true,
    },
    {
      id: 'water',
      name: 'Dunmarrow Water',
      icon: 'droplet',
      last4: '0022',
      amount: 41.75,
      due: '2026-12-20',
      autopay: false,
    },
    {
      id: 'gym',
      name: 'Quarter Mile Gym',
      icon: 'dumbbell',
      last4: '0023',
      amount: 39,
      due: '2026-12-22',
      autopay: true,
    },
    {
      id: 'internet',
      name: 'Pipit Fiber',
      icon: 'wifi',
      last4: '0024',
      amount: 55,
      due: '2027-01-11',
      autopay: true,
    },
    {
      id: 'power',
      name: 'Northwick Power & Light',
      icon: 'bolt',
      last4: '0025',
      amount: 88.12,
      due: '2027-01-14',
      autopay: true,
    },
    {
      id: 'insurance',
      name: 'Quillhaven Mutual',
      icon: 'umbrella',
      last4: '0026',
      amount: 64.3,
      due: '2027-01-15',
      autopay: false,
    },
  ],
  moves: [
    {
      id: 'm1',
      from: 'checking',
      kind: 'account',
      to: 'savings',
      amount: 400,
      date: '2027-01-12',
      every: 'month',
      note: '',
    },
  ],
});
