/** A list of ids this browser keeps, which a visitor's storage may refuse or garble. */
export function kept(key: string) {
  let held: string[] = [];
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved))
      held = saved.filter(one => typeof one === 'string');
  } catch {
    // Storage is blocked or holds something else, so the list starts empty.
  }
  return {
    read: () => held,
    write: (ids: string[]) => {
      held = ids;
      try {
        localStorage.setItem(key, JSON.stringify(ids));
      } catch {
        // Storage is blocked, so the list lasts as long as the page.
      }
    },
  };
}

/** The list with an id in it, or without it. */
export const withId = (ids: string[], id: string, isIn: boolean) =>
  isIn ? [...new Set([...ids, id])] : ids.filter(one => one !== id);
