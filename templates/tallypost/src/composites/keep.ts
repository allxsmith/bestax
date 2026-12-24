// Small things the browser keeps for one visitor, or not at all when its
// storage is off.
export function readKept<T>(key: string, fallback: T): T {
  try {
    const kept = localStorage.getItem(`tallypost-${key}`);
    return kept === null ? fallback : (JSON.parse(kept) as T);
  } catch {
    return fallback;
  }
}

export function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(`tallypost-${key}`, JSON.stringify(value));
  } catch {
    // Kept until the page is loaded again.
  }
}
