// What stands behind a visitor in a call, kept in their browser: a color, or
// nothing for their room.
const nameFor = (userId: string) => `humbrook:backdrop:${userId}`;

export function savedBackdrop(userId: string): string | undefined {
  try {
    const color = localStorage.getItem(nameFor(userId));
    return color && /^#[\da-f]{6}$/i.test(color) ? color : undefined;
  } catch {
    // Storage is blocked, so it's their room.
    return undefined;
  }
}

export function saveBackdrop(userId: string, color: string | undefined) {
  try {
    if (color) localStorage.setItem(nameFor(userId), color);
    else localStorage.removeItem(nameFor(userId));
  } catch {
    // Storage is blocked, so it lasts as long as the page.
  }
}
