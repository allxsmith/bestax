// What the customer spends by category, a month at a time, all made up. The
// limits they set on it are in plans.ts.
import { TODAY, type CategoryId } from './seed';

type Spent = Record<CategoryId, number>;

/** This month so far. The rent isn't in the bills: it's set by the lease. */
export const SPENT: Spent = {
  groceries: 412,
  dining: 238,
  transport: 96,
  fun: 164,
  bills: 318,
  shopping: 96,
};

/** The full months before this one, oldest first. */
export const EARLIER: { month: string; spent: Spent }[] = [
  {
    month: 'Jul',
    spent: {
      groceries: 538,
      dining: 214,
      transport: 142,
      fun: 176,
      bills: 322,
      shopping: 118,
    },
  },
  {
    month: 'Aug',
    spent: {
      groceries: 561,
      dining: 268,
      transport: 155,
      fun: 203,
      bills: 347,
      shopping: 164,
    },
  },
  {
    month: 'Sep',
    spent: {
      groceries: 524,
      dining: 197,
      transport: 131,
      fun: 98,
      bills: 331,
      shopping: 87,
    },
  },
  {
    month: 'Oct',
    spent: {
      groceries: 583,
      dining: 241,
      transport: 168,
      fun: 134,
      bills: 356,
      shopping: 142,
    },
  },
  {
    month: 'Nov',
    spent: {
      groceries: 617,
      dining: 259,
      transport: 149,
      fun: 149,
      bills: 374,
      shopping: 236,
    },
  },
];

/** Where the month stands: its name, the days left, and the share gone. */
export const MONTH = (() => {
  const [year, month, day] = TODAY.split('-').map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    name: new Date(`${TODAY}T12:00:00Z`).toLocaleDateString('en-US', {
      month: 'long',
      timeZone: 'UTC',
    }),
    short: new Date(`${TODAY}T12:00:00Z`).toLocaleDateString('en-US', {
      month: 'short',
      timeZone: 'UTC',
    }),
    daysLeft: days - day,
    gone: day / days,
  };
})();
