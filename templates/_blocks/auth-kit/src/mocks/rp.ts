import { COSEALG } from '@simplewebauthn/server/helpers';
import { isInFolder } from '../address.ts';
import { authConfig } from '../config.ts';

// The relying party: who the passkeys belong to. A real server reads these
// from its config. In the browser the mock API takes them from the page's
// own address, so the same code works on localhost, a demo's own domain and
// a StackBlitz preview.
export const rpName = () => authConfig.appName;

// The name a browser lists a passkey under. Passkeys belong to a host, so
// apps in folders of one host share a list, and each names itself in it.
export const passkeyUser = (email: string) =>
  isInFolder ? `${email} (${rpName()})` : email;

// The page's hostname, never a parent domain, whose passkeys every other
// subdomain could ask for. The session cookie stays host-only for the same
// reason.
export function rpID() {
  return location.hostname;
}

export function expectedOrigin() {
  return location.origin;
}

// Sites allowed to show this app in a frame. When a passkey is made or used
// in a cross-origin frame, the browser reports the top-level site as
// topOrigin, and SimpleWebAuthn rejects the response unless it is listed
// here. StackBlitz's editor shows its preview in such a frame.
export const allowedTopOrigins = ['https://stackblitz.com'];

// Named, not left to the default: SimpleWebAuthn adds ML-DSA-44 to its
// defaults when the runtime's WebCrypto can verify it, and here the runtime
// is the visitor's browser, so the passkeys made would vary by browser, and
// a passkey made in one could fail to verify in another.
export const supportedAlgorithmIDs = [
  COSEALG.ES256,
  COSEALG.EdDSA,
  COSEALG.RS256,
];

// Passkeys only: a discoverable credential that verified the user.
export const authenticatorSelection = {
  residentKey: 'required',
  userVerification: 'required',
} as const;
