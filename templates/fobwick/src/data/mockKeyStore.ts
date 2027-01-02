/**
 * Five leaked keys at Skelderby Ferries, all made up. Nothing here is shaped
 * like a key, and the one address is from a range kept for examples.
 */
import { NOW } from '../blocks/skelderby-world';
import type { Key, KeyStore } from '../keyStore.ts';

const KEYS: Key[] = [
  {
    id: 'refund',
    name: 'Refund key',
    word: 'heron',
    story: 'The refund key was left in an old script.',
    finding: 'F-121',
    opens: 'Sends refunds, up to $10,000 a day',
    made: '2024-02-08',
    team: 'payments',
    owner: 'Idrissa Fenwright',
    where: 'In a script from 2024',
    place: 'old-refund-run, line 12',
    had: 14,
    uses: [
      {
        id: 'page',
        name: 'Refund page',
        lastUsed: '2027-04-12T08:52Z',
        often: { times: 38, every: 'day' },
        effects: [
          { name: 'Money back on the site', who: 'Customers' },
          { name: 'The help desk’s refund button', who: 'Help desk' },
        ],
      },
      {
        id: 'canceled',
        name: 'Canceled-sailing run',
        lastUsed: '2027-04-11T15:40Z',
        often: 'After a cancellation',
        effects: [{ name: 'Refunds for a whole boat', who: 'Customers' }],
      },
    ],
  },
  {
    id: 'backup',
    name: 'Backup key',
    word: 'anvil',
    story: 'The backup key has never been changed.',
    finding: 'F-129',
    opens: 'Reads every backup',
    made: '2023-04-19',
    team: 'platform',
    owner: 'Benedikt Rowe',
    where: 'Shared by hand since 2023',
    had: 9,
    uses: [
      {
        id: 'nightly',
        name: 'Nightly backup',
        lastUsed: '2027-04-12T02:00Z',
        often: { times: 1, every: 'night' },
        effects: [
          {
            name: 'Tonight’s copy of everything',
            who: 'Nobody, until it’s needed',
          },
        ],
      },
      {
        id: 'unknown',
        name: 'Something at 198.51.100.40',
        lastUsed: '2027-03-30T18:12Z',
        often: { times: 2, every: '90 days' },
        effects: [],
        isUnknown: true,
      },
    ],
  },
  {
    id: 'ship',
    name: 'Shipping key',
    word: 'barley',
    story: 'The shipping key was printed in build output.',
    finding: 'F-137',
    opens: 'Puts new versions on every site',
    made: '2026-09-02',
    team: 'platform',
    owner: 'Benedikt Rowe',
    where: 'Printed in build output',
    place: 'Build 4,417, step 6',
    had: 62,
    uses: [
      {
        id: 'last-step',
        name: 'Build server’s last step',
        lastUsed: '2027-04-09T16:18Z',
        often: { times: 6, every: 'day' },
        effects: [
          { name: 'New versions of every site', who: 'Every team' },
          { name: 'Urgent fixes', who: 'Every team' },
        ],
      },
    ],
  },
  {
    id: 'times',
    name: 'Timetable key',
    word: 'quill',
    story: 'The timetable key was printed in build output.',
    finding: 'F-137',
    opens: 'Changes sailing times',
    made: '2025-11-20',
    team: 'booking',
    owner: 'Marguerite Vosper',
    where: 'Printed in build output',
    place: 'Build 4,417, step 3',
    had: 62,
    uses: [
      {
        id: 'upload',
        name: 'Timetable upload',
        lastUsed: '2027-04-12T05:00Z',
        often: { times: 1, every: 'day' },
        effects: [
          { name: 'Tomorrow’s sailing times', who: 'Customers' },
          { name: 'Times on the port screens', who: 'Harbor staff' },
        ],
      },
      {
        id: 'winter',
        name: 'Winter timetable script',
        lastUsed: '2027-03-01T09:00Z',
        often: 'Not since winter ended',
        effects: [],
      },
    ],
  },
  {
    id: 'texts',
    name: 'Message key',
    word: 'tansy',
    story: 'The message key was printed in build output.',
    finding: 'F-137',
    opens: 'Sends texts and email as Skelderby',
    made: '2026-01-14',
    team: 'booking',
    owner: 'Marguerite Vosper',
    where: 'Printed in build output',
    place: 'Build 4,409, step 3',
    had: 62,
    uses: [
      {
        id: 'reminders',
        name: 'Trip reminders',
        lastUsed: '2027-04-12T08:30Z',
        often: { times: 410, every: 'day' },
        effects: [{ name: 'Boarding texts', who: 'Customers' }],
      },
      {
        id: 'resets',
        name: 'Password resets',
        lastUsed: '2027-04-12T08:58Z',
        often: { times: 26, every: 'day' },
        effects: [{ name: 'Getting back into an account', who: 'Customers' }],
      },
      {
        id: 'rota',
        name: 'Rota changes',
        lastUsed: '2027-04-11T19:20Z',
        often: { times: 9, every: 'day' },
        effects: [{ name: 'Texts about a changed shift', who: 'Crew' }],
      },
    ],
  },
];

const STEPS = 'fobwick-steps';

/** What this browser kept, which a visitor's storage may refuse or garble. */
function readSteps(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STEPS) ?? '{}');
    if (saved && typeof saved === 'object')
      return Object.fromEntries(
        Object.entries(saved).filter(([, steps]) => Number.isInteger(steps))
      ) as Record<string, number>;
  } catch {
    // Storage is blocked or holds something else, so no step is done.
  }
  return {};
}

let steps = readSteps();

/** `down` under this key in the browser's storage shows how the app copes. */
const MOOD = 'fobwick-store';

/** Answers as a key store over a network would, or not at all. */
async function answer<T>(give: () => T): Promise<T> {
  let isDown = false;
  try {
    isDown = localStorage.getItem(MOOD) === 'down';
  } catch {
    // Storage is blocked, so it's up.
  }
  if (isDown) throw new Error('The key store is down');
  return give();
}

/** The steps you've done stay in this browser. Nothing is ever turned off. */
export const mockKeyStore: KeyStore = {
  now: () => NOW,
  keys: () => answer(() => KEYS),
  done: () => answer(() => steps),
  setDone: (key, done) =>
    answer(() => {
      steps = { ...steps, [key]: done };
      try {
        localStorage.setItem(STEPS, JSON.stringify(steps));
      } catch {
        // Storage is blocked, so it lasts as long as the page.
      }
    }),
};
