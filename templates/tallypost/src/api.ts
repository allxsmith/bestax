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

/** Every change to the mail goes through here, so other tabs hear of each. */
async function post<T>(url: string, body?: unknown) {
  const answer = await ask<T>(url, body);
  tellTabs();
  return answer;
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
  all: () => get<Mail>(path()),
  change: (ids: string[], change: Change) =>
    post<{ undo: string }>(path('change'), { ids, change }),
  undo: (undo: string) => post<{ ok: true }>(path('undo'), { undo }),
  /** Looks for new mail, which the rules sort as it comes in. */
  check: () => post<{ came: string[] }>(path('check')),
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
    post<{ conversation: string }>(path('drafts', id, 'send'), {
      then,
      offline: !navigator.onLine,
    }),
  save: <Name extends keyof Lists>(list: Name, item: Lists[Name]) =>
    post<{ ok: true }>(path('lists', list), item),
  drop: (list: keyof Lists, id: string) =>
    post<{ ok: true }>(path('lists', list, 'delete'), { id }),
  /** Puts a list in the order of these ids. */
  order: (list: keyof Lists, ids: string[]) =>
    post<{ ok: true }>(path('lists', list, 'order'), { ids }),
  /** Sets when you're away, or with null, that you're back. */
  away: (time: TimeAway | null) => post<{ ok: true }>(path('away'), { time }),
  reset: () => post<{ ok: true }>(path('reset')),
};

/** An address with a name, an @ and a domain with a dot in it. */
export const isAddress = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
