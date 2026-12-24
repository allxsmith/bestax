// What a customer has set about their money: a limit for each budget, how
// each alert reaches them, and which notices they've read.
import { seedAlerts, type AlertRules } from './alerts';
import type { CategoryId } from './seed';

export interface Budget {
  id: CategoryId;
  /** The most to spend on it in a month, in whole dollars. */
  limit: number;
}

export interface PlansState {
  budgets: Budget[];
  alerts: AlertRules;
  /** The notices already read. */
  read: string[];
}

export const seedPlans = (): PlansState => ({
  budgets: [
    { id: 'groceries', limit: 600 },
    { id: 'dining', limit: 250 },
    { id: 'transport', limit: 180 },
    { id: 'fun', limit: 150 },
    { id: 'bills', limit: 400 },
  ],
  alerts: seedAlerts(),
  read: [],
});
