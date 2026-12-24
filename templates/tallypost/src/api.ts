// Tallypost's API, as the pages call it: plain fetches through the auth kit's
// client, which the mock answers in the browser (src/mocks/) until a real
// backend does. Nothing here, or behind it, sends an email anywhere.
import { get, post as ask } from './blocks/auth-kit';
import type { TimeAway } from './away';
import type {
  Attachment,
  Label,
  Mail,
  PersonId,
  Rule,
  SavedReply,
  SavedSearch,
  Status,
} from './data/seed';
import { tellTabs } from './tabs';

const path = (...parts: string[]) =>
  ['/api/mail', ...parts.map(encodeURIComponent)].join('/');

/**
 * Every change to the mail goes through here, so other tabs hear of each. A
 * call that failed is told too, since a draft that didn't go out says why.
 */
async function post<T>(url: string, body?: unknown) {
  try {
    return await ask<T>(url, body);
  } finally {
    tellTabs();
  }
}

/** How many calls this tab has made that can move a conversation. */
let moves = 0;
/** Settles once every one of those has been answered. */
let moving: Promise<unknown> = Promise.resolve();

/** The same, for a change that can take a conversation out of a list. */
function move<T>(url: string, body?: unknown) {
  moves += 1;
  const answer = post<T>(url, body);
  moving = Promise.allSettled([moving, answer]);
  return answer;
}

/**
 * The mail as this tab loaded it. A conversation that's gone from a list while
 * `moves` stood still was taken out of it in another tab.
 */
export interface LoadedMail extends Mail {
  moves: number;
}

/** What may change on a conversation, and what an undo puts back. */
export interface Change {
  status?: Status;
  /** null for nobody. */
  who?: PersonId | null;
  unread?: boolean;
  until?: string | null;
  deleted?: boolean;
  addLabel?: string;
  dropLabel?: string;
}

export interface DraftFields {
  conversation?: string;
  to: string[];
  cc: string[];
  subject: string;
  text: string;
  files: Attachment[];
}

/** The team's shared lists: the settings pages', and the saved searches. */
export interface Lists {
  labels: Label;
  rules: Rule;
  replies: SavedReply;
  searches: SavedSearch;
}

export const mailApi = {
  all: async (): Promise<LoadedMail> => {
    // The count and the mail have to agree, so a call that's on its way lands
    // first, and one made meanwhile loads the mail again.
    for (;;) {
      await moving;
      const counted = moves;
      const mail = await get<Mail>(path());
      if (counted === moves) return { ...mail, moves };
    }
  },
  change: (ids: string[], change: Change) =>
    // Reading one leaves it where it is.
    (Object.keys(change).every(part => part === 'unread') ? post : move)<{
      undo: string;
    }>(path('change'), { ids, change }),
  undo: (undo: string) => move<{ ok: true }>(path('undo'), { undo }),
  /** Looks for new mail, which the rules sort as it comes in. */
  check: () => move<{ came: string[] }>(path('check')),
  addNote: (conversation: string, text: string) =>
    post<{ ok: true }>(path('notes'), { conversation, text }),
  saveDraft: (id: string, draft: DraftFields) =>
    post<{ savedAt: string }>(path('drafts', id), draft),
  dropDraft: (id: string) => post<{ ok: true }>(path('drafts', id, 'delete')),
  /**
   * Hands a draft over to go out. Offline, it fails, and the draft stays with
   * a line that says so.
   */
  send: (id: string, then?: Status) =>
    move<{ conversation: string }>(path('drafts', id, 'send'), {
      then,
      offline: !navigator.onLine,
    }),
  save: <Name extends keyof Lists>(list: Name, item: Lists[Name]) =>
    post<{ ok: true }>(path('lists', list), item),
  drop: (list: keyof Lists, id: string) =>
    move<{ ok: true }>(path('lists', list, 'delete'), { id }),
  /** Puts a list in the order of these ids. */
  order: (list: keyof Lists, ids: string[]) =>
    post<{ ok: true }>(path('lists', list, 'order'), { ids }),
  /** Sets when you're away, or with null, that you're back. */
  away: (time: TimeAway | null) => post<{ ok: true }>(path('away'), { time }),
  reset: () => move<{ ok: true }>(path('reset')),
};

/** An address with a name, an @ and a domain with a dot in it. */
export const isAddress = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
