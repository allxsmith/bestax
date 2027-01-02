// The plan being tried out. It's kept in the address, so a reload, Back and a
// shared link all open it again, and it changes nothing until it's kept.
import { useEffect, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router';
import { CHOICE_NAMES, changesOf, RANGES, type Choices } from '../plan';

type Changes = Partial<Choices>;
const NAMES = Object.keys(CHOICE_NAMES) as (keyof Choices)[];

/** What an address holds, without anything that couldn't come from a slider. */
const read = (params: URLSearchParams): Changes =>
  Object.fromEntries(
    NAMES.flatMap(name => {
      const text = params.get(name);
      const amount = Number(text);
      const { min, max, step } = RANGES[name];
      const fits =
        text !== null &&
        text.trim() !== '' &&
        amount >= min &&
        amount <= max &&
        (name !== 'stopAt' || amount % step === 0);
      return fits ? [[name, amount]] : [];
    })
  );
const write = (changes: Changes) =>
  new URLSearchParams(
    NAMES.flatMap(name =>
      changes[name] === undefined ? [] : [[name, String(changes[name])]]
    )
  );

/** The address that opens these choices beside the plan. */
export const whatIfAddress = (plan: Choices, choices: Partial<Choices>) => {
  const other = { ...plan, ...choices };
  const query = write(
    Object.fromEntries(changesOf(plan, other).map(name => [name, other[name]]))
  ).toString();
  return `/what-if${query ? `?${query}` : ''}`;
};

/** How long a slider rests before the address takes what it says. */
const REST = 350;

export function useDraft(plan: Choices) {
  const { key, state } = useLocation();
  const type = useNavigationType();
  const [params, setParams] = useSearchParams();
  const [held, setHeld] = useState(() => read(params));
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    // Back, Forward or a link: the address says what's tried.
    if (type === 'POP' || (state as { own?: boolean } | null)?.own !== true)
      setHeld(read(params));
  }
  const wanted = write(held).toString();
  const isSettled = wanted === write(read(params)).toString();
  // The address waits for the slider to rest: a browser refuses a page that
  // changes it at every step of a drag.
  useEffect(() => {
    if (isSettled) return;
    const timer = window.setTimeout(
      () =>
        setParams(wanted, {
          replace: true,
          preventScrollReset: true,
          state: { own: true },
        }),
      REST
    );
    return () => window.clearTimeout(timer);
  }, [isSettled, wanted, setParams]);
  const change = (name: keyof Choices, amount: number) =>
    setHeld(before => {
      const { [name]: _, ...rest } = before;
      return amount === plan[name] ? rest : { ...rest, [name]: amount };
    });
  return {
    draft: { ...plan, ...held },
    change,
    putBack: () => setHeld({}),
    /** What the address holds, once the sliders rest. */
    settled: isSettled ? wanted : undefined,
  };
}
