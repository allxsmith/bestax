import { HttpResponse } from 'msw/http';
import type { SessionMethod, UserRecord } from './db.ts';
import { cookie, signedIn } from './http.ts';
import { hashCode, normalizeRecoveryCode } from './password.ts';
import { issueToken } from './tokens.ts';

// Two-factor sign-in: an account that has it on gets a short-lived token
// after the first step (a password or an emailed link), and a session only
// once a second factor checks out. A passkey is two factors on its own,
// something you have and your fingerprint, face or screen lock, so it
// signs in without one; so does single sign-on, whose provider asks for its
// own.

export const MFA_COOKIE = 'mfa';
const MFA_TTL_MS = 1000 * 60 * 10;

export type MfaMethod = 'totp' | 'sms' | 'recovery';

export function mfaMethods(user: UserRecord): MfaMethod[] {
  return user.phone ? ['totp', 'sms', 'recovery'] : ['totp', 'recovery'];
}

// The end of a phone number, which is all a page shows of it.
export function phoneHint(phone: string | undefined) {
  if (!phone) return null;
  return `ending in ${phone.replace(/\D/g, '').slice(-4)}`;
}

// Signs in, or asks for a second factor first when the account has
// two-factor on.
export async function signedInOrSecondFactor(
  user: UserRecord,
  method: SessionMethod,
  request: Request,
  detail?: string,
  extra: Record<string, unknown> & { next?: string | null } = {}
) {
  if (!user.mfaEnabledAt) {
    return signedIn(user, method, request, detail, extra);
  }
  const token = await issueToken(
    'mfa',
    {
      userId: user.id,
      method,
      next: extra.next ?? undefined,
      attempts: 0,
      credentialsVersion: user.credentialsVersion ?? 0,
    },
    MFA_TTL_MS
  );
  // The page it was going to rides along too, so a second step that runs
  // out can start the sign-in again with it.
  return HttpResponse.json(
    {
      mfa: { methods: mfaMethods(user), phoneHint: phoneHint(user.phone) },
      next: extra.next ?? null,
    },
    { headers: { 'Set-Cookie': cookie(MFA_COOKIE, token, MFA_TTL_MS) } }
  );
}

// Recovery codes: ten, each used once. Letters and digits a reader can't
// mistake for each other, in two groups of four.
const RECOVERY_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

// `count` letters from the alphabet. A byte past the last whole run of the
// alphabet is drawn again, so every letter is equally likely.
function randomLetters(count: number) {
  const size = RECOVERY_ALPHABET.length;
  const limit = 256 - (256 % size);
  let out = '';
  while (out.length < count) {
    for (const byte of crypto.getRandomValues(new Uint8Array(count))) {
      if (byte < limit && out.length < count)
        out += RECOVERY_ALPHABET[byte % size];
    }
  }
  return out;
}

export async function newRecoveryCodes() {
  const codes = Array.from({ length: 10 }, () => {
    const letters = randomLetters(8);
    return `${letters.slice(0, 4)}-${letters.slice(4)}`;
  });
  const hashes = await Promise.all(
    codes.map(code => hashCode(normalizeRecoveryCode(code)))
  );
  return { codes, hashes };
}
