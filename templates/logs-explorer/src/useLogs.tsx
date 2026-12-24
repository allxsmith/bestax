// What the page is on: an environment, a query and how many lines to list,
// from the page's variables, with the range's lines and the ones that match.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import type { AlertRule } from './blocks/dashboard-panels';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { alertRules, linesBetween, type Line } from './data/lines.ts';
import { ENVIRONMENTS, type Environment } from './data/patterns.ts';
import { matcher, parse, write, type Term } from './data/query.ts';

export const LIMITS = ['50', '100', '200'];

interface LogsState {
  environment: Environment;
  query: string;
  terms: Term[];
  /** Replaces the query, from its text or its terms. */
  search: (query: string | readonly Term[]) => void;
  limit: number;
  set: ReturnType<
    typeof useVariables<'environment' | 'query' | 'limit'>
  >['set'];
  /** The range's lines, and those the query matches, oldest first. */
  lines: Line[];
  matches: Line[];
  rules: AlertRule[];
  moments: Moments;
}

const LogsContext = createContext<LogsState | null>(null);

export function useLogs(): LogsState {
  const state = useContext(LogsContext);
  if (!state) throw new Error('useLogs needs a LogsProvider around it.');
  return state;
}

export function LogsProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    environment: ENVIRONMENTS[0].id as string,
    query: 'service:checkout-api and level:error,warn',
    limit: LIMITS[0],
  });
  const moments = useMoments(61);
  // The address can hold anything, so a choice there isn't falls back to
  // the first there is.
  const environment =
    ENVIRONMENTS.find(({ id }) => id === values.environment) ?? ENVIRONMENTS[0];
  const limit = Number(
    LIMITS.includes(values.limit) ? values.limit : LIMITS[0]
  );
  const { lines, rules } = useMemo(() => {
    const { times } = moments;
    const at = times[times.length - 1];
    return {
      lines: linesBetween(environment, times[0], at),
      rules: alertRules(environment, at),
    };
  }, [environment, moments]);
  const terms = useMemo(() => parse(values.query), [values.query]);
  const matches = useMemo(() => lines.filter(matcher(terms)), [lines, terms]);
  const state: LogsState = {
    environment,
    query: values.query,
    terms,
    search: next =>
      set({ query: typeof next === 'string' ? next : write(next) }),
    limit,
    set,
    lines,
    matches,
    rules,
    moments,
  };
  return <LogsContext.Provider value={state}>{children}</LogsContext.Provider>;
}
