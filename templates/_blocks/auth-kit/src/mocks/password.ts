import { isoBase64URL } from '@simplewebauthn/server/helpers';

// The mock never keeps a password or a code as typed. Passwords go through
// PBKDF2 with SHA-512 on WebCrypto, at the iteration count OWASP's password
// storage advice gives for it. A real server would use its own password
// hashing library, such as Argon2id.
const ITERATIONS = 210_000;

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-512', salt, iterations: ITERATIONS },
    key,
    256
  );
  return isoBase64URL.fromBuffer(new Uint8Array(bits));
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return {
    hash: await derive(password, salt),
    salt: isoBase64URL.fromBuffer(salt),
  };
}

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string
) {
  const saltBytes = new Uint8Array(isoBase64URL.toBuffer(salt));
  return sameText(await derive(password, saltBytes), hash);
}

// A short code (an emailed or texted one) is hashed with SHA-256: it is
// random, short-lived and limited to a few tries, so it needs no slow hash.
export async function hashCode(code: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(code)
  );
  return isoBase64URL.fromBuffer(new Uint8Array(digest));
}

// Six random digits. A draw past the last whole million is drawn again, so
// every code is equally likely.
export function newCode() {
  const limit = 2 ** 32 - (2 ** 32 % 1_000_000);
  let value: number;
  do [value] = crypto.getRandomValues(new Uint32Array(1));
  while (value >= limit);
  return String(value % 1_000_000).padStart(6, '0');
}

// Compares every character, so how long it takes says nothing about where
// two strings differ.
function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// A recovery code as typed, in any case, with or without its dash.
export function normalizeRecoveryCode(code: string) {
  return code.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export async function codeMatches(code: string, hash: string | undefined) {
  return hash !== undefined && sameText(await hashCode(code), hash);
}

// The password rule the sign-up page states: long enough, and not the email.
export function passwordProblem(password: unknown, email: string) {
  if (typeof password !== 'string' || password.length < 10)
    return 'Use at least 10 characters.';
  if (password.length > 128) return 'Use at most 128 characters.';
  if (password.trim().toLowerCase() === email.toLowerCase())
    return 'Use something other than your email address.';
  return undefined;
}
