// Authenticator app codes (TOTP, RFC 6238) on WebCrypto: six digits from
// HMAC-SHA1 of the 30-second step, the defaults every authenticator app
// reads from an otpauth:// address.

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const STEP_SECONDS = 30;

// A new secret: 20 random bytes, in the base32 an authenticator app takes.
export function newTotpSecret() {
  return base32(crypto.getRandomValues(new Uint8Array(20)));
}

function base32(bytes: Uint8Array) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function fromBase32(text: string) {
  const clean = text.replace(/[\s=]/g, '').toUpperCase();
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) throw new Error(`Not base32: ${char}`);
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}

export const stepAt = (ms: number) => Math.floor(ms / 1000 / STEP_SECONDS);

async function codeFor(secret: string, step: number) {
  const key = await crypto.subtle.importKey(
    'raw',
    fromBase32(secret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const counter = new DataView(new ArrayBuffer(8));
  counter.setUint32(0, Math.floor(step / 2 ** 32));
  counter.setUint32(4, step >>> 0);
  const mac = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, counter.buffer)
  );
  const offset = mac[mac.length - 1] & 15;
  const binary =
    ((mac[offset] & 127) << 24) |
    (mac[offset + 1] << 16) |
    (mac[offset + 2] << 8) |
    mac[offset + 3];
  return String(binary % 1_000_000).padStart(6, '0');
}

export function totpCode(secret: string, ms = Date.now()) {
  return codeFor(secret, stepAt(ms));
}

// The step a code matches, allowing one step either side for a clock that
// drifts, or null. A step at or before `lastStep` is refused, so a code
// works once.
export async function matchTotp(
  secret: string,
  code: string,
  lastStep = -1,
  ms = Date.now()
) {
  const now = stepAt(ms);
  for (const step of [now, now - 1, now + 1]) {
    if (step > lastStep && (await codeFor(secret, step)) === code) return step;
  }
  return null;
}

// The address an authenticator app reads, from a QR code or a link.
export function otpauthUri(secret: string, account: string, issuer: string) {
  // encodeURIComponent rather than URLSearchParams, which writes a space as
  // "+" that some apps show as it is.
  const label = encodeURIComponent(`${issuer}:${account}`);
  const query = Object.entries({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: String(STEP_SECONDS),
  })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `otpauth://totp/${label}?${query}`;
}
