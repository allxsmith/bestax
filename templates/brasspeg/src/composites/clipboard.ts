/**
 * Empties the clipboard after a secret was copied. It belongs to the page and
 * not to the vault's own part of it, so locking the vault doesn't call it off.
 */

let timer: ReturnType<typeof setTimeout> | undefined;
/** Something copied here is still to be emptied. */
let isPending = false;

/** A page without the Clipboard API can copy and can't empty. */
export const canEmpty = () => Boolean(navigator.clipboard?.writeText);

/** Empties it now, or as soon as the page has the focus again. */
export async function emptyNow() {
  if (!isPending) return;
  clearTimeout(timer);
  window.removeEventListener('focus', emptyNow);
  try {
    await navigator.clipboard.writeText('');
    isPending = false;
  } catch {
    // Refused, as it is while another window has the focus.
    window.addEventListener('focus', emptyNow, { once: true });
  }
}

/** Empties it in this many seconds. 0 leaves it, and calls off an earlier one. */
export function emptyIn(seconds: number) {
  clearTimeout(timer);
  window.removeEventListener('focus', emptyNow);
  isPending = seconds > 0 && canEmpty();
  if (isPending) timer = setTimeout(emptyNow, seconds * 1000);
}
