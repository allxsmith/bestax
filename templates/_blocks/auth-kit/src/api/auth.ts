import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/browser';
import { ApiError, get, post } from './client.ts';

// The account API: every request the auth pages make. src/mocks answers
// them in the browser; a real backend answers the same paths.

export type Role = 'owner' | 'admin' | 'member';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface SessionInfo {
  user: User;
  session: {
    createdAt: number;
    method: string;
    // How long the session lasts with no activity, from this answer, or
    // null (or left out, by a backend that has no limit) for no limit.
    idleMs?: number | null;
  };
}

// How long the session has left with no activity, as the API answers:
// null for no limit, 0 once it's over, with timedOut when it ended for want
// of activity, or removed when an owner took the account off the team,
// rather than another way (signed out elsewhere, say).
export interface IdleLeft {
  idleMs: number | null;
  timedOut?: boolean;
  removed?: boolean;
}

// What the API says about a signed-in account's passkeys, so the browser
// can drop the ones the API no longer accepts (WebAuthn signals).
export interface PasskeyState {
  rpID: string;
  userID: string;
  credentialIDs: string[];
  name: string;
  displayName: string;
}

export interface SignedIn {
  user: User;
  passkeys?: PasskeyState;
}

// A sign-in that went by way of an email or an identity provider, which
// carries back the page it started from, if any.
export interface SignedInWithNext extends SignedIn {
  next: string | null;
}

// A sign-in whose first step passed, for an account with two-factor on:
// the second factor is still to come, at /sign-in/two-factor.
export type MfaMethod = 'totp' | 'sms' | 'recovery';

export interface MfaRequired {
  mfa: { methods: MfaMethod[]; phoneHint: string | null };
  // The page the sign-in was going to, for one that carries one.
  next?: string | null;
}

export const needsSecondFactor = (result: object): result is MfaRequired =>
  'mfa' in result;

export interface PendingSignUp {
  email: string;
  name: string;
  verified: boolean;
  // A sign-up an invitation started: the role it gives, who sent it, and
  // the team's name, if it has one.
  invitation?: { role: Role; invitedBy: string; team: string | null };
}

// What an invitation's link is for: who invited which address to what, and
// until when. `hasAccount` when the address has an account by now, so it's
// on the team already and there's nothing to accept.
export interface InvitationLink {
  email: string;
  role: Role;
  invitedBy: string;
  expiresAt: number;
  team: { name: string | null; members: number };
  hasAccount: boolean;
}

// An account recovery under way: the address its code went to, whether the
// code checked out, and when the hold ends, null until it starts.
export interface Recovery {
  email: string;
  verified: boolean;
  readyAt: number | null;
}

