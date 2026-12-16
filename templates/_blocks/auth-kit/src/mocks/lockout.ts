import { authConfig } from '../config.ts';
import { db, type UserRecord } from './db.ts';
import { fail, logEvent, send } from './http.ts';
import { issueToken } from './tokens.ts';

// Password sign-in's lock. Wrong passwords count against the account, at
// sign-in and in the security center's fresh check alike, and the tenth in a
// row pauses passwords for 15 minutes, whoever is typing them. An email with
// no account counts and locks the same way, so a lock never tells a stranger
// which emails have one. Only guessing is paused: a passkey, an emailed link
// and single sign-on still sign in. The owner is emailed a link that lifts
// the lock, and a new password ends it, since the count was of guesses at
// the old one. Wrong second-factor codes keep a count of their own
// (handlers/mfa.ts), which the link doesn't lift, so someone holding the
// mailbox and the password can't buy more code guesses with it.

export const MAX_WRONG_PASSWORDS = 10;
export const PASSWORD_LOCK_MS = 1000 * 60 * 15;

export const passwordLockedOut = () =>
  fail(
    429,
    'password_locked',
    'Too many wrong passwords. Passwords are paused for 15 minutes, or until you open the link we emailed. A passkey still works.'
  );

// The count, kept in the meta store, with the password it counts guesses
// at (when it was set), and the end of a lock it set.
type Count = { count: number; until?: number; against: number | null };

const keyFor = (email: string, user?: UserRecord) =>
  user
    ? `password-failures:account:${user.id}`
    : `password-failures:email:${email}`;

const passwordOf = (user?: UserRecord) => user?.passwordChangedAt ?? null;

// Reads the count for `email`, whose account is `user` if it has one, and
// changes it when `change` is given. The read and the write share one
// transaction, so wrong passwords sent at once all count.
async function counted(
  email: string,
  user: UserRecord | undefined,
  change?: (now: Count) => Count
) {
  const key = keyFor(email, user);
  const tx = (await db()).transaction('meta', 'readwrite');
  const stored = (await tx.store.get(key))?.value as Count | undefined;
  // A count of guesses at an earlier password is over.
  const now =
    stored && stored.against === passwordOf(user)
      ? stored
      : { count: 0, against: passwordOf(user) };
  const next = change ? change(now) : now;
  if (change) await tx.store.put({ key, value: next });
  await tx.done;
  return next;
}

const running = (count: Count) => (count.until ?? 0) > Date.now();

export const passwordLocked = async (email: string, user?: UserRecord) =>
  running(await counted(email, user));

// Counts one wrong password, and says whether passwords are locked after
// it. The one that sets the lock emails the address.
export async function countWrongPassword(
  email: string,
  user: UserRecord | undefined,
  request: Request
) {
  let started = false;
  const after = await counted(email, user, now => {
    // A lock still running stays: a wrong password counted alongside the
    // one that set it doesn't start the count again.
    if (running(now)) return now;
    if (now.count + 1 < MAX_WRONG_PASSWORDS)
      return { count: now.count + 1, against: now.against };
    started = true;
    return {
      count: 0,
      until: Date.now() + PASSWORD_LOCK_MS,
      against: now.against,
    };
  });
  if (started) await sayLocked(email, user, request);
  return running(after);
}

// Clears the count and any lock: a right password, or the emailed link.
export async function clearWrongPasswords(email: string, user?: UserRecord) {
  const tx = (await db()).transaction('meta', 'readwrite');
  await tx.store.delete(keyFor(email, user));
  await tx.done;
}

const address = (path: string) => `${location.origin}${path}`;

// The email a lock sends. An address with no account hears that, as the
// emailed links' forms say it, and an account with no password hears it
// has none to guess.
async function sayLocked(
  email: string,
  user: UserRecord | undefined,
  request: Request
) {
  const { appName } = authConfig;
  if (!user) {
    await send({
      channel: 'email',
      to: email,
      subject: `${appName} sign-in`,
      text:
        'Someone typed a password for this email address too many times, ' +
        "but there's no account with it. If that was you, try another " +
        'address, or create an account.',
    });
    return;
  }
  await logEvent(
    user,
    'Passwords locked',
    request,
    `After ${MAX_WRONG_PASSWORDS} wrong passwords`
  );
  if (!user.passwordHash) {
    await send({
      channel: 'email',
      to: user.email,
      subject: `Someone tried passwords on your ${appName} account`,
      text:
        'Someone typed a password for your account too many times. It has ' +
        'no password, so there was nothing to guess, and nothing changes ' +
        'for you: sign in the way you always do.',
    });
    return;
  }
  const token = await issueToken(
    'unlock',
    { userId: user.id },
    PASSWORD_LOCK_MS
  );
  const link = `/sign-in/unlock?token=${token}`;
  await send({
    channel: 'email',
    to: user.email,
    subject: `Your ${appName} account is locked`,
    text: `Someone typed the wrong password for your account too many times, so password sign-in is paused for 15 minutes. If it was you, this link unlocks it now. It works once: ${address(link)}. If it wasn't, leave it locked and choose a new password.`,
    link,
  });
}
