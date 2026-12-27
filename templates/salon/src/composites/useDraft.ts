import { useState } from 'react';

/**
 * A form's copy of something the book holds. It follows the book until the
 * first edit, then keeps what was typed, and `changed` says when the book's
 * own copy has moved on since, from another tab or person, so a save that
 * would replace it is no surprise.
 */
export function useDraft<T>(stored: T) {
  const [edit, setEdit] = useState<{ value: T; from: string } | null>(null);
  const now = JSON.stringify(stored);
  return {
    value: edit ? edit.value : stored,
    changed: edit !== null && edit.from !== now,
    set: (value: T) =>
      setEdit(held => ({ value, from: held ? held.from : now })),
    /** Lets go of the edit, once it's saved or given up. */
    clear: () => setEdit(null),
  };
}