export const authApi = {
  // Signed out is an answer, not an error: the API says 200 with
  // `user: null`, so no navigation logs a failed request. `removed` when the
  // session ended because an owner took the account off the team.
  async session() {
    const body = await get<SessionInfo | { user: null; removed?: boolean }>(
      '/api/session'
    );
    return body.user
      ? { session: body as SessionInfo, removed: false }
      : { session: null, removed: 'removed' in body && Boolean(body.removed) };
  },

  signOut: () => post('/api/sign-out'),

  // The idle timeout: how long is left, without counting as activity, and
  // activity the API wouldn't otherwise see, which starts the time again.
  idleLeft: () => get<IdleLeft>('/api/session/idle'),

  keepAlive: () => post<IdleLeft>('/api/session/keep-alive'),

  // Sign up: details and terms, then the emailed code, then a passkey or a
  // password. The API keeps the sign-up in progress in a cookie of its own.
  startSignUp: (input: { name: string; email: string; terms: boolean }) =>
    post<{ email: string }>('/api/sign-up', input),

  async pendingSignUp() {
    try {
      return await get<PendingSignUp>('/api/sign-up');
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  resendSignUpCode: () => post('/api/sign-up/resend'),

  verifySignUp: (code: string) => post('/api/sign-up/verify', { code }),

  signUpPasskeyOptions: () =>
    post<{ options: PublicKeyCredentialCreationOptionsJSON }>(
      '/api/sign-up/passkey/options'
    ),

  finishSignUpWithPasskey: (response: RegistrationResponseJSON) =>
    post<SignedIn>('/api/sign-up/passkey', { response }),

  finishSignUpWithPassword: (password: string) =>
    post<SignedIn>('/api/sign-up/password', { password }),

  // An invitation to the team: what its link is for, accepting it, which
  // starts a sign-up that needs no emailed code, and declining it.
  invitation: (token: string) =>
    get<InvitationLink>(`/api/invitation?token=${encodeURIComponent(token)}`),

  acceptInvitation: (input: { token: string; name: string; terms: boolean }) =>
    post<{ email: string }>('/api/invitation/accept', input),

  declineInvitation: (token: string) =>
    post<{ email: string; invitedBy: string }>('/api/invitation/decline', {
      token,
    }),

  // Sign in.
  signInWithPassword: (input: { email: string; password: string }) =>
    post<SignedIn | MfaRequired>('/api/sign-in/password', input),

  passkeySignInOptions: () =>
    post<{ options: PublicKeyCredentialRequestOptionsJSON }>(
      '/api/sign-in/passkey/options'
    ),

  verifyPasskeySignIn: (
    response: AuthenticationResponseJSON,
    autofill: boolean
  ) => post<SignedIn>('/api/sign-in/passkey', { response, autofill }),

  // A sign-in link by email. Asking answers the same whether or not the
  // email has an account.
  emailSignInLink: (email: string, next: string | null) =>
    post<{ email: string }>('/api/sign-in/link', { email, next }),

  signInLink: (token: string) =>
    get<{ email: string }>(
      `/api/sign-in/link?token=${encodeURIComponent(token)}`
    ),

  confirmSignInLink: (token: string) =>
    post<SignedInWithNext | MfaRequired>('/api/sign-in/link/confirm', {
      token,
    }),

  // Single sign-on: the API answers with the identity provider's address,
  // which sends the visitor back to /sso/callback.
  startSso: (email: string, next: string | null) =>
    post<{ redirect: string }>('/api/sign-in/sso', { email, next }),

  finishSso: (code: string, state: string) =>
    post<SignedInWithNext>('/api/sign-in/sso/callback', { code, state }),

  // Forgotten passwords.
  forgotPassword: (email: string) =>
    post<{ email: string }>('/api/password/forgot', { email }),

  passwordReset: (token: string) =>
    get<{ email: string; afterUndo?: boolean }>(
      `/api/password/reset?token=${encodeURIComponent(token)}`
    ),

  resetPassword: (token: string, password: string) =>
    post('/api/password/reset', { token, password }),

  // The second factor of a two-factor sign-in.
  secondFactor: () => get<MfaRequired['mfa']>('/api/sign-in/mfa'),

  textSignInCode: () => post<{ phoneHint: string }>('/api/sign-in/mfa/sms'),

  verifySecondFactor: (method: MfaMethod, code: string) =>
    post<SignedInWithNext>('/api/sign-in/mfa', { method, code }),

  // The link a password lock emails, which lifts it.
  unlockLink: (token: string) =>
    get<{ email: string; name: string }>(
      `/api/sign-in/unlock?token=${encodeURIComponent(token)}`
    ),

  unlock: (token: string) =>
    post<{ email: string }>('/api/sign-in/unlock', { token }),

  // The link that undoes an email change, sent to the old address: whose
  // account it is, the address it puts back and the one it replaces. Using
  // it answers with a password reset link, for the page to go on to.
  emailUndoLink: (token: string) =>
    get<{ name: string; email: string; now: string }>(
      `/api/email/undo?token=${encodeURIComponent(token)}`
    ),

  undoEmailChange: (token: string) =>
    post<{ reset: string; email: string; passkeys?: PasskeyState }>(
      '/api/email/undo',
      { token }
    ),

  // Account recovery, when every way in is lost.
  startRecovery: (email: string) =>
    post<{ email: string }>('/api/recovery', { email }),

  // None under way is an answer, as signed out is for the session: 200 with
  // `recovery: null`.
  async recovery() {
    const body = await get<{ recovery: Recovery | null }>('/api/recovery');
    return body.recovery ?? null;
  },

  verifyRecovery: (code: string) =>
    post<{ readyAt: number }>('/api/recovery/verify', { code }),

  // Drops the recovery in progress, to start again with another email.
  restartRecovery: () => post('/api/recovery/restart'),

  completeRecovery: (password: string) =>
    post('/api/recovery/complete', { password }),

  recoveryToCancel: (token: string) =>
    get<{ email: string }>(
      `/api/recovery/cancel?token=${encodeURIComponent(token)}`
    ),

  cancelRecovery: (token: string) => post('/api/recovery/cancel', { token }),
};
