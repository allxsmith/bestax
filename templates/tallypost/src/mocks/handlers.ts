// Tallypost's mock API: the team's mail, answered in the browser beside the
// auth kit's handlers. "Sending" puts a message in its conversation and
// nothing more, so no email goes anywhere. A real backend answers the same
// paths, and checks the session on each, which this mock leaves to the
// routes' guards.
import { http, HttpResponse } from 'msw/http';
import { isAddress, type Change, type DraftFields, type Lists } from '../api';
import {
  STATUSES,
  TEAM,
  type Conversation,
  type Mail,
  type PersonId,
  type Status,
} from '../data/seed';
import { timeAway, type TimeAway } from '../away';
import { fits } from '../rules';
import { clock, momentName } from '../dates';
import { changeMail, resetMail } from './store';

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (message: string, status = 400) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const newId = () => crypto.randomUUID().slice(0, 8);
const nameOf = (who: PersonId) => (who === 'me' ? 'You' : TEAM[who].name);

function happen(mail: Mail, one: Conversation, text: string) {
  one.happened.push({ id: newId(), at: clock(mail.started), text });
}

const STATUS_WORDS: Record<Status, string> = {
  open: 'Opened again',
  waiting: 'Marked waiting',
  done: 'Marked done',
};

/** One change to one conversation, with the line it adds to its history. */
function apply(mail: Mail, one: Conversation, change: Change) {
  if (change.status && change.status !== one.status) {
    one.status = change.status;
    happen(mail, one, STATUS_WORDS[change.status]);
  }
  // Any choice of status ends a snooze, and only a snooze starts one.
  if (change.status) one.until = change.until ?? undefined;
  if (change.who !== undefined && (change.who ?? undefined) !== one.who) {
    one.who = change.who ?? undefined;
    happen(
      mail,
      one,
      !one.who
        ? 'Given back to the team'
        : one.who === 'me'
          ? 'You took this'
          : `Assigned to ${nameOf(one.who)}`
    );
  }
  if (change.unread !== undefined) one.unread = change.unread;
  if (change.deleted !== undefined) one.deleted = change.deleted;
  const { addLabel, dropLabel } = change;
  if (addLabel && !one.labels.includes(addLabel)) one.labels.push(addLabel);
  if (dropLabel) one.labels = one.labels.filter(l => l !== dropLabel);
}

/** What a change is about to change, and nothing else about it. */
interface Before {
  id: string;
  fields: Partial<Conversation>;
  label?: { id: string; had: boolean };
}
function beforeOf(one: Conversation, change: Change): Before {
  const label = change.addLabel ?? change.dropLabel;
  return {
    id: one.id,
    fields: {
      ...(change.status && { status: one.status, until: one.until }),
      ...(change.who !== undefined && { who: one.who }),
      ...(change.unread !== undefined && { unread: one.unread }),
      ...(change.deleted !== undefined && { deleted: one.deleted }),
    },
    label: label ? { id: label, had: one.labels.includes(label) } : undefined,
  };
}
/** What the last changes changed, so an undo can put it back. */
const changed = new Map<string, Before[]>();

const LISTS: (keyof Lists)[] = ['labels', 'rules', 'replies', 'searches'];
const listOf = (mail: Mail, name: string) =>
  LISTS.includes(name as keyof Lists)
    ? (mail[name as keyof Lists] as { id: string; name: string }[])
    : undefined;

