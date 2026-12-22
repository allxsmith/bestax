// What a shopper asked to hear about, and what they looked at last, both kept
// in this browser.
import { createKept } from './list';

const texts = (held: unknown) =>
  Array.isArray(held)
    ? held.filter((each): each is string => typeof each === 'string')
    : [];

/** The sizes someone waits for, each a `lineId` and an email: `id:color:size email`. */
export const alerts = createKept<string[]>('hemlark-alerts', texts);

/** The pieces looked at, the newest first, by id. */
export const lookedAt = createKept<string[]>('hemlark-looked-at', texts);

const KEPT = 9;

export const lookAt = (id: string) =>
  lookedAt.set(
    [id, ...lookedAt.get().filter(each => each !== id)].slice(0, KEPT)
  );
