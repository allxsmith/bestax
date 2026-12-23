// "My schedule": the talks a visitor bookmarked, kept in this browser by the
// saved-items block's store, so every bookmark on every page stays in step.
import { createBrowserStore, useSaved as useStore } from './blocks/saved-items';

/** What a first visit starts with, so the schedule shows a saved session. */
const STARTING = [
  'the-web-we-keep',
  'tokens-all-the-way-down',
  'dark-mode-is-a-design-system',
];

const schedule = createBrowserStore('glasspier-schedule', STARTING);

export const toggleSaved = schedule.toggle;

/** The saved talks' ids. */
export const useSaved = () => useStore(schedule).ids;
