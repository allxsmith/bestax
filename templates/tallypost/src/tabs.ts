// Tells the app's other tabs that the mail changed, so theirs isn't old.

// One channel for the page, since a channel doesn't hear what it sends itself.
const channel = new BroadcastChannel('tallypost-mail');

export const tellTabs = () => channel.postMessage('changed');

/** Runs `then` each time another tab changes the mail. Returns what stops it. */
export function onOtherTab(then: () => void) {
  channel.addEventListener('message', then);
  return () => channel.removeEventListener('message', then);
}
