import { db, type SessionRecord, type UserRecord } from './db.ts';
import { ssoOnly } from './handlers/links.ts';
import { currentSession, fail } from './http.ts';

// The fresh check (step-up): a sensitive change goes ahead only while the
// session has confirmed it's the owner in the last five minutes. The
// security handlers hold their changes to it, and a template's own handlers
// hold theirs to it with requireFreshCheck, so one check covers both.

// How long a fresh check covers the sensitive changes after it.
export const STEP_UP_MS = 1000 * 60 * 5;

export const signedOut = () => fail(401, 'signed_out', 'Sign in first.');

// What a sensitive change answers without a fresh check: the page asks for
// one, then tries the change again.
export const stepUpFirst = () =>
  fail(403, 'step_up', 'Confirm it’s you before making this change.');

// The ways the account can confirm it's them: a passkey, and the code when
// two-factor is on or else the password.
export async function waysToCheck(user: UserRecord) {
  const passkeys = await (
    await db()
  ).countFromIndex('credentials', 'userId', user.id);
  const code = Boolean(user.mfaEnabledAt && user.totpSecret);
  return {
    passkey: passkeys > 0,
    code,
    password: Boolean(user.passwordHash) && !code,
  };
}

// Until when a fresh check covers the session's sensitive changes, or null.
// An account single sign-on made, with no way of its own to confirm, has
// its organization's sign-in as the check, so a sign-in that recent counts.
export async function checkedUntil(user: UserRecord, session: SessionRecord) {
  const now = Date.now();
  const stepped = (session.steppedUpAt ?? 0) + STEP_UP_MS;
  if (stepped > now) return stepped;
  const ways = await waysToCheck(user);
  const signedIn = session.createdAt + STEP_UP_MS;
  return ssoOnly(user) &&
    !ways.passkey &&
    !ways.code &&
    !ways.password &&
    signedIn > now
    ? signedIn
    : null;
}

export const checkedFresh = async (user: UserRecord, session: SessionRecord) =>
  (await checkedUntil(user, session)) !== null;

// For a handler whose change needs a fresh check: who is asking, or the
// answer to send back instead, 401 signed out or 403 `step_up`, which the
// page's withStepUp reads as "ask for the check, then try again".
//
//   http.post('/api/card/reveal', async ({ cookies }) => {
//     const asking = await requireFreshCheck(cookies);
//     if ('refused' in asking) return asking.refused;
//     return HttpResponse.json(cardOf(asking.user));
//   })
export async function requireFreshCheck(cookies: Record<string, string>) {
  const current = await currentSession(cookies);
  if (!current) return { refused: signedOut() };
  if (!(await checkedFresh(current.user, current.session)))
    return { refused: stepUpFirst() };
  return current;
}
