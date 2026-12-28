// The mock API for budgets and alerts: the limits a customer sets, what
// they've spent against them, and what the bank tells them about.
import { http, HttpResponse } from 'msw/http';
import { ALERTS, takes, type Notice, type Way } from '../data/alerts';
import { EARLIER, MONTH, SPENT } from '../data/budgets';
import { oneLine } from '../data/days';
import { cents, isSent, type MoneyState } from '../data/moves';
import type { Budget, PlansState } from '../data/plans';
import { CATEGORIES, type CategoryId } from '../data/seed';
import type { AlertsData, BudgetLine, BudgetsData } from '../api';

type State = MoneyState & PlansState;

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

/** This month's spending, with any bill the visitor paid today. */
function spentOn(state: State, id: CategoryId): number {
  const bills = state.moves.filter(
    move => move.kind === 'biller' && move.to !== 'rent' && isSent(move)
  );
  return id === 'bills'
    ? cents(SPENT.bills + bills.reduce((sum, { amount }) => sum + amount, 0))
    : SPENT[id];
}

const usualOn = (id: CategoryId) =>
  Math.round(
    EARLIER.reduce((sum, { spent }) => sum + spent[id], 0) / EARLIER.length
  );

/** Every budget, in the order the categories have, and how it stands. */
export function budgetsOf(state: State): BudgetLine[] {
  const nearly = (state.alerts.budget.at ?? 90) / 100;
  return CATEGORIES.flatMap(({ id, name, icon }) => {
    const budget = state.budgets.find(one => one.id === id);
    if (!budget) return [];
    const { limit } = budget;
    const spent = spentOn(state, id);
    return [
      {
        id,
        name,
        icon,
        limit,
        spent,
        usual: usualOn(id),
        status:
          spent > limit ? 'over' : spent >= limit * nearly ? 'near' : 'fine',
      },
    ];
  });
}

/** What the bank has said lately, newest first. */
export function noticesOf(state: State, statement: string): Notice[] {
  const said: Omit<Notice, 'unread'>[] = [
    {
      id: 'n1',
      icon: 'basket-shopping',
      color: 'info',
      text: 'Marrow & Vine Market charged $64.18 to Everyday ••0001.',
      when: oneLine('Today, 9:41 AM'),
    },
    {
      id: 'n2',
      icon: 'building',
      color: 'success',
      text: 'Payday: $2,650.00 landed in Checking ••0003.',
      when: 'Yesterday',
    },
    {
      id: 'n4',
      icon: 'house',
      color: 'primary',
      text: 'Brannock Row Homes: $1,450.00 is due Dec 18.',
      when: 'Yesterday',
    },
    {
      id: 'n5',
      icon: 'utensils',
      color: 'warning',
      text: 'Dining out is past 90% of its budget.',
      when: 'Dec 14',
    },
    {
      id: 'n6',
      icon: 'film',
      color: 'danger',
      text: 'Fun went over its budget.',
      when: 'Dec 13',
    },
    {
      id: 'n3',
      icon: 'calendar-check',
      color: 'primary',
      text: `December's statement is ready. ${statement}`,
      when: 'Dec 9',
    },
  ];
  return said.map((notice, at) => ({
    ...notice,
    unread: at < 2 && !state.read.includes(notice.id),
  }));
}

interface Bank<All> {
  read: () => Promise<All>;
  update: (change: (state: All) => All) => Promise<All>;
  notices: (state: All) => Notice[];
}

export function planHandlers<All extends State>({
  read,
  update,
  notices,
}: Bank<All>) {
  return [
    http.get('/api/bank/budgets', async () => {
      const state = await read();
      const budgets = budgetsOf(state);
      const has = (id: CategoryId) => budgets.some(one => one.id === id);
      const data: BudgetsData = {
        month: MONTH.name,
        daysLeft: MONTH.daysLeft,
        gone: MONTH.gone,
        budgets,
        free: CATEGORIES.filter(({ id }) => !has(id)).map(
          ({ id, name, icon }) => ({ id, name, icon, usual: usualOn(id) })
        ),
        // Only what has a budget now, so the months compare with its limits.
        months: [
          ...EARLIER.map(({ month, spent }) => ({
            month,
            spent: budgets.reduce((sum, { id }) => sum + spent[id], 0),
          })),
          {
            month: MONTH.short,
            spent: cents(budgets.reduce((sum, { spent }) => sum + spent, 0)),
          },
        ],
        alert: {
          at: state.alerts.budget.at ?? 90,
          on: Object.values(state.alerts.budget.on).some(Boolean),
        },
      };
      return json(data);
    }),

    // Sets a category's limit, whether it had a budget before or not.
    http.post('/api/bank/budgets', async ({ request }) => {
      const asked = await body<Budget>(request);
      const category = CATEGORIES.find(({ id }) => id === asked.id);
      const { limit } = asked;
      if (!category) return fail(400, 'Pick what the budget is for.');
      if (
        typeof limit !== 'number' ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100000
      ) {
        return fail(400, 'Give the limit in whole dollars.');
      }
      await update(state => ({
        ...state,
        budgets: [
          ...state.budgets.filter(({ id }) => id !== category.id),
          { id: category.id, limit },
        ],
      }));
      return json({ ok: true });
    }),

    http.post('/api/bank/budgets/remove', async ({ request }) => {
      const asked = await body<{ id: CategoryId }>(request);
      await update(state => ({
        ...state,
        budgets: state.budgets.filter(({ id }) => id !== asked.id),
      }));
      return json({ ok: true });
    }),

    http.get('/api/bank/alerts', async () => {
      const state = await read();
      const data: AlertsData = {
        rules: state.alerts,
        notices: notices(state),
      };
      return json(data);
    }),

    http.post('/api/bank/alerts/way', async ({ request }) => {
      const { id, way, on } = await body<{
        id: string;
        way: Way;
        on: boolean;
      }>(request);
      const alert = ALERTS.find(one => one.id === id);
      if (!alert || !way || !['app', 'email', 'text'].includes(way)) {
        return fail(400, "That isn't one of the alerts.");
      }
      if (alert.always === way && on !== true) {
        return fail(400, 'This one always reaches you in the app.');
      }
      await update(state => {
        const rule = state.alerts[alert.id];
        return {
          ...state,
          alerts: {
            ...state.alerts,
            [alert.id]: { ...rule, on: { ...rule.on, [way]: on === true } },
          },
        };
      });
      return json({ ok: true });
    }),

    http.post('/api/bank/alerts/figure', async ({ request }) => {
      const { id, at } = await body<{ id: string; at: number }>(request);
      const alert = ALERTS.find(one => one.id === id);
      if (!alert?.figure) return fail(400, 'This alert has no figure to set.');
      if (typeof at !== 'number' || !takes(alert.figure, at)) {
        return fail(400, "That's a figure this alert doesn't take.");
      }
      await update(state => ({
        ...state,
        alerts: {
          ...state.alerts,
          [alert.id]: { ...state.alerts[alert.id], at },
        },
      }));
      return json({ ok: true });
    }),

    http.post('/api/bank/alerts/read', async () => {
      await update(state => ({
        ...state,
        read: notices(state).map(({ id }) => id),
      }));
      return json({ ok: true });
    }),
  ];
}
