import { http, HttpResponse } from 'msw/http';
import type { Role } from '../../api/auth.ts';
import { authConfig, teamName } from '../../config.ts';
import { db } from '../db.ts';
import { ACCOUNT_STORES, deleteAccount } from '../deleteAccount.ts';
import {
  body,
  clearCookie,
  currentSession,
  fail,
  logEvent,
  passkeyState,
  publicUser,
  removedKey,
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

  // An owner takes someone else off the team: their account goes, as if they
  // had deleted it themselves, and so do the invitations they sent. Each
  // session it had leaves a note behind, so its next request can say why it
  // ended. The actor is an owner, read in the change's own transaction, and
  // never the one who goes, so the team keeps an owner.
  http.post('/api/team/remove', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user } = current;
    const id = text((await body(request)).id);
    if (id === user.id)
      return fail(
        400,
        'self',
        'You can’t remove yourself. Delete your account in the security center instead.'
      );
    const tx = (await db()).transaction([...ACCOUNT_STORES], 'readwrite');
    const users = tx.objectStore('users');
    const actor = await users.get(user.id);
    const target = id ? await users.get(id) : undefined;
    // Personal accounts are nobody's to remove: they're on no team.
    const allowed = actor?.role === 'owner' && !authConfig.personalAccounts;
    if (allowed && target) {
      const sessions = tx.objectStore('sessions').index('userId');
      for (const session of await sessions.getAll(target.id))
        await tx
          .objectStore('meta')
          .put({ key: removedKey(session.id), value: session.expiresAt });
      await deleteAccount(tx, target.id);
    }
    await tx.done;
    if (!allowed)
      return fail(403, 'forbidden', 'Only an owner removes someone.');
    if (!target)
      return fail(404, 'no_member', 'That person isn’t on the team.');
    await send({
      channel: 'email',
      to: target.email,
      subject: `You're no longer on ${teamName()}`,
      text: `${actor.name} removed you from ${teamName()} on ${authConfig.appName}, so your account there is gone and you're signed out everywhere. If that's a surprise, ask them to invite you again.`,
    });
    await logEvent(actor, 'Member removed', request, target.email);
    return HttpResponse.json({ member: publicUser(target) });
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
    const tx = (await db()).transaction([...ACCOUNT_STORES], 'readwrite');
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
    else await deleteAccount(tx, user.id);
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
