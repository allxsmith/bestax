import { http, HttpResponse } from 'msw/http';
import type { Role } from '../../api/auth.ts';
import { authConfig } from '../../config.ts';
import { db, holdKey, type EmailHold } from '../db.ts';
import {
  body,
  clearCookie,
  currentSession,
  fail,
  logEvent,
  passkeyState,
  publicUser,
  send,
  SESSION_COOKIE,
  sessionLive,
  text,
} from '../http.ts';
import { checkedFresh, signedOut, stepUpFirst } from '../freshCheck.ts';
import { rpID } from '../rp.ts';
import { pendingInvitations, rolesToGrant } from './invitations.ts';
import { ownerCount } from './security.ts';

// The team, and leaving it. The mock keeps no team record: every account is
// on the one team, and its role says what it may do there. The team always
// keeps an owner, so the last one can't step down or delete their account
// until someone else is an owner too.

const ROLES: Role[] = ['owner', 'admin', 'member'];

// What the account types to confirm it means to delete itself.
export const DELETE_PHRASE = 'delete my account';

const lastOwner = () =>
  fail(
    409,
    'last_owner',
    'You’re the team’s only owner, and a team always keeps one.'
  );

export const teamHandlers = [
  // Owners and admins see the team, with its pending invitations, and
  // invite people; only owners change roles.
  http.get('/api/team', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user } = current;
    if (user.role === 'member')
      return fail(403, 'forbidden', 'Only owners and admins see the team.');
    const members = (await (await db()).getAll('users')).sort(
      (a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name)
    );
    return HttpResponse.json({
      team: { name: authConfig.teamName ?? null },
      members: members.map(publicUser),
      canChangeRoles: user.role === 'owner',
      inviteRoles: rolesToGrant(user.role),
      invitations: await pendingInvitations(),
    });
  }),

  // An owner sets anyone else's role. The actor's role and the team's
  // owners are read in the change's own transaction, so two owners demoting
  // each other at once can't leave the team with none.
  http.post('/api/team/role', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user } = current;
    const input = await body(request);
    const id = text(input.id);
    const role = text(input.role) as Role;
    if (!ROLES.includes(role))
      return fail(400, 'role', 'Choose owner, admin or member.');
    if (id === user.id)
      return fail(400, 'self', 'You can’t change your own role.');
    const tx = (await db()).transaction('users', 'readwrite');
    const actor = await tx.store.get(user.id);
    const target = id ? await tx.store.get(id) : undefined;
    let refused: 'forbidden' | 'missing' | 'last_owner' | undefined;
    if (actor?.role !== 'owner') refused = 'forbidden';
    else if (!target) refused = 'missing';
    else if (
      target.role === 'owner' &&
      role !== 'owner' &&
      (await ownerCount(tx.store)) <= 1
    )
      refused = 'last_owner';
    else await tx.store.put({ ...target, role });
    await tx.done;
    if (refused === 'forbidden')
      return fail(403, 'forbidden', 'Only an owner changes roles.');
    if (refused === 'missing')
      return fail(404, 'no_member', 'That person isn’t on the team.');
    if (refused === 'last_owner') return lastOwner();
    await logEvent(
      target!,
      'Role changed',
      request,
      `To ${role}, by ${actor!.name}`
    );
    return HttpResponse.json({ member: publicUser({ ...target!, role }) });
  }),

  // Deletes the account and everything the API keeps for it, in one
  // transaction, after a fresh check and the confirm phrase. Its emails
  // stay in the outbox: they were sent. The answer carries the account's
  // passkeys as an empty list, so the browser's signals drop them.
  http.post('/api/account/delete', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    if (!(await checkedFresh(user, session))) return stepUpFirst();
    if (text((await body(request)).confirm).toLowerCase() !== DELETE_PHRASE)
      return fail(400, 'confirm', `Type “${DELETE_PHRASE}” to confirm.`);
    const passkeys = {
      ...(await passkeyState(user, rpID())),
      credentialIDs: [],
    };
    const tx = (await db()).transaction(
      [
        'users',
        'credentials',
        'sessions',
        'tokens',
        'events',
        'challenges',
        'meta',
      ],
      'readwrite'
    );
    const users = tx.objectStore('users');
    const stored = await users.get(user.id);
    const asking = await tx.objectStore('sessions').get(session.id);
    let refused: 'signed_out' | 'last_owner' | undefined;
    if (
      !stored ||
      !sessionLive(asking) ||
      asking.credentialsVersion !== (stored.credentialsVersion ?? 0)
    )
      refused = 'signed_out';
    else if (
      !authConfig.personalAccounts &&
      stored.role === 'owner' &&
      (await ownerCount(users)) <= 1
    )
      refused = 'last_owner';
    else {
      await users.delete(user.id);
      for (const name of ['credentials', 'sessions', 'events'] as const) {
        const store = tx.objectStore(name);
        for (const key of await store.index('userId').getAllKeys(user.id))
          await store.delete(key);
      }
      for (const name of ['tokens', 'challenges'] as const) {
        let cursor = await tx.objectStore(name).openCursor();
        while (cursor) {
          if (cursor.value.userId === user.id) await cursor.delete();
          cursor = await cursor.continue();
        }
      }
      // Its lock counts, and the old addresses held for its undo links.
      const meta = tx.objectStore('meta');
      await meta.delete(`password-failures:account:${user.id}`);
      await meta.delete(`mfa-failures:${user.id}`);
      let cursor = await meta.openCursor(
        IDBKeyRange.bound(holdKey(''), holdKey('￿'))
      );
      while (cursor) {
        if ((cursor.value.value as EmailHold).userId === user.id)
          await cursor.delete();
        cursor = await cursor.continue();
      }
    }
    await tx.done;
    if (refused === 'signed_out') return signedOut();
    if (refused === 'last_owner') return lastOwner();
    await send({
      channel: 'email',
      to: stored!.email,
      subject: `Your ${authConfig.appName} account is deleted`,
      text: "Your account is gone, with its passkeys, sessions and activity. If you didn't delete it, someone else could sign in to it: change the password anywhere you used the same one.",
    });
    return HttpResponse.json(
      { passkeys },
      { headers: { 'Set-Cookie': clearCookie(SESSION_COOKIE) } }
    );
  }),
];
