import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/browser';
import type { PasskeyState } from './auth.ts';
import { get, post } from './client.ts';

// The signed-in account's own settings.

export interface TwoFactorState {
  enabled: boolean;
  phoneHint: string | null;
  recoveryCodesLeft: number;
}

export const accountApi = {
  twoFactor: () => get<TwoFactorState>('/api/account/two-factor'),

  // A new authenticator secret, not yet in force: a code from it turns
  // two-factor on, with a backup phone if one is given.
  startTwoFactor: () =>
    post<{ secret: string; uri: string }>('/api/account/two-factor/start'),

  confirmTwoFactor: (code: string, phone: string) =>
    post<{ recoveryCodes: string[] }>('/api/account/two-factor/confirm', {
      code,
      phone,
    }),

  newRecoveryCodes: (code: string) =>
    post<{ recoveryCodes: string[] }>(
      '/api/account/two-factor/recovery-codes',
      { code }
    ),

  disableTwoFactor: (code: string) =>
    post('/api/account/two-factor/disable', { code }),

  security: () => get<SecurityState>('/api/account/security'),

  // The fresh check sensitive changes take: the options for a passkey of
  // this account's, and which ways the account has to confirm it's them.
  stepUpOptions: () =>
    post<{
      options: PublicKeyCredentialRequestOptionsJSON;
      methods: { passkey: boolean; code: boolean; password: boolean };
    }>('/api/account/step-up/options'),

  stepUp: (
    check:
      | { method: 'passkey'; response: AuthenticationResponseJSON }
      | { method: 'code'; code: string }
      | { method: 'password'; password: string }
  ) => post<{ until: number }>('/api/account/step-up', check),

  addPasskeyOptions: () =>
    post<{ options: PublicKeyCredentialCreationOptionsJSON }>(
      '/api/account/passkeys/options'
    ),

  addPasskey: (response: RegistrationResponseJSON) =>
    post<{ passkey: { id: string; name: string }; passkeys?: PasskeyState }>(
      '/api/account/passkeys',
      { response }
    ),

  renamePasskey: (id: string, name: string) =>
    post('/api/account/passkeys/rename', { id, name }),

  removePasskey: (id: string) =>
    post<{ passkeys?: PasskeyState }>('/api/account/passkeys/remove', { id }),

  changePassword: (password: string) =>
    post('/api/account/password', { password }),

  signOutDevice: (id: string) => post('/api/account/sessions/sign-out', { id }),

  signOutOthers: () =>
    post<{ count: number }>('/api/account/sessions/sign-out-others'),

  // A new email: a code goes to it, and `change` names the change for the
  // code to confirm, from this session.
  startEmailChange: (email: string) =>
    post<{ change: string; email: string }>('/api/account/email', { email }),

  confirmEmailChange: (change: string, code: string) =>
    post<{ email: string; notified: string; passkeys?: PasskeyState }>(
      '/api/account/email/confirm',
      {
        change,
        code,
      }
    ),

  // Deletes the account, given the confirm phrase. The passkeys come back
  // empty, for the browser's signals.
  deleteAccount: (confirm: string) =>
    post<{ passkeys?: PasskeyState }>('/api/account/delete', { confirm }),
};

export interface SecurityState {
  passkeys: {
    id: string;
    name: string;
    synced: boolean;
    createdAt: number;
    lastUsedAt: number | null;
  }[];
  sessions: {
    id: string;
    device: { label: string; phone: boolean };
    method: string;
    createdAt: number;
    lastSeenAt: number;
    current: boolean;
  }[];
  activity: {
    type: string;
    detail: string | null;
    device: string;
    at: number;
  }[];
  email: string;
  // The organization whose single sign-on manages the address, if any.
  emailManagedBy: string | null;
  // The team's only owner, who can't delete the account yet.
  lastOwner: boolean;
  password: boolean;
  // When it was last set, if the record knows.
  passwordChangedAt: number | null;
  twoFactor: boolean;
  // The organization's domain, for an account single sign-on made, which
  // takes no password or passkey of its own.
  organization: string | null;
  // While a fresh check covers sensitive changes, when it runs out.
  steppedUpUntil: number | null;
}
