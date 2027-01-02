import { http, HttpResponse } from 'msw/http';
import { wholeAddress } from '../../address.ts';
import type { Role } from '../../api/auth.ts';
import { authConfig, teamName } from '../../config.ts';
import {
  db,
  holderOf,
  mayGrant,
  type InvitationRecord,
  type SignUpRecord,
  type UserRecord,
} from '../db.ts';
import { signedOut } from '../freshCheck.ts';
import {
  body,
  cookie,
  currentSession,
  fail,
  isEmail,
  logEvent,
  maySend,
  send,
  SIGN_UP_COOKIE,
  SIGN_UP_TTL_MS,
  text,
} from '../http.ts';
import { hashCode } from '../password.ts';
import { newUserHandle } from '../seed.ts';
import { mintToken } from '../tokens.ts';

// Invitations to the team. An owner or an admin invites an address that has
// no account yet, with a role, and the address gets a link that works once,
// for 7 days. Opening it shows who invited whom to what; accepting takes a
// name and the terms, then sign-up's last step makes the account, with the
// invitation's role and its address, which the link proved, so no code is
// emailed. The invitation is spent as the account is made, in one
// transaction. Revoking one, or sending it again, ends its link at once.
// An address that has an account is on the team already, so an invitation
// never touches an existing member's role.

export const INVITATION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

// The longest note an email carries.
const NOTE_MAX = 500;

const ROLES: Role[] = ['owner', 'admin', 'member'];

// The roles an account may invite someone as: an owner any, an admin
// member or admin, a member none. Only an owner makes an owner.
export const rolesToGrant = (role: Role): Role[] =>
  ROLES.filter(each => mayGrant(role, each));

const A_ROLE: Record<Role, string> = {
  owner: 'an owner',
  admin: 'an admin',
  member: 'a member',
};

// One answer for a link that can't be used, whatever happened to it: a
// spent invitation leaves nothing behind to tell expired from used,
// declined or withdrawn.
const spent = () =>
  fail(
    404,
    'invitation',
    'This invitation has expired, been used, or been withdrawn. Invitations work once, for 7 days. Ask whoever invited you to send a new one.'
  );

const gone = () =>
  fail(404, 'no_invitation', 'That invitation is no longer pending.');

const mayNotInvite = () =>
  fail(403, 'forbidden', 'Only owners and admins invite people.');

const mayNotGrant = () =>
  fail(403, 'role', 'Only an owner invites someone as an owner.');

// What the team page shows of an invitation: never its link.
const publicInvitation = (
  invitation: InvitationRecord,
  hasAccount = false
) => ({
  id: invitation.id,
  hasAccount,
  email: invitation.email,
  role: invitation.role,
  invitedBy: invitation.invitedByName,
  sentAt: invitation.sentAt,
  expiresAt: invitation.expiresAt,
});

const inTime = (invitation: InvitationRecord) =>
  invitation.expiresAt >= Date.now();
const live = (
  invitation: InvitationRecord | undefined
): invitation is InvitationRecord =>
  invitation !== undefined && inTime(invitation);

// The invitation a link is for, if the link still works.
async function invitationFor(token: unknown) {
  if (typeof token !== 'string' || !token) return undefined;
  const invitation = await (
    await db()
  ).getFromIndex('invitations', 'tokenHash', await hashCode(token));
  if (!live(invitation)) return undefined;
  // It stands only while whoever sent it could still send it: demoted or
  // gone, their invitations grant nothing.
  const inviter = await (await db()).get('users', invitation.invitedBy);
  return mayGrant(inviter?.role, invitation.role) ? invitation : undefined;
}

// Whether the address has an account by now, or is held for one: it signed
// up, or single sign-on made it, after the invitation went.
async function hasAccount(email: string) {
  const database = await db();
  return Boolean(
    (await database.getKeyFromIndex('users', 'email', email)) ||
    (await holderOf(database.transaction('meta').store, email))
  );
}

async function sendInvitation(invitation: InvitationRecord, token: string) {
  const link = `/invitation?token=${encodeURIComponent(token)}`;
  await send({
    channel: 'email',
    to: invitation.email,
    subject: `${invitation.invitedByName} invited you to ${teamName()} on ${authConfig.appName}`,
    text: `Join ${teamName()} on ${authConfig.appName} as ${A_ROLE[invitation.role]}.${invitation.note ? ` ${invitation.invitedByName} says: “${invitation.note}”` : ''} The link works once, for 7 days: ${wholeAddress(link)} If you weren't expecting this, ignore it: nothing happens unless you accept.`,
    link,
  });
}

