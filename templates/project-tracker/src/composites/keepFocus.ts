import { focusIfLost } from '../blocks/lost-focus';

/**
 * Waits for a change that may take away the button or the row it came from,
 * and then hands the focus to the heading of the card that was around it. In
 * a book's popover that's the next button there.
 */
export async function keepFocus(
  from: Element | null,
  change: Promise<boolean>
) {
  const around = from?.closest('[role="dialog"], .slab, .wall, main');
  const went = await change;
  requestAnimationFrame(() => {
    const main = document.getElementById('main');
    const near = around?.isConnected ? around : main;
    const place =
      near?.querySelector<HTMLElement>(
        near.matches('[role="dialog"]') ? 'a, button' : 'h1, h2'
      ) ?? main;
    if (!place) return;
    if (place.matches('h1, h2')) place.tabIndex = -1;
    focusIfLost(place);
  });
  return went;
}
