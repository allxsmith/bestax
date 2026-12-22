import { ApiError, get, post } from './client.ts';

// What only the mock API offers: the demo accounts, the inbox of messages it
// would have sent, and a reset. The page viewer shows them. A real backend
// has none of these, so each one answers null when its path is missing, and
// the pages that show them show nothing.

export interface DemoAccount {
  email: string;
  name: string;
  role: string;
  // The seeded password, left out once the demo has changed it.
  password?: string;
  about: string;
  // One unused recovery code, for an account with two-factor on, left out
  // once it has been spent or replaced.
  recoveryCode?: string;
  // Two-factor is on, so its password alone doesn't sign in.
  hasTwoFactor?: boolean;
}

export interface DemoAuthenticatorCode {
  email: string;
  // Null while every code the API would take now is spent: the next comes
  // in `secondsLeft`.
  code: string | null;
  secondsLeft: number;
}

export interface OutboxMessage {
  id: number;
  channel: 'email' | 'sms';
  to: string;
  subject: string;
  text: string;
  // The code or link the message carries, for a button that copies or
  // opens it.
  code?: string;
  link?: string;
  sentAt: number;
}

async function unlessMissing<T>(load: () => Promise<T>) {
  try {
    return await load();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export const demoApi = {
  accounts: () =>
    unlessMissing(() =>
      get<{ accounts: DemoAccount[] }>('/api/demo/accounts')
    ).then(body => body?.accounts ?? null),

  outbox: (to?: string) =>
    unlessMissing(() =>
      get<{ messages: OutboxMessage[] }>(
        `/api/demo/outbox${to ? `?to=${encodeURIComponent(to)}` : ''}`
      )
    ).then(body => body?.messages ?? null),

  signInAs: (email: string) => post('/api/demo/sign-in-as', { email }),

  // The demo identity provider behind "Continue with SSO".
  ssoRequest: (state: string) =>
    unlessMissing(() =>
      get<{ email: string; name: string | null; organization: string }>(
        `/api/demo/sso/authorize?state=${encodeURIComponent(state)}`
      )
    ),

  approveSso: (state: string) =>
    post<{ redirect: string }>('/api/demo/sso/authorize', { state }),

  // The demo's authenticator app: the current code for the account signing
  // in, the one signed in, or `email`.
  authenticator: (email?: string) =>
    unlessMissing(() =>
      get<DemoAuthenticatorCode>(
        `/api/demo/authenticator${email ? `?email=${encodeURIComponent(email)}` : ''}`
      )
    ),

  skipRecoveryHold: () => post('/api/demo/recovery/skip-hold'),

  available: () =>
    get<{ ok?: boolean }>('/api/demo/health').then(
      body => body.ok === true,
      () => false
    ),

  reset: () => post('/api/demo/reset'),
};
