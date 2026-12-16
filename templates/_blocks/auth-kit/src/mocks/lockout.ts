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
    "Too many wrong passwords, so they're paused for 15 minutes. The email we sent says how to unlock it, and a passkey still works."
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
// transaction, so wrong passwords sent at once all count. The password it
// counts against is read there too, as it is now: a request that read the
// account before a new password counts toward the new one's count, and
// can't write over it.
async function counted(
  email: string,
  user: UserRecord | undefined,
  change?: (now: Count) => Count
) {
  const key = keyFor(email, user);
  const tx = (await db()).transaction(['meta', 'users'], 'readwrite');
  const current = user && (await tx.objectStore('users').get(user.id));
  const against = passwordOf(current || undefined);
  const meta = tx.objectStore('meta');
  const stored = (await meta.get(key))?.value as Count | undefined;
  // A count of guesses at an earlier password is over.
  const now =
    stored && stored.against === against ? stored : { count: 0, against };
  const next = change ? change(now) : now;
  if (change) await meta.put({ key, value: next });
  await tx.done;
  return next;
}

const running = (count: Count) => (count.until ?? 0) > Date.now();

// Whether passwords are locked for `email` now, on its password as it is.
const lockedNow = async (email: string, user?: UserRecord) =>
  running(await counted(email, user));

// A try at the password, taken before the password is checked, so wrong
// passwords sent at once can't all be checked before any of them counts:
// the tenth try sets the lock, and every try after it is refused unchecked.
export interface PasswordTry {
  // The try that set the lock, which a wrong password leaves in place.
  last: boolean;
}

// Takes a try for `email`, whose account is `user` if it has one, or null
// while passwords are locked.
export async function takePasswordTry(
  email: string,
  user: UserRecord | undefined
): Promise<PasswordTry | null> {
  let last = false;
  const after = await counted(email, user, now => {
    // A lock still running stays: a try alongside the one that set it
    // doesn't start the count again.
    if (running(now)) return now;
    if (now.count + 1 < MAX_WRONG_PASSWORDS)
      return { count: now.count + 1, against: now.against };
    last = true;
    return {
      count: 0,
      until: Date.now() + PASSWORD_LOCK_MS,
      against: now.against,
    };
  });
  return running(after) && !last ? null : { last };
}

// Ends a try once the password is checked: a right one clears the count,
// and the lock its try set, while the password it matched is still the
// account's. A last try that cleared nothing (wrong, or right for a
// password since replaced) leaves its lock, and emails the address while
// that lock still applies.
export async function settlePasswordTry(
  email: string,
  user: UserRecord | undefined,
  request: Request,
  attempt: PasswordTry,
  right: boolean
) {
  const cleared =
    right && (await clearWrongPasswords(email, user, passwordOf(user)));
  // Only while the lock still applies: one set against a password replaced
  // meanwhile is over, and needs no notice.
  if (!cleared && attempt.last && (await lockedNow(email, user)))
    await sayLocked(email, user, request);
}

// Clears the count and any lock: the emailed link, or a right password,
// which names the password it matched (when it was set), so one checked
// just before a new password leaves the new one's count alone. Says
// whether it cleared.
export async function clearWrongPasswords(
  email: string,
  user?: UserRecord,
  matched?: number | null
) {
  const tx = (await db()).transaction(['meta', 'users'], 'readwrite');
  const current = user && (await tx.objectStore('users').get(user.id));
  const clears =
    matched === undefined || passwordOf(current || undefined) === matched;
  if (clears) await tx.objectStore('meta').delete(keyFor(email, user));
  await tx.done;
  return clears;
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
    { userId: user.id, email: user.email },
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
