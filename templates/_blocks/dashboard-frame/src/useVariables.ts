// A dashboard's variables, kept in the page's address, so a link opens on
// the same host as the page it was copied from.
import { useSearchParams } from 'react-router';

export interface Variables<Name extends string> {
  values: Record<Name, string>;
  /** Sets one variable, and any others that go with it, such as a host with its environment. */
  set: (change: Partial<Record<Name, string>>) => void;
}

/**
 * The variables named in `defaults`, read from the query. One at its default
 * stays out of the address. What the address holds can be anything, so check
 * a value against its options before using it.
 */
export function useVariables<Name extends string>(
  defaults: Record<Name, string>
): Variables<Name> {
  const [params, setParams] = useSearchParams();
  const names = Object.keys(defaults) as Name[];
  const values = Object.fromEntries(
    names.map(name => [name, params.get(name) ?? defaults[name]])
  ) as Record<Name, string>;
  return {
    values,
    set: change =>
      setParams(
        current => {
          const next = new URLSearchParams(current);
          for (const name of names) {
            const value = change[name];
            if (value === undefined) continue;
            if (value === defaults[name]) next.delete(name);
            else next.set(name, value);
          }
          return next;
        },
        { replace: true, preventScrollReset: true }
      ),
  };
}
