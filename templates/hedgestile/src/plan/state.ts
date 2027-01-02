// What a visitor changes: the versions of the plan, which one is in use, what
// they all share and the budget's limits. It's kept in this browser, and
// nothing is sent anywhere. Results are never kept, only worked out again.
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import {
  FIRST_GIVENS,
  FIRST_VERSIONS,
  LINES,
  RANGES,
  type Choices,
  type Givens,
  type Version,
} from './figures';
import type { Limits } from './write';

/** To keep the plan on a server instead, load and save it here. */
const KEY = 'hedgestile-plan';
export const MOST_VERSIONS = 9;
export const LIMIT_RANGE = { min: 0, max: 9_999, step: 10 };

export interface State {
  versions: readonly Version[];
  inUse: string;
  givens: Givens;
  limits: Limits;
}

const FIRST: State = {
  versions: FIRST_VERSIONS,
  inUse: FIRST_VERSIONS[0]!.id,
  givens: FIRST_GIVENS,
  limits: Object.fromEntries(LINES.map(({ id, limit }) => [id, limit])),
};

const within = (name: keyof typeof RANGES) =>
  z.number().min(RANGES[name].min).max(RANGES[name].max);
const wholeWithin = (name: keyof typeof RANGES) => within(name).int();

/** What's read back has to fit, since anything could have been written there. */
const schema = z
  .object({
    versions: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(1).max(40),
          choices: z.object({
            save: within('save'),
            stopAt: wholeWithin('stopAt'),
            spend: within('spend'),
            house: within('house'),
            college: within('college'),
            returns: within('returns'),
          }),
        })
      )
      .min(1)
      .max(MOST_VERSIONS),
    inUse: z.string(),
    givens: z.object({
      deposit: within('deposit'),
      tuition: within('tuition'),
      extra: within('extra'),
      dearestFirst: z.boolean(),
      swing: within('swing'),
      calmReturns: within('calmReturns'),
      calmSwing: within('calmSwing'),
      pension: within('pension'),
      pensionAt: wholeWithin('pensionAt'),
      lastTo: wholeWithin('lastTo'),
    }),
    limits: z.object(
      Object.fromEntries(
        LINES.map(({ id }) => [
          id,
          z.number().min(LIMIT_RANGE.min).max(LIMIT_RANGE.max),
        ])
      )
    ),
  })
  .refine(({ versions, inUse }) => versions.some(({ id }) => id === inUse));

/** What was kept, or the plan the demo opens with when none of it can be read. */
export function readState(text: string | null): State {
  if (!text) return FIRST;
  try {
    return schema.parse(JSON.parse(text)) as State;
  } catch {
    return FIRST;
  }
}

const load = () => {
  try {
    return readState(window.localStorage.getItem(KEY));
  } catch {
    // Storage is blocked, so a change lasts until the page closes.
    return FIRST;
  }
};

let state: State | undefined;
const listeners = new Set<() => void>();
const now = () => (state ??= load());
const tell = () => listeners.forEach(listener => listener());

function change(next: State) {
  state = next;
  try {
    if (next === FIRST) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // As above.
  }
  tell();
}

/** Another tab's change shows in this one. */
const onStorage = (event: StorageEvent) => {
  if (event.key !== null && event.key !== KEY) return;
  state = undefined;
  tell();
};
// Always on, since a page that shows none of the plan still holds it for the
// next one.
window.addEventListener('storage', onStorage);
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The plan in use, with everything around it. */
export function usePlan() {
  const held = useSyncExternalStore(subscribe, now);
  const plan = held.versions.find(({ id }) => id === held.inUse)!.choices;
  return { ...held, plan, isChanged: held !== FIRST };
}

/** Changes the version in use. */
export const choose = (choices: Partial<Choices>) => {
  const { versions, inUse, ...rest } = now();
  change({
    ...rest,
    inUse,
    versions: versions.map(version =>
      version.id === inUse
        ? { ...version, choices: { ...version.choices, ...choices } }
        : version
    ),
  });
};
export const give = (givens: Partial<Givens>) =>
  change({ ...now(), givens: { ...now().givens, ...givens } });
export const setLimits = (limits: Limits) => change({ ...now(), limits });

export const keepVersion = (name: string, choices: Choices) => {
  // Never an id that another had before it was removed, since another tab could
  // still be asking about that one.
  const id = `kept-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  change({ ...now(), versions: [...now().versions, { id, name, choices }] });
};
export const putInUse = (id: string) => change({ ...now(), inUse: id });
/** The one in use stays, since every page reads it. */
export const removeVersion = (id: string) => {
  if (id === now().inUse) return;
  change({
    ...now(),
    versions: now().versions.filter(version => version.id !== id),
  });
};
/** Everything as the demo opened with it. */
export const startOver = () => change(FIRST);
