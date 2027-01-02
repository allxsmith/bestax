import { useSyncExternalStore } from 'react';
import { addTaken, payments, type How } from '../lunch';
import { say } from './Notice';

type Payer = number | 'all';

/**
 * The payments under way, by bill. They're kept here rather than in a page, so
 * that leaving one while the card machine thinks can't take the money twice.
 */
let waiting: Readonly<Record<string, Payer>> = {};
const listeners = new Set<() => void>();
const set = (next: typeof waiting) => {
  waiting = next;
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

async function take(
  tab: string,
  cents: number,
  how: How,
  person?: number
): Promise<boolean> {
  if (waiting[tab] !== undefined) return false;
  set({ ...waiting, [tab]: person ?? 'all' });
  try {
    const id = crypto.randomUUID?.() ?? `${Date.now()}`;
    const status = await payments.take({ id, cents, how });
    if (status !== 'paid') {
      say('The card was refused, so nothing is paid.');
      return false;
    }
    addTaken({ tab, cents, how, person });
    return true;
  } catch {
    say('The card machine didn’t answer, so nothing is paid.');
    return false;
  } finally {
    const { [tab]: _, ...rest } = waiting;
    set(rest);
  }
}

/**
 * Takes an amount through the payments interface, and puts it on the bill once
 * it's paid. `waiting` is who it's for while the card machine thinks.
 */
export function useTake(tab: string) {
  const all = useSyncExternalStore(subscribe, () => waiting);
  return {
    waiting: all[tab],
    take: (cents: number, how: How, person?: number) =>
      take(tab, cents, how, person),
  };
}
