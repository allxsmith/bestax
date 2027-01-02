/** What needs sorting out, worked out once for the list, the board and the count. */
import { useMemo } from 'react';
import type { KeyCut, LoginSummary } from '../vault';
import { WEAK_CUTS } from '../vault/strength';
import { isOlderThan, yearOf } from './dates';
import type { Metal } from './Key';
import { usePrefs } from './prefs';
import { useVault } from './useVault';
import { capitalized, inWords, plural } from './words';

export type Trouble =
  | { kind: 'reused'; others: number }
  | { kind: 'weak' }
  | { kind: 'old'; year: string };

/** A key as it hangs on the board. */
export interface Hanging {
  key: KeyCut;
  logins: LoginSummary[];
  trouble?: Trouble;
  metal: Metal;
  /** Why it needs sorting out. */
  why?: string;
}

export const troubleWords = (trouble: Trouble) =>
  trouble.kind === 'reused'
    ? `Same as ${trouble.others} ${plural(trouble.others, 'other')}`
    : trouble.kind === 'weak'
      ? 'Easy to guess'
      : `Set in ${trouble.year}`;

export function useBoard() {
  const { items, keys } = useVault();
  const { oldAfter } = usePrefs();
  return useMemo(() => {
    const logins = items.filter(item => item.kind === 'login');
    const byId = new Map(logins.map(login => [login.id, login]));
    const isOld = (key: KeyCut) =>
      oldAfter > 0 && isOlderThan(key.since, oldAfter);
    const hangings = keys.map((key): Hanging => {
      const count = key.items.length;
      const trouble: Trouble | undefined =
        count > 1
          ? { kind: 'reused', others: count - 1 }
          : key.cuts <= WEAK_CUTS
            ? { kind: 'weak' }
            : isOld(key)
              ? { kind: 'old', year: yearOf(key.since) }
              : undefined;
      return {
        key,
        logins: key.items.flatMap(id => byId.get(id) ?? []),
        trouble,
        metal: isOld(key) ? 'tarnish' : 'brass',
        why:
          trouble?.kind === 'reused'
            ? `One password, ${inWords(count)} logins`
            : trouble?.kind === 'weak'
              ? `${capitalized(inWords(key.cuts))} ${plural(key.cuts, 'cut')}, easy to guess`
              : trouble && troubleWords(trouble),
      };
    });
    const ofKind = (kind: Trouble['kind']) =>
      hangings.filter(each => each.trouble?.kind === kind);
    // The worst first: what opens the most, what's easiest, what's oldest.
    const bad = [
      ...ofKind('reused').sort((a, b) => b.logins.length - a.logins.length),
      ...ofKind('weak').sort((a, b) => a.key.cuts - b.key.cuts),
      ...ofKind('old').sort((a, b) => a.key.since.localeCompare(b.key.since)),
    ];
    const byLogin = new Map(
      hangings.flatMap(each => each.logins.map(({ id }) => [id, each] as const))
    );
    return {
      logins,
      keyCount: keys.length,
      bad,
      good: hangings.filter(each => !each.trouble),
      /** Each login to sort out, in the order to do them. */
      toDo: bad.flatMap(each => each.logins),
      hangingOf: (id: string) => byLogin.get(id),
    };
  }, [items, keys, oldAfter]);
}