// The pending invitations, oldest first, for the team page. Ones past
// their week go as they're read, and so do ones whose sender can no longer
// invite as that role. One whose address has an account by now stays, so
// it can be revoked, and says so: its link makes nothing while the account
// is there.
export async function pendingInvitations() {
  const tx = (await db()).transaction(
    ['invitations', 'users', 'meta'],
    'readwrite'
  );
  const store = tx.objectStore('invitations');
  const users = tx.objectStore('users');
  const pending: { invitation: InvitationRecord; hasAccount: boolean }[] = [];
  for (const invitation of await store.getAll()) {
    const inviter = await users.get(invitation.invitedBy);
    if (!inTime(invitation) || !mayGrant(inviter?.role, invitation.role))
      await store.delete(invitation.id);
    else
      pending.push({
        invitation,
        hasAccount: Boolean(
          (await users.index('email').getKey(invitation.email)) ||
          (await holderOf(tx.objectStore('meta'), invitation.email))
        ),
      });
  }
  await tx.done;
  return pending
    .sort((a, b) => a.invitation.createdAt - b.invitation.createdAt)
    .map(each => publicInvitation(each.invitation, each.hasAccount));
}

export const invitationHandlers = [
  // Invites an address. The inviter's role is read in the transaction that
  // writes the invitation, so someone demoted a moment ago invites nobody.
  http.post('/api/team/invitations', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const input = await body(request);
    const email = text(input.email).toLowerCase();
    const role = text(input.role) as Role;
    const note = text(input.note).trim().slice(0, NOTE_MAX);
    if (!isEmail(email))
      return fail(400, 'email', 'Enter a valid email address.');
    if (!ROLES.includes(role))
      return fail(400, 'role', 'Choose member, admin or owner.');
    const { token, id: tokenHash } = await mintToken();
    const now = Date.now();
    const tx = (await db()).transaction(
      ['users', 'invitations', 'meta'],
      'readwrite'
    );
    const users = tx.objectStore('users');
    const invitations = tx.objectStore('invitations');
    const actor = await users.get(current.user.id);
    const waiting = await invitations.index('email').get(email);
    let refused: 'forbidden' | 'role' | 'member' | 'invited' | undefined;
    let invitation: InvitationRecord | undefined;
    if (!actor || !rolesToGrant(actor.role).length) refused = 'forbidden';
    else if (!rolesToGrant(actor.role).includes(role)) refused = 'role';
    else if (
      (await users.index('email').getKey(email)) ||
      (await holderOf(tx.objectStore('meta'), email))
    )
      refused = 'member';
    else if (waiting && inTime(waiting)) refused = 'invited';
    else {
      // One that ran out makes way for the new one.
      if (waiting) await invitations.delete(waiting.id);
      invitation = {
        id: crypto.randomUUID(),
        tokenHash,
        email,
        role,
        invitedBy: actor.id,
        invitedByName: actor.name,
        ...(note && { note }),
        createdAt: now,
        sentAt: now,
        expiresAt: now + INVITATION_TTL_MS,
      };
      await invitations.add(invitation);
    }
    await tx.done;
    if (refused === 'forbidden') return mayNotInvite();
    if (refused === 'role') return mayNotGrant();
    if (refused === 'member')
      return fail(
        409,
        'member',
        `${email} is already on the team. Change a member's role in the table instead.`
      );
    if (refused === 'invited')
      return fail(
        409,
        'invited',
        `${email} already has an invitation. Resend it, or revoke it and invite them again.`
      );
    await sendInvitation(invitation!, token);
    await logEvent(
      current.user,
      'Invitation sent',
      request,
      `To ${email}, as ${A_ROLE[role]}`
    );
    return HttpResponse.json(
      { invitation: publicInvitation(invitation!) },
      { status: 201 }
    );
  }),

  // Sends a new link, for another 7 days, and the old one stops working:
  // the invitation keeps one link's hash, and this replaces it. Whoever
  // resends could have sent it, so an admin can't renew an owner's.
  http.post('/api/team/invitations/resend', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const id = text((await body(request)).id);
    const stored = id ? await (await db()).get('invitations', id) : undefined;
    if (!rolesToGrant(current.user.role).length) return mayNotInvite();
    if (!live(stored)) return gone();
    // Refused before the half-minute is claimed, so a resend that may not
    // happen doesn't hold up one that may.
    if (!rolesToGrant(current.user.role).includes(stored.role))
      return mayNotGrant();
    if (!(await maySend('invitation', stored.email)))
      return fail(
        429,
        'wait',
        'We just sent that invitation again. Wait half a minute, then send another.'
      );
    const { token, id: tokenHash } = await mintToken();
    const now = Date.now();
    const tx = (await db()).transaction(['users', 'invitations'], 'readwrite');
    const actor = await tx.objectStore('users').get(current.user.id);
    const invitations = tx.objectStore('invitations');
    const latest = await invitations.get(id);
    let refused: 'forbidden' | 'role' | 'gone' | undefined;
    let invitation: InvitationRecord | undefined;
    if (!actor || !rolesToGrant(actor.role).length) refused = 'forbidden';
    else if (!live(latest)) refused = 'gone';
    else if (!rolesToGrant(actor.role).includes(latest.role)) refused = 'role';
    else {
      invitation = {
        ...latest,
        // Whoever sends it again answers for it from here on.
        invitedBy: actor.id,
        invitedByName: actor.name,
        // A note is its writer's, so it isn't sent in anyone else's name.
        note: latest.invitedBy === actor.id ? latest.note : undefined,
        tokenHash,
        sentAt: now,
        expiresAt: now + INVITATION_TTL_MS,
      };
      await invitations.put(invitation);
    }
    await tx.done;
    if (refused === 'forbidden') return mayNotInvite();
    if (refused === 'gone') return gone();
    if (refused === 'role') return mayNotGrant();
    await sendInvitation(invitation!, token);
    await logEvent(
      current.user,
      'Invitation sent again',
      request,
      `To ${invitation!.email}`
    );
    return HttpResponse.json({ invitation: publicInvitation(invitation!) });
  }),

  // Withdraws an invitation. Its record goes, so its link stops working
  // with this answer, and a sign-up it had started makes no account.
  http.post('/api/team/invitations/revoke', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const id = text((await body(request)).id);
    const tx = (await db()).transaction(['users', 'invitations'], 'readwrite');
    const actor = await tx.objectStore('users').get(current.user.id);
    const invitations = tx.objectStore('invitations');
    const stored = id ? await invitations.get(id) : undefined;
    const allowed = Boolean(actor && rolesToGrant(actor.role).length);
    if (allowed && stored) await invitations.delete(stored.id);
    await tx.done;
    if (!allowed) return mayNotInvite();
    if (!stored) return gone();
    await logEvent(
      current.user,
      'Invitation revoked',
      request,
      `For ${stored.email}`
    );
    return HttpResponse.json({ email: stored.email });
  }),

  // What a link is for, without using it: the page shows it and waits for
  // a press, so a mail scanner that follows links spends nothing.
  http.get('/api/invitation', async ({ request }) => {
    const invitation = await invitationFor(
      new URL(request.url).searchParams.get('token')
    );
    if (!invitation) return spent();
    return HttpResponse.json({
      email: invitation.email,
      role: invitation.role,
      invitedBy: invitation.invitedByName,
      expiresAt: invitation.expiresAt,
      team: {
        name: authConfig.teamName ?? null,
        members: await (await db()).count('users'),
      },
      // The address is on the team already, so there's nothing to accept.
      hasAccount: await hasAccount(invitation.email),
    });
  }),

  // Accepts: a name and the terms, and sign-up's last step is next. The
  // link proved the address, so the sign-up starts verified, for that
  // address and no other. The invitation isn't spent yet: it is as the
  // account is made, so closing the tab here loses nothing.
  http.post('/api/invitation/accept', async ({ request, cookies }) => {
    const input = await body(request);
    const invitation = await invitationFor(input.token);
    if (!invitation) return spent();
    // Signed in, the visitor is someone the invitation isn't for, or is on
    // the team already.
    if (await currentSession(cookies))
      return fail(
        409,
        'signed_in',
        `Sign out first: this invitation is for ${invitation.email}.`
      );
    if (await hasAccount(invitation.email))
      return fail(
        409,
        'member',
        `${invitation.email} already has an account, so there's nothing to accept. Sign in with it.`
      );
    const name = text(input.name);
    if (!name) return fail(400, 'name', 'Enter your name.');
    if (input.terms !== true)
      return fail(400, 'terms', 'Accept the terms to join.');
    const now = Date.now();
    const record: SignUpRecord = {
      id: crypto.randomUUID(),
      email: invitation.email,
      name,
      webauthnUserId: newUserHandle(),
      termsAcceptedAt: now,
      taken: false,
      codeExpiresAt: 0,
      codeSentAt: now,
      attempts: 0,
      verifiedAt: now,
      invitation: { id: invitation.id, tokenHash: invitation.tokenHash },
      createdAt: now,
    };
    await (await db()).put('signUps', record);
    return HttpResponse.json(
      { email: invitation.email },
      {
        headers: {
          'Set-Cookie': cookie(SIGN_UP_COOKIE, record.id, SIGN_UP_TTL_MS),
        },
      }
    );
  }),

  // Declines: the link is spent, no account is made, and whoever sent the
  // invitation gets an email, if they still have an account.
  http.post('/api/invitation/decline', async ({ request }) => {
    const token = (await body(request)).token;
    if (typeof token !== 'string' || !token) return spent();
    const tokenHash = await hashCode(token);
    const tx = (await db()).transaction(['invitations', 'users'], 'readwrite');
    const invitations = tx.objectStore('invitations');
    const stored = await invitations.index('tokenHash').get(tokenHash);
    const declined = live(stored) ? stored : undefined;
    let inviter: UserRecord | undefined;
    if (declined) {
      await invitations.delete(declined.id);
      inviter = await tx.objectStore('users').get(declined.invitedBy);
    }
    await tx.done;
    if (!declined) return spent();
    if (inviter)
      await send({
        channel: 'email',
        to: inviter.email,
        subject: `${declined.email} declined your invitation`,
        text: `${declined.email} won't join ${teamName()} on ${authConfig.appName}. Their link no longer works. If that's a surprise, check the address and invite them again.`,
      });
    return HttpResponse.json({
      email: declined.email,
      invitedBy: declined.invitedByName,
    });
  }),
];
