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
  session: { createdAt: number; method: string };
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

export interface PendingSignUp {
  email: string;
  name: string;
  verified: boolean;
}

export const authApi = {
  // Signed out is an answer, not an error: the API says 200 with
  // `user: null`, so no navigation logs a failed request.
  async session() {
    const body = await get<SessionInfo | { user: null }>('/api/session');
    return body.user ? (body as SessionInfo) : null;
  },

  signOut: () => post('/api/sign-out'),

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

  // Sign in.
  signInWithPassword: (input: { email: string; password: string }) =>
    post<SignedIn>('/api/sign-in/password', input),

  passkeySignInOptions: () =>
    post<{ options: PublicKeyCredentialRequestOptionsJSON }>(
      '/api/sign-in/passkey/options'
    ),

  verifyPasskeySignIn: (
    response: AuthenticationResponseJSON,
    autofill: boolean
  ) => post<SignedIn>('/api/sign-in/passkey', { response, autofill }),
};