export const mailHandlers = [
  http.get('/api/mail', async () =>
    json(
      await changeMail(mail => {
        // A snooze that's over brings its conversation back, as new.
        const now = clock(mail.started);
        for (const one of mail.conversations) {
          if (!one.until || one.until > now) continue;
          one.status = 'open';
          one.until = undefined;
          one.unread = true;
          happen(mail, one, 'Back from its snooze');
        }
        return mail;
      })
    )
  ),

  http.post('/api/mail/reset', async () => {
    await resetMail();
    changed.clear();
    return json({ ok: true });
  }),

  http.post('/api/mail/change', async ({ request }) => {
    const { ids = [], change } = await body<{ ids: string[]; change: Change }>(
      request
    );
    if (!change || (change.status && !STATUSES.includes(change.status)))
      return fail('That isn’t a change we know.');
    const undo = newId();
    const before = await changeMail(mail => {
      const those = mail.conversations.filter(one => ids.includes(one.id));
      const kept = those.map(one => beforeOf(one, change));
      for (const one of those) apply(mail, one, change);
      return kept;
    });
    if (!before.length) return fail('That conversation is gone.', 404);
    changed.set(undo, before);
    return json({ undo });
  }),

  http.post('/api/mail/undo', async ({ request }) => {
    const { undo } = await body<{ undo: string }>(request);
    const before = undo ? changed.get(undo) : undefined;
    if (!before) return fail('There’s nothing left to undo.', 404);
    await changeMail(mail => {
      for (const { id, fields, label } of before) {
        const one = mail.conversations.find(c => c.id === id);
        if (!one) continue;
        Object.assign(one, fields);
        if (label) {
          one.labels = one.labels.filter(l => l !== label.id);
          // Unless the label itself has gone since.
          if (label.had && mail.labels.some(l => l.id === label.id))
            one.labels.push(label.id);
        }
        happen(mail, one, 'Undone');
      }
    });
    changed.delete(undo!);
    return json({ ok: true });
  }),

  http.post('/api/mail/check', async () => {
    const came = await changeMail(mail => {
      const next = mail.coming.shift();
      if (!next) return [];
      const at = clock(mail.started);
      next.messages[0]!.at = at;
      next.happened = [{ id: newId(), at, text: 'Came in by email' }];
      let isSettled = false;
      for (const rule of mail.rules) {
        if (!rule.on || !fits(rule, next)) continue;
        if (rule.label && !next.labels.includes(rule.label))
          next.labels.push(rule.label);
        if (rule.done) next.status = 'done';
        happen(mail, next, `The rule “${rule.name}” sorted this`);
        // The first rule that says who is the one that counts, so while that
        // person is away it's left for the team, and not for a later rule.
        if (!rule.who || isSettled) continue;
        isSettled = true;
        const gone = timeAway(mail, rule.who, at);
        if (gone?.isNow)
          happen(
            mail,
            next,
            `Left for the team: ${rule.who === 'me' ? 'you’re' : `${nameOf(rule.who)} is`} away until ${momentName(gone.to)}`
          );
        else next.who = rule.who;
      }
      mail.conversations.unshift(next);
      return [next.id];
    });
    return json({ came });
  }),

  http.post('/api/mail/away', async ({ request }) => {
    const { time } = await body<{ time: TimeAway | null }>(request);
    const problem = await changeMail(mail => {
      if (time && time.to <= time.from) return 'It ends before it starts.';
      if (time && time.to <= clock(mail.started)) return 'That’s already over.';
      mail.away = { ...mail.away, me: time ?? undefined };
      return undefined;
    });
    return problem ? fail(problem) : json({ ok: true });
  }),

  http.post('/api/mail/notes', async ({ request }) => {
    const { conversation, text } = await body<{
      conversation: string;
      text: string;
    }>(request);
    if (!text?.trim()) return fail('Write a few words first.');
    const found = await changeMail(mail => {
      const one = mail.conversations.find(c => c.id === conversation);
      one?.notes.push({
        id: newId(),
        by: 'me',
        at: clock(mail.started),
        text: text.trim(),
      });
      return Boolean(one);
    });
    return found ? json({ ok: true }) : fail('That conversation is gone.', 404);
  }),

  http.post<{ id: string }>(
    '/api/mail/drafts/:id',
    async ({ params, request }) => {
      const {
        conversation,
        to = [],
        cc = [],
        subject = '',
        text = '',
        files = [],
      } = await body<DraftFields>(request);
      const savedAt = await changeMail(mail => {
        const at = clock(mail.started);
        const kept = mail.drafts.find(d => d.id === params.id);
        const draft = {
          id: params.id,
          conversation,
          to,
          cc,
          subject,
          text,
          files,
          savedAt: at,
        };
        // A changed draft hasn't failed: it hasn't been sent as it is now.
        if (kept) Object.assign(kept, draft, { failed: undefined });
        else mail.drafts.unshift(draft);
        return at;
      });
      return json({ savedAt });
    }
  ),

  http.post<{ id: string }>(
    '/api/mail/drafts/:id/delete',
    async ({ params }) => {
      await changeMail(mail => {
        mail.drafts = mail.drafts.filter(d => d.id !== params.id);
      });
      return json({ ok: true });
    }
  ),

  http.post<{ id: string }>(
    '/api/mail/drafts/:id/send',
    async ({ params, request }) => {
      const { then, offline } = await body<{
        then: Status;
        offline: boolean;
      }>(request);
      const result = await changeMail(mail => {
        const draft = mail.drafts.find(d => d.id === params.id);
        if (!draft) return { problem: 'That draft is gone.' };
        if (offline) {
          draft.failed = 'You’re offline.';
          return { problem: draft.failed };
        }
        const everyone = [...draft.to, ...draft.cc];
        if (!draft.to.length || !everyone.every(isAddress))
          return { problem: 'Check who it goes to.' };
        if (!draft.text.trim()) return { problem: 'Write a few words first.' };
        const at = clock(mail.started);
        const message = {
          id: newId(),
          from: 'me' as const,
          to: draft.to,
          cc: draft.cc.length ? draft.cc : undefined,
          at,
          text: draft.text.trim().split(/\n\s*\n/),
          files: draft.files.length ? draft.files : undefined,
        };
        let one = mail.conversations.find(
          c => c.id === draft.conversation && !c.deleted
        );
        if (one) one.messages.push(message);
        else {
          const known = mail.conversations.find(
            c => c.person.email === draft.to[0]
          )?.person;
          one = {
            id: newId(),
            person: known ?? {
              name: draft.to[0]!,
              email: draft.to[0]!,
              facts: [],
            },
            subject: draft.subject.trim() || 'No subject',
            labels: [],
            status: 'waiting',
            who: 'me',
            unread: false,
            messages: [message],
            notes: [],
            happened: [{ id: newId(), at, text: 'You wrote first' }],
          };
          mail.conversations.unshift(one);
        }
        if (then) apply(mail, one, { status: then });
        mail.drafts = mail.drafts.filter(d => d !== draft);
        return { conversation: one.id };
      });
      if ('problem' in result)
        return fail(result.problem ?? '', offline ? 503 : 400);
      return json(result);
    }
  ),

  http.post<{ list: string }>(
    '/api/mail/lists/:list',
    async ({ params, request }) => {
      const item = await body<{ id: string; name: string }>(request);
      const { id, name } = item;
      if (!id || !name?.trim()) return fail('Give it a name.');
      const problem = await changeMail(mail => {
        const list = listOf(mail, params.list);
        if (!list) return 'There’s no such list.';
        const same = (one: { id: string; name: string }) =>
          one.id !== id && one.name.toLowerCase() === name.trim().toLowerCase();
        if (list.some(same)) return `There’s already one named ${name.trim()}.`;
        const next = { ...item, id, name: name.trim() };
        const at = list.findIndex(one => one.id === id);
        if (at < 0) list.push(next);
        else list[at] = next;
        return undefined;
      });
      return problem ? fail(problem) : json({ ok: true });
    }
  ),

  http.post<{ list: string }>(
    '/api/mail/lists/:list/delete',
    async ({ params, request }) => {
      const { id } = await body<{ id: string }>(request);
      await changeMail(mail => {
        const list = listOf(mail, params.list);
        const at = list?.findIndex(one => one.id === id) ?? -1;
        if (at < 0) return;
        list!.splice(at, 1);
        // The mail stays, and so does a rule that added the label.
        if (params.list !== 'labels') return;
        for (const one of mail.conversations)
          one.labels = one.labels.filter(l => l !== id);
        for (const rule of mail.rules)
          if (rule.label === id) rule.label = undefined;
      });
      return json({ ok: true });
    }
  ),

  http.post<{ list: string }>(
    '/api/mail/lists/:list/order',
    async ({ params, request }) => {
      const { ids = [] } = await body<{ ids: string[] }>(request);
      await changeMail(mail => {
        const place = (one: { id: string }) => {
          const at = ids.indexOf(one.id);
          return at < 0 ? ids.length : at;
        };
        listOf(mail, params.list)?.sort((a, b) => place(a) - place(b));
      });
      return json({ ok: true });
    }
  ),
];
