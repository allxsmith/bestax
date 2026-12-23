// Mossgate's made-up data: its customers (workspaces), their invoices and
// usage, and the history the overview charts draw. Every name is invented,
// and every number comes from a seed, so each load starts from the same
// page. The mock API serves it; nothing else imports it.
import { between, pick, seeded } from '../blocks/live-data';

export type Plan = 'Free' | 'Starter' | 'Team' | 'Business';
export type Status = 'Active' | 'Trial' | 'Past due' | 'Churned';

export const PLANS: Plan[] = ['Free', 'Starter', 'Team', 'Business'];
export const STATUSES: Status[] = ['Active', 'Trial', 'Past due', 'Churned'];

/** Dollars a workspace a month. */
export const PLAN_PRICE: Record<Plan, number> = {
  Free: 0,
  Starter: 29,
  Team: 99,
  Business: 299,
};

/** The seats each plan allows. */
export const SEAT_LIMIT: Record<Plan, number> = {
  Free: 3,
  Starter: 10,
  Team: 50,
  Business: 200,
};

export interface Customer {
  id: string;
  name: string;
  domain: string;
  owner: string;
  email: string;
  plan: Plan;
  status: Status;
  seats: number;
  /** Seats the plan allows. */
  seatLimit: number;
  /** Monthly recurring revenue, in dollars. */
  mrr: number;
  country: string;
  /** When the workspace signed up, as YYYY-MM-DD. */
  signedUp: string;
  /** Minutes since anyone in it was last active. */
  lastActive: number;
}

export interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'Paid' | 'Refunded' | 'Open';
}

export interface Contact {
  name: string;
  role: 'Owner' | 'Billing' | 'Admin';
  email: string;
}

/** The day the made-up data runs up to. */
export const TODAY = '2026-12-15';

const FIRST = [
  'Casey',
  'Priya',
  'Mateo',
  'Hana',
  'Noah',
  'Amara',
  'Liam',
  'Sofia',
  'Kenji',
  'Zara',
  'Elena',
  'Jonah',
  'Mei',
  'Omar',
  'Ingrid',
  'Tariq',
  'Lucia',
  'Dmitri',
  'Nia',
  'Felix',
  'Rosa',
  'Idris',
  'Maren',
  'Theo',
];
const LAST = [
  'Okonjo',
  'Raman',
  'Silva',
  'Kobayashi',
  'Fischer',
  'Diallo',
  'Brennan',
  'Marin',
  'Watanabe',
  'Haddad',
  'Petrova',
  'Brooks',
  'Lindqvist',
  'Farouk',
  'Solberg',
  'Mensah',
  'Ferreira',
  'Novak',
  'Adeyemi',
  'Hartmann',
  'Quispe',
  'Castellano',
  'Iversen',
  'Achterberg',
];
const WORD = [
  'Harbor',
  'Juniper',
  'Copper',
  'Cedar',
  'Willow',
  'Granite',
  'Saffron',
  'Ember',
  'Quarry',
  'Thistle',
  'Orchard',
  'Kestrel',
  'Marlow',
  'Sable',
  'Bramble',
  'Larch',
  'Tamarind',
  'Fennel',
  'Pewter',
  'Heron',
  'Alder',
  'Basalt',
  'Clover',
  'Driftwood',
  'Elm',
  'Foxglove',
  'Gorse',
  'Hazel',
];
const PAIR = [
  'Pine',
  'Finch',
  'Lantern',
  'Anchor',
  'Meadow',
  'Ridge',
  'Kettle',
  'Loom',
  'Compass',
  'Hollow',
  'Bridge',
  'Atelier',
  'Quill',
  'Harrow',
  'Wren',
];
/** What sets a second business of the same name apart. */
const REGION = ['North', 'South', 'East', 'West', 'Central', 'Coast'];

const KIND = [
  'Studio',
  'Labs',
  'Works',
  'Collective',
  'Supply',
  'Clinic',
  'Bakery',
  'Partners',
  'Design',
  'Outfitters',
  'Analytics',
  'Press',
  'Dental',
  'Cycles',
];
export const COUNTRIES = [
  'Australia',
  'Brazil',
  'Canada',
  'Germany',
  'India',
  'Ireland',
  'Japan',
  'Kenya',
  'Mexico',
  'Netherlands',
  'Spain',
  'Sweden',
];

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/ & /g, '-')
    .replace(/[^a-z0-9]+/g, '-');

