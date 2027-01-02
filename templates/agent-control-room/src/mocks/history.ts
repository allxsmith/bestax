import type { History, PastAsk, PastRun } from '../agents';
import { at } from '../write';

/**
 * The twenty working days before today, made up from fixed seeds, so the
 * figures are the same on every visit. The pages add them up themselves.
 */

const FIRST = new Date(2027, 1, 9, 12);
const DAYS = 28;

/** A stream of numbers between 0 and 1 that `seed` always starts the same. */
function numbers(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const workingDays = Array.from({ length: DAYS }, (_, index) => {
  const day = new Date(FIRST);
  day.setDate(FIRST.getDate() + index);
  return day;
}).filter(day => day.getDay() !== 0 && day.getDay() !== 6);

const written = (day: Date) =>
  `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;

/** What each agent usually costs a day, in cents. */
const USUAL: { id: string; cost: number; onTuesdays?: boolean }[] = [
  { id: 'refunds', cost: 510 },
  { id: 'prices', cost: 110, onTuesdays: true },
  { id: 'website', cost: 230 },
  { id: 'bills', cost: 250 },
  { id: 'newsletter', cost: 190, onTuesdays: true },
  { id: 'stock', cost: 220 },
  { id: 'mail', cost: 630 },
  { id: 'catalog', cost: 120 },
  { id: 'parcels', cost: 130 },
  { id: 'reviews', cost: 70, onTuesdays: true },
];

function pastRuns(): PastRun[] {
  const next = numbers(20270309);
  return workingDays.flatMap(day =>
    USUAL.filter(({ onTuesdays }) => !onTuesdays || day.getDay() === 2).map(
      ({ id, cost }): PastRun => {
        const spent = Math.round(cost * (0.82 + next() * 0.36));
        const luck = next();
        const [failed, help] = id === 'website' ? [0.2, 0.55] : [0.02, 0.1];
        return {
          agentId: id,
          date: written(day),
          cost: spent,
          ended: luck < failed! ? 'failed' : luck < help! ? 'help' : 'ok',
        };
      }
    )
  );
}

const PEOPLE = [
  'Bevan Lisk',
  'Marta Helmsley',
  'Ines Corrowby',
  'Tobin Sallow',
  'Petra Wend',
  'Alban Frith',
  'Nell Garrowby',
  'Hugo Thistlewood',
  'Saskia Morden',
  'Owen Pellbrook',
  'Dilys Quayle',
  'Conrad Ashby',
  'Yara Linnell',
];
const SUPPLIERS = ['Thornley Sacks', 'Pell & Rudd Labels', 'Ostler Farm Seed'];
const ORDERS = [
  '400 packets of beetroot',
  '60 trays of shallots',
  '900 paper sleeves',
  '350 packets of kale',
  '500 packets of cosmos',
];

interface Kind {
  agentId: string;
  leverId: string;
  name: string;
  one: string;
  /** Minutes a question waits on average. */
  waited: number;
  /** How many a day, the oldest day first. */
  each: (day: Date, index: number) => number;
  /** Which of them, in order, got a no. */
  no: number[];
  what: (index: number, next: () => number) => string;
}

const tuesday = (day: Date) => (day.getDay() === 2 ? 1 : 0);

const refund =
  (least: number, most: number) => (index: number, next: () => number) => {
    const dollars = least + Math.round(next() * (most - least) * 20) / 20;
    return `Refund $${dollars.toFixed(2)} to ${PEOPLE[index % PEOPLE.length]}`;
  };

const KINDS: Kind[] = [
  {
    agentId: 'refunds',
    leverId: 'refund-80',
    name: 'Refunds of $50 to $80',
    one: 'a refund of $50 to $80',
    waited: 19,
    each: (_, index) => (index === 6 ? 3 : 2),
    no: [],
    what: refund(51, 79),
  },
  {
    agentId: 'refunds',
    leverId: 'refund-more',
    name: 'Refunds over $80',
    one: 'a refund over $80',
    waited: 26,
    each: (_, index) => ([2, 7, 11].includes(index) ? 2 : 1),
    no: [1, 5, 9, 12, 17, 20],
    what: refund(84, 240),
  },
  {
    agentId: 'bills',
    leverId: 'pay',
    name: 'Paying supplier bills',
    one: 'paying a supplier’s bill',
    waited: 11,
    each: () => 1,
    no: [],
    what: (index, next) => {
      const dollars = 180 + next() * 900;
      return `Pay ${SUPPLIERS[index % SUPPLIERS.length]} $${dollars.toFixed(2)}`;
    },
  },
  {
    agentId: 'stock',
    leverId: 'order-more',
    name: 'Orders over $200',
    one: 'an order over $200',
    waited: 34,
    each: (_, index) => (index % 4 === 3 ? 0 : 1),
    no: [3, 7, 13],
    what: index => `Order ${ORDERS[index % ORDERS.length]}`,
  },
  {
    agentId: 'prices',
    leverId: 'change',
    name: 'Price changes',
    one: 'a change of prices',
    waited: 22,
    each: tuesday,
    no: [2],
    what: index => `Change ${[6, 9, 21, 4][index % 4]} prices`,
  },
  {
    agentId: 'newsletter',
    leverId: 'send',
    name: 'Sending the letter',
    one: 'sending the letter',
    waited: 8,
    each: tuesday,
    no: [],
    what: index =>
      `Send the letter to ${(4706 + index * 31).toLocaleString('en-US')} people`,
  },
];

/** Hours from 9 AM: how many questions come in each, and how long they wait. */
const COMING = [14, 20, 17, 17, 14, 10, 5, 3];
const WAITING = [0.7, 0.75, 0.7, 2, 1.6, 0.7, 0.8, 0.7];

function pastAsks(): PastAsk[] {
  const next = numbers(31);
  const hourOf = () => {
    let left = next() * COMING.reduce((total, part) => total + part, 0);
    return COMING.findIndex(part => {
      left -= part;
      return left < 0;
    });
  };
  return KINDS.flatMap(kind => {
    const drafts = workingDays.flatMap((day, index) =>
      Array.from({ length: kind.each(day, index) }, () => {
        const hour = hourOf();
        return {
          date: written(day),
          at: at(hour + 9, Math.floor(next() * 60)),
          weight: WAITING[hour]! * (0.75 + next() * 0.5),
        };
      })
    );
    // Whole minutes that come to the kind's own average.
    const all = kind.waited * drafts.length;
    const weights = drafts.reduce((total, { weight }) => total + weight, 0);
    let given = 0;
    let reached = 0;
    return drafts.map(({ weight, ...draft }, index): PastAsk => {
      reached += (weight / weights) * all;
      const waited = Math.round(reached) - given;
      given += waited;
      return {
        ...draft,
        id: `${kind.leverId}-${index}`,
        agentId: kind.agentId,
        leverId: kind.leverId,
        what: kind.what(index, next),
        said: kind.no.includes(index) ? 'no' : 'yes',
        waited,
      };
    });
  });
}

export const pastDays = (): History => ({
  days: workingDays.map(written),
  runs: pastRuns(),
  asks: pastAsks(),
  kinds: KINDS.map(({ agentId, leverId, name, one }) => ({
    agentId,
    leverId,
    name,
    one,
  })),
});