/** A date `days` before TODAY, as YYYY-MM-DD. */
function daysAgo(days: number) {
  const date = new Date(`${TODAY}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/** How many workspaces Mossgate has. */
export const WORKSPACES = 1284;

/** Every customer, newest signup first. */
export function makeCustomers(count = WORKSPACES, seed = 2738): Customer[] {
  const next = seeded(seed);
  const seen = new Set<string>();
  const list: Customer[] = [];
  while (list.length < count) {
    const base =
      next() < 0.5
        ? `${pick(next, WORD)} & ${pick(next, PAIR)}`
        : `${pick(next, WORD)} ${pick(next, KIND)}`;
    // Past the first few hundred, names repeat; a region keeps them apart,
    // as a business with branches names them.
    const name = seen.has(base) ? `${base} ${pick(next, REGION)}` : base;
    if (seen.has(name)) continue;
    seen.add(name);
    const first = pick(next, FIRST);
    const last = pick(next, LAST);
    const r = next();
    const plan: Plan =
      r < 0.32 ? 'Free' : r < 0.62 ? 'Starter' : r < 0.89 ? 'Team' : 'Business';
    const s = next();
    const status: Status =
      plan === 'Free'
        ? s < 0.82
          ? 'Active'
          : 'Churned'
        : s < 0.8
          ? 'Active'
          : s < 0.9
            ? 'Trial'
            : s < 0.93
              ? 'Past due'
              : 'Churned';
    const seatLimit = SEAT_LIMIT[plan];
    const seats = Math.max(1, Math.round(between(next, 0.3, 0.95) * seatLimit));
    const paying = status === 'Active' || status === 'Past due';
    const domain = `${slug(name)}.example`;
    list.push({
      id: slug(name),
      name,
      domain,
      owner: `${first} ${last}`,
      email: `${first.toLowerCase()}@${domain}`,
      plan,
      status,
      seats,
      seatLimit,
      mrr: paying ? PLAN_PRICE[plan] : 0,
      country: pick(next, COUNTRIES),
      signedUp: daysAgo(Math.floor(list.length * 0.55 + next() * 2)),
      lastActive:
        status === 'Churned'
          ? 60 * 24 * Math.round(between(next, 20, 90))
          : Math.round(next() ** 3 * 4000),
    });
  }
  return list;
}

/** A customer's invoices, newest first: one on the 1st of each month since it signed up, for six months at most. */
export function makeInvoices(customer: Customer, seed = 11): Invoice[] {
  const next = seeded(seed + customer.id.length * 97);
  if (customer.mrr === 0) return [];
  // The last six months, or the months since it signed up if fewer: one on
  // the 1st of each, counting this month's and the month it signed up in.
  const [year, month] = TODAY.split('-').map(Number);
  const [fromYear, fromMonth] = customer.signedUp.split('-').map(Number);
  const months = Math.min(6, (year - fromYear) * 12 + month - fromMonth + 1);
  return Array.from({ length: Math.max(1, months) }, (_, k) => {
    const date = new Date(`${TODAY}T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - k, 1);
    const amount = Math.round(customer.mrr * (1 - k * 0.03));
    // The first is on the day it signed up, not before.
    const first = date.toISOString().slice(0, 10);
    return {
      id: `INV-${2088 - k * 113 - Math.floor(next() * 9)}`,
      date: first < customer.signedUp ? customer.signedUp : first,
      amount,
      status:
        k === 0 && customer.status === 'Past due'
          ? 'Open'
          : next() < 0.08
            ? 'Refunded'
            : 'Paid',
    };
  });
}

/** A customer's contacts: its owner and two more. */
export function makeContacts(customer: Customer): Contact[] {
  const next = seeded(customer.id.length * 31 + customer.seats);
  const person = () => `${pick(next, FIRST)} ${pick(next, LAST)}`;
  const mail = (name: string) =>
    `${name.split(' ')[0].toLowerCase()}@${customer.domain}`;
  const billing = person();
  const admin = person();
  return [
    { name: customer.owner, role: 'Owner', email: customer.email },
    { name: billing, role: 'Billing', email: mail(billing) },
    { name: admin, role: 'Admin', email: mail(admin) },
  ];
}

/** Members active each day over the last thirty days. */
export function makeUsage(customer: Customer) {
  const next = seeded(customer.seats * 7 + customer.id.length);
  return Array.from({ length: 30 }, (_, k) => {
    const date = new Date(`${TODAY}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 29 + k);
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    return {
      day: date.toISOString().slice(5, 10),
      active: Math.max(
        1,
        Math.round(
          customer.seats * (weekend ? 0.25 : 0.7) * between(next, 0.85, 1.15)
        )
      ),
    };
  });
}

/** Recurring revenue by plan over the last twelve months, ending at `latest`. */
export function makeRevenue(
  latest: Record<'starter' | 'team' | 'business', number>
) {
  const next = seeded(5);
  const months = Array.from({ length: 12 }, (_, k) => {
    const date = new Date(`${TODAY}T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - 11 + k, 1);
    return date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  });
  return months.map((month, k) => {
    const share = 0.55 + (0.45 * k) / 11;
    const wobble = () => between(next, 0.97, 1.03);
    return {
      month,
      starter: Math.round(latest.starter * share * wobble()),
      team: Math.round(latest.team * share * wobble()),
      business: Math.round(latest.business * share * wobble()),
    };
  });
}

/** Workspaces that joined and left each week, for the last twelve weeks. */
export function makeSignups() {
  const next = seeded(9);
  return Array.from({ length: 12 }, (_, k) => ({
    week: `W${39 + k}`,
    joined: Math.round(64 + k * 3.4 + between(next, -12, 18)),
    left: Math.round(between(next, 11, 24)),
  }));
}
